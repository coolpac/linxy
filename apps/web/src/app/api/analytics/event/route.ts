import { NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@linxy/db/src/client";

const bodySchema = z.object({
  landingId: z.string().min(1),
  type: z.enum(["view", "cta_click", "service_view", "booking", "social_click"]),
  metadata: z.record(z.any()).optional()
});

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = bodySchema.parse(await request.json());

    await prisma.analyticsEvent.create({
      data: {
        landingId: body.landingId,
        type: body.type,
        metadata: body.metadata ?? undefined
      }
    });

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ message: "Bad request" }, { status: 400 });
    }
    console.error("[analytics-event]", error);
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}



