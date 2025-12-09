import { NextResponse } from "next/server";
import { SubscriptionPlan } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@linxy/db/src/client";
import { parseInitData, verifyInitData } from "@/lib/server/telegram-auth";

const serviceSchema = z.object({
  title: z.string().min(1).max(120),
  description: z.string().max(600).optional(),
  category: z.string().max(120).optional(),
  price: z.number().int().positive().optional(),
  duration: z.number().int().positive().optional(),
  imageUrl: z.string().url().optional(),
  ctaEnabled: z.boolean().default(false),
  ctaText: z.string().max(60).optional(),
  ctaType: z.enum(["link", "booking", "telegram"]).optional(),
  ctaUrl: z.string().url().optional(),
  isActive: z.boolean().default(true)
});

type LandingContext = {
  landingId: string;
  plan: SubscriptionPlan;
};

function getInitDataFromRequest(request: Request): string | null {
  return request.headers.get("x-telegram-init-data");
}

async function resolveLandingContext(initData: string): Promise<LandingContext | null> {
  const platformToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!platformToken) {
    return null;
  }

  if (!verifyInitData(initData, platformToken)) {
    return null;
  }

  const tgUser = parseInitData(initData);
  if (!tgUser) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { telegramId: BigInt(tgUser.id) },
    include: { subscription: true, ownedLandings: { orderBy: { createdAt: "desc" }, take: 1 } }
  });

  if (!user || user.ownedLandings.length === 0) {
    return null;
  }

  return {
    landingId: user.ownedLandings[0].id,
    plan: user.subscription?.plan ?? SubscriptionPlan.PRO
  };
}

export async function GET(request: Request): Promise<NextResponse> {
  const initData = getInitDataFromRequest(request);
  if (!initData) {
    return NextResponse.json({ message: "initData missing" }, { status: 401 });
  }

  const ctx = await resolveLandingContext(initData);
  if (!ctx) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const services = await prisma.service.findMany({
    where: { landingId: ctx.landingId },
    orderBy: { order: "asc" }
  });

  return NextResponse.json({ ok: true, services });
}

export async function POST(request: Request): Promise<NextResponse> {
  const initData = getInitDataFromRequest(request);
  if (!initData) {
    return NextResponse.json({ message: "initData missing" }, { status: 401 });
  }

  const ctx = await resolveLandingContext(initData);
  if (!ctx) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = serviceSchema.parse(await request.json());

    const existingCount = await prisma.service.count({ where: { landingId: ctx.landingId } });
    if (ctx.plan === SubscriptionPlan.PRO && existingCount >= 5) {
      return NextResponse.json({ message: "Лимит услуг для PRO достигнут" }, { status: 403 });
    }

    if (body.ctaEnabled && body.ctaType === "link" && !body.ctaUrl) {
      return NextResponse.json({ message: "ctaUrl обязателен для типа link" }, { status: 400 });
    }

    const created = await prisma.service.create({
      data: {
        landingId: ctx.landingId,
        title: body.title,
        description: body.description,
        category: body.category,
        price: body.price ?? null,
        duration: body.duration ?? null,
        imageUrl: body.imageUrl,
        ctaEnabled: body.ctaEnabled,
        ctaText: body.ctaText,
        ctaType: body.ctaType,
        ctaUrl: body.ctaUrl,
        isActive: body.isActive,
        order: existingCount
      }
    });

    return NextResponse.json({ ok: true, service: created }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ message: "Bad request" }, { status: 400 });
    }
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}



