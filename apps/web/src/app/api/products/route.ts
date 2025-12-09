import { NextResponse } from "next/server";
import { z } from "zod";
import { DigitalDelivery, ProductType } from "@prisma/client";
import { prisma } from "@linxy/db/src/client";
import { resolveOwnerContext } from "@/lib/server/owner-context";

const createSchema = z
  .object({
    title: z.string().min(1).max(160),
    description: z.string().max(800).optional(),
    imageUrl: z.string().url().optional(),
    price: z.number().int().positive().optional(),
    oldPrice: z.number().int().positive().optional(),
    currency: z.string().default("RUB"),
    ctaText: z.string().min(1).max(60).default("Купить"),
    ctaUrl: z.string().url(),
    isActive: z.boolean().default(true),
    type: z.nativeEnum(ProductType).default(ProductType.PHYSICAL),
    digitalDelivery: z.nativeEnum(DigitalDelivery).optional(),
    digitalUrl: z.string().url().optional(),
    digitalInstruction: z.string().max(2000).optional()
  })
  .superRefine((value, ctx) => {
    if (value.type === ProductType.DIGITAL) {
      if (!value.digitalDelivery) {
        ctx.addIssue({ code: "custom", message: "Выберите способ доставки цифрового товара", path: ["digitalDelivery"] });
      }
      if (value.digitalDelivery === DigitalDelivery.LINK && !value.digitalUrl) {
        ctx.addIssue({ code: "custom", message: "Укажите ссылку для выдачи цифрового товара", path: ["digitalUrl"] });
      }
    }
    if (value.price && value.oldPrice && value.oldPrice <= value.price) {
      ctx.addIssue({ code: "custom", message: "Старая цена должна быть больше текущей", path: ["oldPrice"] });
    }
  });

export async function GET(request: Request): Promise<NextResponse> {
  const initData = request.headers.get("x-telegram-init-data");
  const ctx = await resolveOwnerContext(initData);
  if (!ctx.ok) {
    const status = ctx.reason === "config_missing" ? 500 : 401;
    return NextResponse.json({ message: "Unauthorized" }, { status });
  }

  const products = await prisma.product.findMany({
    where: { landingId: ctx.landingId },
    orderBy: { order: "asc" }
  });

  return NextResponse.json({ ok: true, products });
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
    const count = await prisma.product.count({ where: { landingId: ctx.landingId } });
    const isDigital = body.type === ProductType.DIGITAL;

    const created = await prisma.product.create({
      data: {
        landingId: ctx.landingId,
        title: body.title,
        description: body.description,
        imageUrl: body.imageUrl,
        price: body.price ?? null,
        oldPrice: body.oldPrice ?? null,
        currency: body.currency,
        ctaText: body.ctaText,
        ctaUrl: body.ctaUrl,
        type: body.type,
        digitalDelivery: isDigital ? body.digitalDelivery ?? DigitalDelivery.MANUAL : null,
        digitalUrl: isDigital ? body.digitalUrl ?? null : null,
        digitalInstruction: isDigital ? body.digitalInstruction ?? null : null,
        isActive: body.isActive,
        order: count
      }
    });

    return NextResponse.json({ ok: true, product: created }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ message: "Bad request" }, { status: 400 });
    }
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}


