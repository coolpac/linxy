import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@linxy/db/src/client";
import { resolveOwnerContext } from "@/lib/server/owner-context";

const querySchema = z.object({
  landingId: z.string().min(1).optional()
});

const bodySchema = z.object({
  modalVariant: z.enum(["card", "sheet", "fullscreen"]).optional(),
  slotStyle: z.enum(["classic", "chips"]).optional(),
  blurOverlay: z.boolean().optional()
});

function toResponse(landing: { bookingModalVariant: string; bookingSlotStyle: string; bookingBlurOverlay: boolean }) {
  return {
    ok: true,
    settings: {
      modalVariant: landing.bookingModalVariant || "card",
      slotStyle: landing.bookingSlotStyle || "classic",
      blurOverlay: Boolean(landing.bookingBlurOverlay)
    }
  };
}

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const parsed = querySchema.safeParse({ landingId: searchParams.get("landingId") ?? undefined });
    if (!parsed.success) {
      return NextResponse.json({ message: "Bad request" }, { status: 400 });
    }

    const landingId = parsed.data.landingId;
    let targetLandingId: string | null = landingId ?? null;

    if (!targetLandingId) {
      const ctx = await resolveOwnerContext(request.headers.get("x-telegram-init-data"));
      if (!ctx.ok) {
        const status = ctx.reason === "config_missing" ? 500 : 401;
        return NextResponse.json({ message: "Unauthorized" }, { status });
      }
      targetLandingId = ctx.landingId;
    }

    const landing = await prisma.landing.findUnique({
      where: { id: targetLandingId },
      select: {
        status: true,
        bookingModalVariant: true,
        bookingSlotStyle: true,
        bookingBlurOverlay: true
      }
    });

    if (!landing || landing.status !== "PUBLISHED") {
      // allow owner even if draft
      if (landingId === null) {
        const ownerCtx = await resolveOwnerContext(request.headers.get("x-telegram-init-data"));
        if (!ownerCtx.ok || ownerCtx.landingId !== targetLandingId) {
          return NextResponse.json({ message: "Landing not found" }, { status: 404 });
        }
      } else {
        return NextResponse.json({ message: "Landing not found" }, { status: 404 });
      }
    }

    return NextResponse.json(toResponse(landing ?? { bookingModalVariant: "card", bookingSlotStyle: "classic", bookingBlurOverlay: false }));
  } catch (error) {
    console.error("[booking-settings GET]", error);
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}

export async function PUT(request: Request): Promise<NextResponse> {
  try {
    const ctx = await resolveOwnerContext(request.headers.get("x-telegram-init-data"));
    if (!ctx.ok) {
      const status = ctx.reason === "config_missing" ? 500 : 401;
      return NextResponse.json({ message: "Unauthorized" }, { status });
    }

    const body = bodySchema.parse(await request.json());

    const updated = await prisma.landing.update({
      where: { id: ctx.landingId },
      data: {
        bookingModalVariant: body.modalVariant ?? undefined,
        bookingSlotStyle: body.slotStyle ?? undefined,
        bookingBlurOverlay: body.blurOverlay ?? undefined
      },
      select: {
        bookingModalVariant: true,
        bookingSlotStyle: true,
        bookingBlurOverlay: true
      }
    });

    return NextResponse.json(toResponse(updated));
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ message: "Bad request", issues: error.issues }, { status: 400 });
    }
    console.error("[booking-settings PUT]", error);
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}


