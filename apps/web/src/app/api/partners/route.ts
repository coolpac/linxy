import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@linxy/db/src/client";
import { resolveOwnerContext } from "@/lib/server/owner-context";

const createSchema = z.object({
  name: z.string().min(1).max(120),
  logoUrl: z.string().url().optional(),
  websiteUrl: z.string().url().optional(),
  isActive: z.boolean().default(true)
});

export async function GET(request: Request): Promise<NextResponse> {
  const initData = request.headers.get("x-telegram-init-data");
  const ctx = await resolveOwnerContext(initData);
  if (!ctx.ok) {
    const status = ctx.reason === "config_missing" ? 500 : 401;
    return NextResponse.json({ message: "Unauthorized" }, { status });
  }

  const partners = await prisma.partner.findMany({
    where: { landingId: ctx.landingId },
    orderBy: { order: "asc" }
  });

  return NextResponse.json({ ok: true, partners });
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
    const count = await prisma.partner.count({ where: { landingId: ctx.landingId } });

    const created = await prisma.partner.create({
      data: {
        landingId: ctx.landingId,
        name: body.name,
        logoUrl: body.logoUrl,
        websiteUrl: body.websiteUrl,
        isActive: body.isActive,
        order: count
      }
    });

    return NextResponse.json({ ok: true, partner: created }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ message: "Bad request" }, { status: 400 });
    }
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}



