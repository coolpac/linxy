import { NextResponse } from "next/server";
import { BookingStatus } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@linxy/db/src/client";
import { parseInitData, verifyInitData } from "@/lib/server/telegram-auth";
import { sendTelegramMessage } from "@/lib/server/telegram-bot";

const bodySchema = z.object({
  dateTime: z.string().min(1)
});

type RouteContext = { params: { id: string } };

export async function PATCH(request: Request, { params }: RouteContext): Promise<NextResponse> {
  const platformToken = process.env.TELEGRAM_BOT_TOKEN;
  const initData = request.headers.get("x-telegram-init-data");

  if (!platformToken || !initData || !verifyInitData(initData, platformToken)) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const tgUser = parseInitData(initData);
  if (!tgUser) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const { dateTime } = bodySchema.parse(await request.json());
    const parsedDate = new Date(dateTime);
    if (Number.isNaN(parsedDate.getTime())) {
      return NextResponse.json({ message: "Invalid date" }, { status: 400 });
    }
    if (parsedDate.getTime() < Date.now()) {
      return NextResponse.json({ message: "Date must be in the future" }, { status: 400 });
    }

    const booking = await prisma.booking.findUnique({
      where: { id: params.id },
      include: {
        landing: {
          select: {
            id: true,
            botInstance: { select: { encryptedToken: true, notifyNewBooking: true } },
            owner: { select: { telegramId: true } },
            scheduleSlots: true
          }
        },
        service: { select: { title: true } }
      }
    });

    if (!booking || booking.visitorTelegramId !== BigInt(tgUser.id)) {
      return NextResponse.json({ message: "Not found" }, { status: 404 });
    }

    if (booking.status === BookingStatus.CANCELLED || booking.status === BookingStatus.COMPLETED) {
      return NextResponse.json({ message: "Cannot reschedule this booking" }, { status: 400 });
    }

    const slots = booking.landing.scheduleSlots.filter((s) => s.isActive);
    if (slots.length === 0) {
      return NextResponse.json({ message: "Scheduling is not configured" }, { status: 400 });
    }

    const matchedSlot = findMatchingSlot(slots, parsedDate);
    if (!matchedSlot) {
      return NextResponse.json({ message: "Selected time is unavailable" }, { status: 400 });
    }

    const overlappingCount = await prisma.booking.count({
      where: {
        landingId: booking.landingId,
        id: { not: booking.id },
        status: { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED] },
        dateTime: { gte: matchedSlot.start, lt: matchedSlot.end }
      }
    });
    if (overlappingCount >= matchedSlot.maxBookings) {
      return NextResponse.json({ message: "Slot is already booked" }, { status: 409 });
    }

    const updated = await prisma.booking.update({
      where: { id: booking.id },
      data: { dateTime: parsedDate, status: BookingStatus.PENDING }
    });

    void notifyReschedule({
      encryptedToken: booking.landing.botInstance?.encryptedToken ?? null,
      notifyEnabled: booking.landing.botInstance?.notifyNewBooking !== false,
      visitorTelegramId: booking.visitorTelegramId,
      ownerTelegramId: booking.landing.owner?.telegramId,
      serviceTitle: booking.service?.title,
      oldDate: booking.dateTime,
      newDate: parsedDate
    });

    return NextResponse.json({ ok: true, booking: updated });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ message: "Bad request", issues: error.issues }, { status: 400 });
    }
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}

type Slot = {
  dayOfWeek: number | null;
  specificDate: Date | null;
  startTime: string;
  endTime: string;
  slotDuration: number;
  maxBookings: number;
  isActive: boolean;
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

function formatDateTimeRu(value: Date): string {
  return new Intl.DateTimeFormat("ru-RU", { dateStyle: "medium", timeStyle: "short" }).format(value);
}

async function notifyReschedule(opts: {
  encryptedToken: string | null;
  notifyEnabled: boolean;
  visitorTelegramId: bigint;
  ownerTelegramId: bigint | null | undefined;
  serviceTitle?: string | null;
  oldDate: Date;
  newDate: Date;
}): Promise<void> {
  if (!opts.encryptedToken || !opts.notifyEnabled) return;
  const service = opts.serviceTitle ?? "Услуга";
  const oldWhen = formatDateTimeRu(opts.oldDate);
  const newWhen = formatDateTimeRu(opts.newDate);
  const clientText = `Перенос записи: ${service}\nБыло: ${oldWhen}\nСтало: ${newWhen}`;
  const ownerText = `Клиент перенёс запись: ${service}\nБыло: ${oldWhen}\nСтало: ${newWhen}`;

  await Promise.allSettled([
    sendTelegramMessage(opts.encryptedToken, opts.visitorTelegramId, clientText),
    sendTelegramMessage(opts.encryptedToken, opts.ownerTelegramId, ownerText)
  ]);
}


