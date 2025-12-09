import { NextResponse } from "next/server";
import { BookingStatus } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@linxy/db/src/client";
import { resolveOwnerContext } from "@/lib/server/owner-context";
import { parseInitData, verifyInitData } from "@/lib/server/telegram-auth";
import { sendTelegramMessage } from "@/lib/server/telegram-bot";

type Filter = "upcoming" | "past" | "cancelled";
const MAX_PAGE_SIZE = 50;

const createBookingSchema = z.object({
  landingId: z.string().min(1),
  serviceId: z.string().min(1).optional(),
  dateTime: z.string().min(1),
  name: z.string().min(1).max(120),
  phone: z.string().regex(/^[+0-9 ()-]{7,18}$/),
  notes: z.string().max(500).optional()
});

function getFilter(searchParams: URLSearchParams): Filter {
  const raw = searchParams.get("filter");
  if (raw === "past" || raw === "cancelled") return raw;
  return "upcoming";
}

function parseStatuses(searchParams: URLSearchParams): BookingStatus[] {
  const raw = searchParams.getAll("status");
  if (raw.length === 0) {
    const comma = searchParams.get("status");
    if (comma) raw.push(...comma.split(","));
  }
  const allowed: BookingStatus[] = ["PENDING", "CONFIRMED", "CANCELLED", "COMPLETED"];
  return raw
    .map((s) => s.trim().toUpperCase())
    .filter((s): s is BookingStatus => allowed.includes(s as BookingStatus));
}

function parseLimit(searchParams: URLSearchParams): number {
  const raw = Number.parseInt(searchParams.get("limit") ?? "", 10);
  if (Number.isNaN(raw) || raw <= 0) return 20;
  return Math.min(raw, MAX_PAGE_SIZE);
}

export async function GET(request: Request): Promise<NextResponse> {
  const initData = request.headers.get("x-telegram-init-data");
  const ctx = await resolveOwnerContext(initData);
  if (!ctx.ok) {
    const status = ctx.reason === "config_missing" ? 500 : 401;
    return NextResponse.json({ message: "Unauthorized" }, { status });
  }

  const searchParams = new URL(request.url).searchParams;
  const filter = getFilter(searchParams);
  const statuses = parseStatuses(searchParams);
  const limit = parseLimit(searchParams);
  const cursor = searchParams.get("cursor") || null;
  const now = new Date();

  const whereByFilter =
    statuses.length > 0
      ? {
          landingId: ctx.landingId,
          status: { in: statuses }
        }
      : filter === "upcoming"
        ? {
            landingId: ctx.landingId,
            status: { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED] },
            dateTime: { gte: now }
          }
        : filter === "past"
          ? {
              landingId: ctx.landingId,
              OR: [
                { status: BookingStatus.COMPLETED },
                { AND: [{ status: BookingStatus.CONFIRMED }, { dateTime: { lt: now } }] }
              ]
            }
          : {
              landingId: ctx.landingId,
              status: BookingStatus.CANCELLED
            };

  const bookings = await prisma.booking.findMany({
    where: whereByFilter,
    orderBy: [{ dateTime: "asc" }, { id: "asc" }],
    cursor: cursor ? { id: cursor } : undefined,
    take: limit + 1,
    include: { service: { select: { id: true, title: true } } }
  });

  const total = await prisma.booking.count({ where: whereByFilter });
  const hasMore = bookings.length > limit;
  const trimmed = hasMore ? bookings.slice(0, limit) : bookings;
  const nextCursor = hasMore ? trimmed[trimmed.length - 1]?.id ?? null : null;

  return NextResponse.json({ ok: true, bookings: trimmed, total, nextCursor });
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const initData = request.headers.get("x-telegram-init-data");
    const platformToken = process.env.TELEGRAM_BOT_TOKEN;
    if (!initData || !platformToken || !verifyInitData(initData, platformToken)) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    const tgUser = parseInitData(initData);
    if (!tgUser) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { landingId, serviceId, dateTime, name, phone, notes } = createBookingSchema.parse(body);

    const landing = await prisma.landing.findUnique({
      where: { id: landingId },
      select: {
        id: true,
        title: true,
        status: true,
        hasScheduleFeature: true,
        owner: { select: { telegramId: true, firstName: true, lastName: true } },
        botInstance: { select: { encryptedToken: true, notifyNewBooking: true } }
      }
    });
    if (!landing || landing.status !== "PUBLISHED") {
      return NextResponse.json({ message: "Landing not found" }, { status: 404 });
    }
    if (!landing.hasScheduleFeature) {
      return NextResponse.json({ message: "Scheduling is not enabled" }, { status: 403 });
    }

    let service = null;
    if (serviceId) {
      service = await prisma.service.findFirst({
        where: { id: serviceId, landingId: landing.id, isActive: true }
      });
      if (!service) {
        return NextResponse.json({ message: "Service not found" }, { status: 404 });
      }
    }

    const parsedDate = new Date(dateTime);
    if (Number.isNaN(parsedDate.getTime())) {
      return NextResponse.json({ message: "Invalid date" }, { status: 400 });
    }
    if (parsedDate.getTime() < Date.now()) {
      return NextResponse.json({ message: "Date must be in the future" }, { status: 400 });
    }

    const slots = await prisma.scheduleSlot.findMany({
      where: { landingId: landing.id, isActive: true }
    });

    if (slots.length === 0) {
      return NextResponse.json({ message: "Scheduling is not configured" }, { status: 400 });
    }

    const matchedSlot = findMatchingSlot(slots, parsedDate);
    if (!matchedSlot) {
      return NextResponse.json({ message: "Selected time is unavailable" }, { status: 400 });
    }

    const overlappingCount = await prisma.booking.count({
      where: {
        landingId: landing.id,
        status: { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED] },
        dateTime: { gte: matchedSlot.start, lt: matchedSlot.end }
      }
    });

    if (overlappingCount >= matchedSlot.maxBookings) {
      return NextResponse.json({ message: "Slot is already booked" }, { status: 409 });
    }

    const booking = await prisma.booking.create({
      data: {
        landingId: landing.id,
        serviceId: service?.id,
        visitorTelegramId: BigInt(tgUser.id),
        visitorName: name,
        visitorPhone: phone,
        dateTime: parsedDate,
        status: BookingStatus.PENDING,
        notes
      }
    });

    await prisma.analyticsEvent.create({
      data: {
        landingId: landing.id,
        type: "booking",
        metadata: service ? { serviceId: service.id } : undefined
      }
    });

    // Notify client and owner about the new booking via bot (non-blocking best-effort).
    void notifyNewBooking({
      booking,
      landing,
      serviceTitle: service?.title,
      visitorName: name,
      visitorPhone: phone,
      date: parsedDate
    });

    return NextResponse.json({ ok: true, booking });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ message: "Bad request", issues: error.issues }, { status: 400 });
    }
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}

type NotifyPayload = {
  booking: { id: string; visitorTelegramId: bigint };
  landing: {
    title: string | null;
    botInstance: { encryptedToken: string | null; notifyNewBooking: boolean } | null;
    owner: { telegramId: bigint | null; firstName: string | null; lastName: string | null } | null;
  };
  serviceTitle?: string | null;
  visitorName: string;
  visitorPhone: string;
  date: Date;
};

function formatDateTimeRu(date: Date): string {
  return new Intl.DateTimeFormat("ru-RU", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

async function notifyNewBooking(payload: NotifyPayload): Promise<void> {
  const { landing, booking, serviceTitle, visitorName, visitorPhone, date } = payload;
  const botToken = landing.botInstance?.encryptedToken ?? null;
  const notifyEnabled = landing.botInstance?.notifyNewBooking !== false;
  if (!botToken || !notifyEnabled) return;

  const baseService = serviceTitle ?? "Услуга";
  const when = formatDateTimeRu(date);
  const clientText = `Запись создана: ${baseService} · ${when}`;
  const ownerText = `Новая запись: ${visitorName} ${visitorPhone ? `(${visitorPhone}) ` : ""}· ${baseService} · ${when}`;

  await Promise.allSettled([
    sendTelegramMessage(botToken, booking.visitorTelegramId, clientText),
    sendTelegramMessage(botToken, landing.owner?.telegramId, ownerText)
  ]);
}

type Slot = {
  dayOfWeek: number | null;
  specificDate: Date | null;
  startTime: string;
  endTime: string;
  slotDuration: number;
  maxBookings: number;
};

function findMatchingSlot(
  slots: Slot[],
  date: Date
): { start: Date; end: Date; maxBookings: number } | null {
  for (const slot of slots) {
    const window = buildWindow(date, slot);
    if (!window) continue;

    const { start, end } = window;
    const durationMs = Math.max(slot.slotDuration, 1) * 60 * 1000;
    if (date.getTime() < start.getTime() || date.getTime() + durationMs > end.getTime()) {
      continue;
    }

    const offset = date.getTime() - start.getTime();
    if (offset % durationMs !== 0) {
      continue;
    }

    return { start: date, end: new Date(date.getTime() + durationMs), maxBookings: Math.max(slot.maxBookings, 1) };
  }
  return null;
}

function buildWindow(date: Date, slot: Slot): { start: Date; end: Date } | null {
  if (!isSlotActiveForDate(slot, date)) return null;

  const startMinutes = parseTimeMinutes(slot.startTime);
  const endMinutes = parseTimeMinutes(slot.endTime);
  if (startMinutes === null || endMinutes === null) return null;
  if (startMinutes >= endMinutes) return null;

  const dayStart = new Date(date);
  dayStart.setHours(0, 0, 0, 0);

  const start = new Date(dayStart.getTime() + startMinutes * 60 * 1000);
  const end = new Date(dayStart.getTime() + endMinutes * 60 * 1000);
  return { start, end };
}

function isSlotActiveForDate(slot: Slot, date: Date): boolean {
  if (slot.specificDate) {
    const specific = new Date(slot.specificDate);
    return specific.toDateString() === date.toDateString();
  }
  if (typeof slot.dayOfWeek !== "number") return false;
  return date.getDay() === slot.dayOfWeek;
}

function parseTimeMinutes(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const hours = Number.parseInt(match[1], 10);
  const minutes = Number.parseInt(match[2], 10);
  if (Number.isNaN(hours) || Number.isNaN(minutes) || hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}


