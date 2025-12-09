import { NextResponse } from "next/server";
import { prisma } from "@linxy/db/src/client";
import { resolveOwnerContext } from "@/lib/server/owner-context";

type DashboardResponse = {
  ok: true;
  landing: {
    id: string;
    slug: string;
    title: string;
    status: string;
    publishedAt: Date | null;
  };
  subscription: {
    plan: string;
    status: string;
    currentPeriodEnd: Date | null;
    daysLeft: number;
  };
  features: {
    hasVerificationBadge: boolean;
    hasBrandRemoved: boolean;
    hasScheduleFeature: boolean;
  };
  stats: {
    views7d: number;
    bookings7d: number;
    ctaClicks7d: number;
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
        id: true,
        slug: true,
        title: true,
        status: true,
        publishedAt: true,
        hasVerificationBadge: true,
        hasBrandRemoved: true,
        hasScheduleFeature: true
      }
    });

    if (!landing) {
      return NextResponse.json({ message: "Landing not found" }, { status: 404 });
    }

    const subscription = await prisma.subscription.findUnique({
      where: { userId: ctx.userId },
      select: {
        plan: true,
        status: true,
        currentPeriodEnd: true
      }
    });

    const now = Date.now();
    const end = subscription?.currentPeriodEnd?.getTime() ?? now;
    const daysLeft = Math.max(0, Math.ceil((end - now) / (1000 * 60 * 60 * 24)));

    const since = new Date(now - 7 * 24 * 60 * 60 * 1000);
    const [views7d, bookings7d, ctaClicks7d] = await Promise.all([
      prisma.analyticsEvent.count({ where: { landingId: landing.id, type: "view", timestamp: { gte: since } } }),
      prisma.analyticsEvent.count({ where: { landingId: landing.id, type: "booking", timestamp: { gte: since } } }),
      prisma.analyticsEvent.count({ where: { landingId: landing.id, type: "cta_click", timestamp: { gte: since } } })
    ]);

    const body: DashboardResponse = {
      ok: true,
      landing: {
        id: landing.id,
        slug: landing.slug,
        title: landing.title,
        status: landing.status,
        publishedAt: landing.publishedAt
      },
      subscription: {
        plan: subscription?.plan ?? ctx.plan,
        status: subscription?.status ?? "ACTIVE",
        currentPeriodEnd: subscription?.currentPeriodEnd ?? null,
        daysLeft
      },
      features: {
        hasVerificationBadge: landing.hasVerificationBadge,
        hasBrandRemoved: landing.hasBrandRemoved,
        hasScheduleFeature: landing.hasScheduleFeature
      },
      stats: {
        views7d,
        bookings7d,
        ctaClicks7d
      }
    };

    return NextResponse.json(body);
  } catch {
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}



