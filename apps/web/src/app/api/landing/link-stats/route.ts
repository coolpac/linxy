import { NextResponse } from "next/server";
import { prisma } from "@linxy/db/src/client";
import { resolveOwnerContext } from "@/lib/server/owner-context";

type StatsResponse = {
  ok: true;
  slug: string;
  botUsername: string;
  links: {
    https: string;
    telegram: string;
  };
  stats: {
    viewsTotal: number;
    views7d: number;
    uniqueTotal: number;
    unique7d: number;
    bookingsTotal: number;
    bookings7d: number;
    conversion: number;
  };
};

export async function GET(request: Request): Promise<NextResponse> {
  const initData = request.headers.get("x-telegram-init-data");
  const ctx = await resolveOwnerContext(initData);

  if (!ctx.ok) {
    const status = ctx.reason === "config_missing" ? 500 : 401;
    return NextResponse.json({ message: "Unauthorized" }, { status });
  }

  try {
    const landing = await prisma.landing.findUnique({
      where: { id: ctx.landingId },
      select: {
        slug: true,
        botInstance: { select: { botUsername: true } }
      }
    });

    if (!landing || !landing.botInstance) {
      return NextResponse.json({ message: "Landing not found" }, { status: 404 });
    }

    const now = Date.now();
    const since7d = new Date(now - 7 * 24 * 60 * 60 * 1000);

    const [viewsTotal, views7d, uniqueTotal, unique7d, bookingsTotal, bookings7d] = await Promise.all([
      prisma.analyticsEvent.count({ where: { landingId: ctx.landingId, type: "view" } }),
      prisma.analyticsEvent.count({ where: { landingId: ctx.landingId, type: "view", timestamp: { gte: since7d } } }),
      prisma.analyticsEvent
        .findMany({
          where: { landingId: ctx.landingId, type: "view" },
          select: { visitorId: true },
          distinct: ["visitorId"]
        })
        .then((rows) => rows.filter((r) => r.visitorId).length),
      prisma.analyticsEvent
        .findMany({
          where: { landingId: ctx.landingId, type: "view", timestamp: { gte: since7d } },
          select: { visitorId: true },
          distinct: ["visitorId"]
        })
        .then((rows) => rows.filter((r) => r.visitorId).length),
      prisma.booking.count({ where: { landingId: ctx.landingId } }),
      prisma.booking.count({ where: { landingId: ctx.landingId, createdAt: { gte: since7d } } })
    ]);

    const conversion = viewsTotal > 0 ? Number((bookingsTotal / viewsTotal).toFixed(3)) : 0;
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? process.env.APP_URL ?? "https://linxy.app";
    const https = `${appUrl.replace(/\/$/, "")}/landing/${landing.slug}`;
    const telegram = `https://t.me/${landing.botInstance.botUsername}`;

    const body: StatsResponse = {
      ok: true,
      slug: landing.slug,
      botUsername: landing.botInstance.botUsername,
      links: { https, telegram },
      stats: {
        viewsTotal,
        views7d,
        uniqueTotal,
        unique7d,
        bookingsTotal,
        bookings7d,
        conversion
      }
    };

    return NextResponse.json(body);
  } catch {
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}



