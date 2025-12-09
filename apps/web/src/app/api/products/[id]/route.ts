import { NextResponse } from "next/server";
import { z } from "zod";
import { DigitalDelivery, ProductType } from "@prisma/client";
import { prisma } from "@linxy/db/src/client";
import { resolveOwnerContext } from "@/lib/server/owner-context";

const updateSchema = z
  .object({
    title: z.string().min(1).max(160).optional(),
    description: z.string().max(800).optional().nullable(),
    imageUrl: z.string().url().optional().nullable(),
    price: z.number().int().positive().optional().nullable(),
    oldPrice: z.number().int().positive().optional().nullable(),
    currency: z.string().optional(),
    ctaText: z.string().min(1).max(60).optional(),
    ctaUrl: z.string().url().optional(),
    isActive: z.boolean().optional(),
    type: z.nativeEnum(ProductType).optional(),
    digitalDelivery: z.nativeEnum(DigitalDelivery).optional().nullable(),
    digitalUrl: z.string().url().optional().nullable(),
    digitalInstruction: z.string().max(2000).optional().nullable()
  })
  .superRefine((value, ctx) => {
    const priceVal = typeof value.price === "number" ? value.price : null;
    const oldPriceVal = typeof value.oldPrice === "number" ? value.oldPrice : null;
    if (priceVal !== null && oldPriceVal !== null && oldPriceVal <= priceVal) {
      ctx.addIssue({ code: "custom", message: "Старая цена должна быть больше текущей", path: ["oldPrice"] });
    }
  });

type RouteContext = { params: { id: string } };

export async function GET(request: Request, { params }: RouteContext): Promise<NextResponse> {
  const initData = request.headers.get("x-telegram-init-data");
  const ctx = await resolveOwnerContext(initData);
  if (!ctx.ok) {
    const status = ctx.reason === "config_missing" ? 500 : 401;
    return NextResponse.json({ message: "Unauthorized" }, { status });
  }

  const product = await prisma.product.findUnique({ where: { id: params.id } });
  if (!product || product.landingId !== ctx.landingId) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true, product });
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
    const product = await prisma.product.findUnique({ where: { id: params.id } });
    if (!product || product.landingId !== ctx.landingId) {
      return NextResponse.json({ message: "Not found" }, { status: 404 });
    }

    const nextType = body.type ?? product.type;
    const nextDelivery = nextType === ProductType.DIGITAL ? body.digitalDelivery ?? product.digitalDelivery : null;
    const nextDigitalUrl =
      nextType === ProductType.DIGITAL && nextDelivery === DigitalDelivery.LINK
        ? body.digitalUrl === undefined
          ? product.digitalUrl
          : body.digitalUrl ?? null
        : null;
    const nextDigitalInstruction =
      nextType === ProductType.DIGITAL
        ? body.digitalInstruction === undefined
          ? product.digitalInstruction
          : body.digitalInstruction ?? null
        : null;

    if (nextType === ProductType.DIGITAL && !nextDelivery) {
      return NextResponse.json({ message: "Bad request" }, { status: 400 });
    }
    if (nextType === ProductType.DIGITAL && nextDelivery === DigitalDelivery.LINK && !nextDigitalUrl) {
      return NextResponse.json({ message: "Bad request" }, { status: 400 });
    }

    const updated = await prisma.product.update({
      where: { id: params.id },
      data: {
        title: body.title ?? product.title,
        description: body.description === undefined ? product.description : body.description ?? null,
        imageUrl: body.imageUrl === undefined ? product.imageUrl : body.imageUrl ?? null,
        price: body.price === undefined ? product.price : body.price ?? null,
        oldPrice: body.oldPrice === undefined ? product.oldPrice : body.oldPrice ?? null,
        currency: body.currency ?? product.currency,
        ctaText: body.ctaText ?? product.ctaText,
        ctaUrl: body.ctaUrl ?? product.ctaUrl,
        isActive: body.isActive ?? product.isActive,
        type: nextType,
        digitalDelivery: nextDelivery,
        digitalUrl: nextDigitalUrl,
        digitalInstruction: nextDigitalInstruction
      }
    });

    return NextResponse.json({ ok: true, product: updated });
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

  const product = await prisma.product.findUnique({ where: { id: params.id } });
  if (!product || product.landingId !== ctx.landingId) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  await prisma.product.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}


