import { NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@linxy/db/src/client";
import { resolveOwnerContext } from "@/lib/server/owner-context";

const REQUIRED_AUDIENCE = 1000;
const REQUIRED_BOOKINGS = 500;

const bodySchema = z.object({
  mode: z.enum(["free"])
});

export async function POST(request: Request): Promise<NextResponse> {
  const initData = request.headers.get("x-telegram-init-data");
  const ctx = await resolveOwnerContext(initData);

  if (!ctx.ok) {
    const status = ctx.reason === "config_missing" ? 500 : 401;
    return NextResponse.json({ message: "Unauthorized" }, { status });
  }

  try {
    const body = bodySchema.parse(await request.json());

    const landing = await prisma.landing.findUnique({
      where: { id: ctx.landingId },
      select: { id: true, hasVerificationBadge: true, botInstanceId: true }
    });

    if (!landing) {
      return NextResponse.json({ message: "Landing not found" }, { status: 404 });
    }

    if (landing.hasVerificationBadge) {
      return NextResponse.json({ ok: true, already: true });
    }

    if (body.mode === "free") {
      const [audienceCount, bookingsCount] = await Promise.all([
        landing.botInstanceId
          ? prisma.audienceMember.count({
              where: { botInstanceId: landing.botInstanceId, isBlocked: false }
            })
          : 0,
        prisma.booking.count({
          where: { landingId: ctx.landingId, status: { in: ["CONFIRMED", "COMPLETED"] } }
        })
      ]);

      const eligible = audienceCount >= REQUIRED_AUDIENCE && bookingsCount >= REQUIRED_BOOKINGS;
      if (!eligible) {
        return NextResponse.json({ message: "Not eligible for free badge" }, { status: 400 });
      }

      await prisma.landing.update({
        where: { id: landing.id },
        data: { hasVerificationBadge: true }
      });

      return NextResponse.json({ ok: true, granted: "free" });
    }

    return NextResponse.json({ message: "Unsupported mode" }, { status: 400 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ message: "Bad request" }, { status: 400 });
    }
    console.error("[verification-purchase]", error);
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}



