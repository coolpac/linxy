import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@linxy/db/src/client";
import { resolveOwnerContext } from "@/lib/server/owner-context";

const updateSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  logoUrl: z.string().url().optional().nullable(),
  websiteUrl: z.string().url().optional().nullable(),
  isActive: z.boolean().optional()
});

type RouteContext = { params: { id: string } };

export async function GET(request: Request, { params }: RouteContext): Promise<NextResponse> {
  const initData = request.headers.get("x-telegram-init-data");
  const ctx = await resolveOwnerContext(initData);
  if (!ctx.ok) {
    const status = ctx.reason === "config_missing" ? 500 : 401;
    return NextResponse.json({ message: "Unauthorized" }, { status });
  }

  const partner = await prisma.partner.findUnique({ where: { id: params.id } });
  if (!partner || partner.landingId !== ctx.landingId) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true, partner });
}

export async function PUT(request: Request, { params }: RouteContext): Promise<NextResponse> {
  const initData = request.headers.get("x-telegram-init-data");
  const ctx = await resolveOwnerContext(initData);
  if (!ctx.ok) {
    const status = ctx.reason === "config_missing" ? 500 : 401;
    return NextResponse.json({ message: "Unauthorized" }, { status });
  }

  try {
    const body = updateSchema.parse(await request.json());
    const partner = await prisma.partner.findUnique({ where: { id: params.id } });
    if (!partner || partner.landingId !== ctx.landingId) {
      return NextResponse.json({ message: "Not found" }, { status: 404 });
    }

    const updated = await prisma.partner.update({
      where: { id: params.id },
      data: {
        name: body.name ?? partner.name,
        logoUrl: body.logoUrl === undefined ? partner.logoUrl : body.logoUrl ?? null,
        websiteUrl: body.websiteUrl === undefined ? partner.websiteUrl : body.websiteUrl ?? null,
        isActive: body.isActive ?? partner.isActive
      }
    });

    return NextResponse.json({ ok: true, partner: updated });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ message: "Bad request" }, { status: 400 });
    }
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: RouteContext): Promise<NextResponse> {
  const initData = request.headers.get("x-telegram-init-data");
  const ctx = await resolveOwnerContext(initData);
  if (!ctx.ok) {
    const status = ctx.reason === "config_missing" ? 500 : 401;
    return NextResponse.json({ message: "Unauthorized" }, { status });
  }

  const partner = await prisma.partner.findUnique({ where: { id: params.id } });
  if (!partner || partner.landingId !== ctx.landingId) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  await prisma.partner.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}



