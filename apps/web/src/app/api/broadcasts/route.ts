import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@linxy/db/src/client";
import { resolveOwnerContext } from "@/lib/server/owner-context";

const createSchema = z.object({
  message: z.string().min(1).max(2000),
  imageUrl: z.string().url().max(2048).optional(),
  buttonText: z.string().min(1).max(64).optional(),
  buttonUrl: z.string().url().max(2048).optional(),
  segment: z.enum(["all", "active", "subscribed"]).default("all"),
  scheduledAt: z.string().datetime().optional()
});

export async function GET(request: Request): Promise<NextResponse> {
  const initData = request.headers.get("x-telegram-init-data");
  const ctx = await resolveOwnerContext(initData);
  if (!ctx.ok) {
    const status = ctx.reason === "config_missing" ? 500 : 401;
    return NextResponse.json({ message: "Unauthorized" }, { status });
  }

  const broadcasts = await prisma.broadcast.findMany({
    where: { landingId: ctx.landingId },
    orderBy: { createdAt: "desc" }
  });

  return NextResponse.json({ ok: true, broadcasts });
}

export async function POST(request: Request): Promise<NextResponse> {
  const initData = request.headers.get("x-telegram-init-data");
  const ctx = await resolveOwnerContext(initData);
  if (!ctx.ok) {
    const status = ctx.reason === "config_missing" ? 500 : 401;
    return NextResponse.json({ message: "Unauthorized" }, { status });
  }

  try {
    const body = createSchema.parse(await request.json());
    const scheduledAt = body.scheduledAt ? new Date(body.scheduledAt) : null;

    const created = await prisma.broadcast.create({
      data: {
        landingId: ctx.landingId,
        message: body.message,
        imageUrl: body.imageUrl ?? null,
        buttonText: body.buttonText ?? null,
        buttonUrl: body.buttonUrl ?? null,
        segment: body.segment,
        status: scheduledAt ? "SCHEDULED" : "DRAFT",
        scheduledAt
      }
    });

    return NextResponse.json({ ok: true, broadcast: created }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ message: "Bad request" }, { status: 400 });
    }
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}



