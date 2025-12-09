import { NextResponse } from "next/server";
import { SubscriptionPlan } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@linxy/db/src/client";
import { resolveOwnerContext } from "@/lib/server/owner-context";

const slotInputSchema = z.object({
  dayOfWeek: z.number().int().min(0).max(6).nullable().optional(),
  specificDate: z.string().datetime().nullable().optional(),
  startTime: z.string().regex(/^(\d{1,2}):(\d{2})$/),
  endTime: z.string().regex(/^(\d{1,2}):(\d{2})$/),
  slotDuration: z.number().int().min(5).max(480),
  maxBookings: z.number().int().min(1).max(50),
  isActive: z.boolean().default(true)
});

export async function GET(request: Request): Promise<NextResponse> {
  const initData = request.headers.get("x-telegram-init-data");
  const ctx = await resolveOwnerContext(initData);
  if (!ctx.ok) {
    const status = ctx.reason === "config_missing" ? 500 : 401;
    return NextResponse.json({ message: "Unauthorized" }, { status });
  }

  const landing = await prisma.landing.findUnique({
    where: { id: ctx.landingId },
    select: { id: true, hasScheduleFeature: true }
  });

  if (!landing) {
    return NextResponse.json({ message: "Landing not found" }, { status: 404 });
  }

  const hasAccess = landing.hasScheduleFeature || ctx.plan === SubscriptionPlan.PREMIUM;
  if (!hasAccess) {
    return NextResponse.json({ ok: true, hasAccess: false });
  }

  const slots = await prisma.scheduleSlot.findMany({
    where: { landingId: landing.id },
    orderBy: [{ specificDate: "asc" }, { dayOfWeek: "asc" }, { startTime: "asc" }]
  });

  return NextResponse.json({
    ok: true,
    hasAccess: true,
    slots: slots.map((slot) => ({
      id: slot.id,
      dayOfWeek: slot.dayOfWeek,
      specificDate: slot.specificDate,
      startTime: slot.startTime,
      endTime: slot.endTime,
      slotDuration: slot.slotDuration,
      maxBookings: slot.maxBookings,
      isActive: slot.isActive
    })),
    accepting: slots.some((slot) => slot.isActive)
  });
}

export async function PUT(request: Request): Promise<NextResponse> {
  const initData = request.headers.get("x-telegram-init-data");
  const ctx = await resolveOwnerContext(initData);
  if (!ctx.ok) {
    const status = ctx.reason === "config_missing" ? 500 : 401;
    return NextResponse.json({ message: "Unauthorized" }, { status });
  }

  const landing = await prisma.landing.findUnique({
    where: { id: ctx.landingId },
    select: { id: true, hasScheduleFeature: true }
  });

  if (!landing) {
    return NextResponse.json({ message: "Landing not found" }, { status: 404 });
  }

  const hasAccess = landing.hasScheduleFeature || ctx.plan === SubscriptionPlan.PREMIUM;
  if (!hasAccess) {
    return NextResponse.json({ message: "Schedule feature is locked" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsedSlots = z.array(slotInputSchema).min(0).max(200).parse(body.slots ?? []);

    await prisma.$transaction([
      prisma.scheduleSlot.deleteMany({ where: { landingId: landing.id } }),
      prisma.scheduleSlot.createMany({
        data: parsedSlots.map((slot) => ({
          landingId: landing.id,
          dayOfWeek: slot.dayOfWeek ?? null,
          specificDate: slot.specificDate ? new Date(slot.specificDate) : null,
          startTime: slot.startTime,
          endTime: slot.endTime,
          slotDuration: slot.slotDuration,
          maxBookings: slot.maxBookings,
          isActive: slot.isActive
        }))
      })
    ]);

    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ message: "Bad request", issues: error.issues }, { status: 400 });
    }
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}


