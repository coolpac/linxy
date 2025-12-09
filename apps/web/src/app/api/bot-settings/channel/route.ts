import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@linxy/db/src/client";
import { resolveOwnerContext } from "@/lib/server/owner-context";

const bodySchema = z.object({
  requireSubscription: z.boolean(),
  channelUsername: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^@[a-z0-9_]{5,}$/i, "Неверный формат @username")
    .optional()
});

export async function PUT(request: Request): Promise<NextResponse> {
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
      select: { botInstanceId: true }
    });
    if (!landing?.botInstanceId) {
      return NextResponse.json({ message: "Landing not found" }, { status: 404 });
    }

    await prisma.botInstance.update({
      where: { id: landing.botInstanceId },
      data: {
        requiredChannelUsername: body.requireSubscription ? body.channelUsername : null,
        requiredChannelId: body.requireSubscription ? undefined : null
      }
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ message: "Bad request" }, { status: 400 });
    }
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}



