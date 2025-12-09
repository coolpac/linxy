import { SubscriptionPlan } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@linxy/db/src/client";
import { resolveOwnerContext } from "@/lib/server/owner-context";

type Period = "7d" | "30d" | "90d" | "all";

type SummaryResponse = {
  ok: true;
  plan: SubscriptionPlan;
  period: {
    requested: Period;
    effective: Period;
    start: string | null;
    end: string;
    limited: boolean;
  };
  metrics: {
    views: number;
    uniqueVisitors: number;
    ctaClicks: number;
    bookings: number;
    conversion: number;
  };
  timeline: Array<{ date: string; views: number; ctaClicks: number; bookings: number }>;
  funnel: { views: number; ctaClicks: number; bookings: number; conversion: number };
  topServices: Array<{ id: string; title: string; views: number; bookings: number }>;
  geography: Array<{ locale: string; count: number }>;
};

const periodSchema = z.enum(["7d", "30d", "90d", "all"]);
const PERIOD_DAYS: Record<Exclude<Period, "all">, number> = { "7d": 7, "30d": 30, "90d": 90 };
const MS_IN_DAY = 24 * 60 * 60 * 1000;

export async function GET(request: Request): Promise<NextResponse> {
  const initData = request.headers.get("x-telegram-init-data");
  const ctx = await resolveOwnerContext(initData);

  if (!ctx.ok) {
    const status = ctx.reason === "config_missing" ? 500 : 401;
    return NextResponse.json({ message: "Unauthorized" }, { status });
  }

  try {
    const { searchParams } = new URL(request.url);
    const requestedRaw = searchParams.get("period") ?? "7d";
    const parsed = periodSchema.safeParse(requestedRaw);
    const requested: Period = parsed.success ? parsed.data : "7d";

    const limited = ctx.plan === SubscriptionPlan.PRO && requested !== "7d";
    const effective: Period = limited ? "7d" : requested;

    const now = new Date();
    const start =
      effective === "all" ? null : new Date(now.getTime() - PERIOD_DAYS[effective] * MS_IN_DAY);

    const analyticsWhere = start
      ? { landingId: ctx.landingId, timestamp: { gte: start } }
      : { landingId: ctx.landingId };

    const bookingWhere = start
      ? { landingId: ctx.landingId, createdAt: { gte: start } }
      : { landingId: ctx.landingId };

    const [events, bookings] = await Promise.all([
      prisma.analyticsEvent.findMany({
        where: analyticsWhere,
        select: { type: true, visitorId: true, timestamp: true, metadata: true }
      }),
      prisma.booking.findMany({
        where: bookingWhere,
        select: { createdAt: true, serviceId: true }
      })
    ]);

    const views = events.filter((event) => event.type === "view").length;
    const ctaClicks = events.filter((event) => event.type === "cta_click").length;
    const uniqueVisitors = new Set<string>();
    const geographyMap = new Map<string, number>();
    const topServicesMap = new Map<string, { views: number; bookings: number }>();

    events.forEach((event) => {
      if (event.visitorId) {
        uniqueVisitors.add(event.visitorId);
      }
      const serviceId = extractString(event.metadata, ["serviceId", "service_id"]);
      if (serviceId) {
        const entry = topServicesMap.get(serviceId) ?? { views: 0, bookings: 0 };
        if (event.type === "service_view") {
          entry.views += 1;
        }
        if (event.type === "booking") {
          entry.bookings += 1;
        }
        topServicesMap.set(serviceId, entry);
      }
      const locale = extractString(event.metadata, ["languageCode", "language_code", "locale"]);
      if (locale) {
        geographyMap.set(locale, (geographyMap.get(locale) ?? 0) + 1);
      }
    });

    bookings.forEach((booking) => {
      if (booking.serviceId) {
        const entry = topServicesMap.get(booking.serviceId) ?? { views: 0, bookings: 0 };
        entry.bookings += 1;
        topServicesMap.set(booking.serviceId, entry);
      }
    });

    const serviceIds = Array.from(topServicesMap.keys());
    const services =
      serviceIds.length > 0
        ? await prisma.service.findMany({
            where: { id: { in: serviceIds } },
            select: { id: true, title: true }
          })
        : [];

    const topServices = serviceIds
      .map((id) => {
        const entry = topServicesMap.get(id) ?? { views: 0, bookings: 0 };
        const title = services.find((service) => service.id === id)?.title ?? "Без названия";
        return { id, title, views: entry.views, bookings: entry.bookings };
      })
      .sort((a, b) => b.views + b.bookings - (a.views + a.bookings))
      .slice(0, 5);

    const geography = Array.from(geographyMap.entries())
      .map(([locale, count]) => ({ locale, count }))
      .sort((a, b) => b.count - a.count);

    const timeline = buildTimeline(events, bookings, start ?? null, now);
    const bookingsCount = bookings.length;
    const conversion = views > 0 ? Number((bookingsCount / views).toFixed(3)) : 0;

    const body: SummaryResponse = {
      ok: true,
      plan: ctx.plan,
      period: {
        requested,
        effective,
        start: start ? start.toISOString() : null,
        end: now.toISOString(),
        limited
      },
      metrics: {
        views,
        uniqueVisitors: uniqueVisitors.size,
        ctaClicks,
        bookings: bookingsCount,
        conversion
      },
      timeline,
      funnel: { views, ctaClicks, bookings: bookingsCount, conversion },
      topServices,
      geography
    };

    return NextResponse.json(body);
  } catch (error) {
    console.error("[analytics-summary]", error);
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}

function extractString(source: unknown, keys: string[]): string | null {
  if (!source || typeof source !== "object" || Array.isArray(source)) {
    return null;
  }
  const record = source as Record<string, unknown>;
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim().length > 0) {
      return value;
    }
  }
  return null;
}

function buildTimeline(
  events: Array<{ type: string; timestamp: Date }>,
  bookings: Array<{ createdAt: Date }>,
  start: Date | null,
  end: Date
): Array<{ date: string; views: number; ctaClicks: number; bookings: number }> {
  const firstEventTime = events.length > 0 ? Math.min(...events.map((e) => e.timestamp.getTime())) : null;
  const firstBookingTime = bookings.length > 0 ? Math.min(...bookings.map((b) => b.createdAt.getTime())) : null;
  const earliest = [start?.getTime(), firstEventTime, firstBookingTime]
    .filter((value): value is number => typeof value === "number" && !Number.isNaN(value))
    .reduce<number | null>((min, value) => (min === null || value < min ? value : min), null);

  const rangeStart = earliest ? new Date(earliest) : start ?? end;
  const dayKeys = enumerateDays(rangeStart, end);

  const timelineMap = new Map<string, { views: number; ctaClicks: number; bookings: number }>();
  dayKeys.forEach((key) => {
    timelineMap.set(key, { views: 0, ctaClicks: 0, bookings: 0 });
  });

  events.forEach((event) => {
    const key = formatDay(event.timestamp);
    const bucket = timelineMap.get(key);
    if (!bucket) return;
    if (event.type === "view") bucket.views += 1;
    if (event.type === "cta_click") bucket.ctaClicks += 1;
  });

  bookings.forEach((booking) => {
    const key = formatDay(booking.createdAt);
    const bucket = timelineMap.get(key);
    if (bucket) {
      bucket.bookings += 1;
    }
  });

  return Array.from(timelineMap.entries())
    .map(([date, value]) => ({ date, ...value }))
    .sort((a, b) => (a.date < b.date ? -1 : 1));
}

function enumerateDays(start: Date, end: Date): string[] {
  const keys: string[] = [];
  const cursor = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate()));
  const endUtc = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate()));

  while (cursor <= endUtc) {
    keys.push(formatDay(cursor));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return keys;
}

function formatDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}



