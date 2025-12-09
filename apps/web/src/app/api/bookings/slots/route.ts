import { NextResponse } from "next/server";
import { BookingStatus } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@linxy/db/src/client";
import { resolveOwnerContext } from "@/lib/server/owner-context";

const querySchema = z.object({
  landingId: z.string().min(1).optional(),
  days: z
    .preprocess((value) => {
      if (typeof value === "string") return Number.parseInt(value, 10);
      if (typeof value === "number") return value;
      return undefined;
    }, z.number().int().min(1).max(30))
    .default(14)
});

type ScheduleSlot = {
  dayOfWeek: number | null;
  specificDate: Date | null;
  startTime: string;
  endTime: string;
  slotDuration: number;
  maxBookings: number;
};

type BookingEntry = {
  dateTime: Date;
};

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const parseResult = querySchema.safeParse({
      landingId: searchParams.get("landingId") ?? undefined,
      days: searchParams.get("days")
    });

    if (!parseResult.success) {
      return NextResponse.json({ message: "Bad request" }, { status: 400 });
    }

    let landingId = parseResult.data.landingId;
    const { days } = parseResult.data;

    if (!landingId) {
      const ctx = await resolveOwnerContext(request.headers.get("x-telegram-init-data"));
      if (!ctx.ok) {
        const status = ctx.reason === "config_missing" ? 500 : 401;
        return NextResponse.json({ message: "Unauthorized" }, { status });
      }
      landingId = ctx.landingId;
    }

    const landing = await prisma.landing.findUnique({
      where: { id: landingId },
      select: { id: true, status: true, hasScheduleFeature: true }
    });

    if (!landing) {
      return NextResponse.json({ message: "Landing not found" }, { status: 404 });
    }

    const isOwnerCall = !parseResult.data.landingId; // resolved via initData
    if (!isOwnerCall && landing.status !== "PUBLISHED") {
      return NextResponse.json({ message: "Landing not found" }, { status: 404 });
    }

    if (!landing.hasScheduleFeature) {
      return NextResponse.json({ message: "Scheduling is disabled" }, { status: 403 });
    }

    const slots = await prisma.scheduleSlot.findMany({
      where: { landingId: landing.id, isActive: true },
      orderBy: [{ specificDate: "asc" }, { dayOfWeek: "asc" }, { startTime: "asc" }]
    });

    if (slots.length === 0) {
      return NextResponse.json({ ok: true, days: [] });
    }

    const now = new Date();
    const end = new Date(now);
    end.setDate(end.getDate() + days);

    const bookings = await prisma.booking.findMany({
      where: {
        landingId: landing.id,
        status: { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED] },
        dateTime: { gte: now, lte: end }
      },
      select: { dateTime: true }
    });

    const slotDays = buildAvailableSlots(slots, bookings, now, end);

    return NextResponse.json({ ok: true, days: slotDays });
  } catch (error) {
    console.error("[bookings/slots]", error);
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}

function buildAvailableSlots(
  slots: ScheduleSlot[],
  bookings: BookingEntry[],
  start: Date,
  end: Date
): Array<{ date: string; slots: Array<{ dateTime: string; label: string }> }> {
  const result: Record<string, Array<{ dateTime: string; label: string }>> = {};
  const bookingsList = bookings.map((b) => b.dateTime.getTime());

  slots.forEach((slot) => {
    const durationMs = Math.max(slot.slotDuration, 1) * 60 * 1000;
    const windowDates = collectDatesForSlot(slot, start, end);

    windowDates.forEach((date) => {
      const { startMs, endMs } = buildDayWindow(date, slot.startTime, slot.endTime);
      if (!startMs || !endMs || startMs >= endMs) return;

      for (let current = startMs; current + durationMs <= endMs; current += durationMs) {
        if (current < start.getTime()) continue;

        const overlappingCount = bookingsList.filter(
          (ts) => ts >= current && ts < current + durationMs
        ).length;

        if (overlappingCount >= Math.max(slot.maxBookings, 1)) continue;

        const slotDate = new Date(current);
        const dateKey = toDateKey(slotDate);

        if (!result[dateKey]) {
          result[dateKey] = [];
        }

        result[dateKey].push({
          dateTime: slotDate.toISOString(),
          label: formatTime(slotDate)
        });
      }
    });
  });

  return Object.entries(result)
    .map(([date, daySlots]) => ({
      date,
      slots: daySlots.sort((a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime())
    }))
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
}

function collectDatesForSlot(slot: ScheduleSlot, start: Date, end: Date): Date[] {
  const dates: Date[] = [];

  if (slot.specificDate) {
    const specific = new Date(slot.specificDate);
    if (specific >= start && specific <= end) {
      dates.push(specific);
    }
    return dates;
  }

  if (typeof slot.dayOfWeek !== "number" || slot.dayOfWeek < 0 || slot.dayOfWeek > 6) {
    return dates;
  }

  const cursor = new Date(start);
  cursor.setHours(0, 0, 0, 0);

  while (cursor <= end) {
    if (cursor.getDay() === slot.dayOfWeek) {
      dates.push(new Date(cursor));
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  return dates;
}

function buildDayWindow(date: Date, startTime: string, endTime: string): { startMs: number | null; endMs: number | null } {
  const startMinutes = parseTimeToMinutes(startTime);
  const endMinutes = parseTimeToMinutes(endTime);
  if (startMinutes === null || endMinutes === null) {
    return { startMs: null, endMs: null };
  }

  const dayStart = new Date(date);
  dayStart.setHours(0, 0, 0, 0);

  const startMs = dayStart.getTime() + startMinutes * 60 * 1000;
  const endMs = dayStart.getTime() + endMinutes * 60 * 1000;

  return { startMs, endMs };
}

function parseTimeToMinutes(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const hours = Number.parseInt(match[1], 10);
  const minutes = Number.parseInt(match[2], 10);
  if (Number.isNaN(hours) || Number.isNaN(minutes) || hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

function toDateKey(date: Date): string {
  return date.toLocaleDateString("en-CA");
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString("ru-RU", {
    hour: "2-digit",
    minute: "2-digit"
  });
}

