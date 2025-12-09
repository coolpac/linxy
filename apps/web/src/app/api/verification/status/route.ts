import { NextResponse } from "next/server";

import { prisma } from "@linxy/db/src/client";
import { resolveOwnerContext } from "@/lib/server/owner-context";

type StatusResponse = {
  ok: true;
  hasBadge: boolean;
  eligibleForFree: boolean;
  stats: {
    audienceCount: number;
    bookingsCount: number;
    requiredAudience: number;
    requiredBookings: number;
  };
};

const REQUIRED_AUDIENCE = 1000;
const REQUIRED_BOOKINGS = 500;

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
      select: { hasVerificationBadge: true, botInstanceId: true }
    });

    if (!landing) {
      return NextResponse.json({ message: "Landing not found" }, { status: 404 });
    }

    const [audienceCount, bookingsCount] = await Promise.all([
      landing.botInstanceId
        ? prisma.audienceMember.count({
            where: { botInstanceId: landing.botInstanceId, isBlocked: false }
          })
        : 0,
      prisma.booking.count({
        where: {
          landingId: ctx.landingId,
          status: { in: ["CONFIRMED", "COMPLETED"] }
        }
      })
    ]);

    const eligibleForFree = audienceCount >= REQUIRED_AUDIENCE && bookingsCount >= REQUIRED_BOOKINGS;

    const body: StatusResponse = {
      ok: true,
      hasBadge: landing.hasVerificationBadge,
      eligibleForFree,
      stats: {
        audienceCount,
        bookingsCount,
        requiredAudience: REQUIRED_AUDIENCE,
        requiredBookings: REQUIRED_BOOKINGS
      }
    };

    return NextResponse.json(body);
  } catch (error) {
    console.error("[verification-status]", error);
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}



