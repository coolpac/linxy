import { NextResponse } from "next/server";
import { z } from "zod";
import { SubscriptionPlan } from "@prisma/client";
import { prisma } from "@linxy/db/src/client";
import { parseInitData, verifyInitData } from "@/lib/server/telegram-auth";

const updateSchema = z
  .object({
    title: z.string().min(1).max(120).optional(),
    description: z.string().max(600).optional(),
    category: z.string().max(120).optional(),
    price: z.number().int().positive().nullable().optional(),
    duration: z.number().int().positive().nullable().optional(),
    imageUrl: z.string().url().nullable().optional(),
    ctaEnabled: z.boolean().optional(),
    ctaText: z.string().max(60).nullable().optional(),
    ctaType: z.enum(["link", "booking", "telegram"]).nullable().optional(),
    ctaUrl: z.string().url().nullable().optional(),
    isActive: z.boolean().optional()
  })
  .refine(
    (data) => {
      if (data.ctaEnabled === false) return true;
      if (data.ctaType === "link") {
        return Boolean(data.ctaUrl);
      }
      return true;
    },
    { message: "ctaUrl обязателен для типа link при включённой кнопке" }
  );

type RouteContext = { params: { id: string } };

function getInitDataFromRequest(request: Request): string | null {
  return request.headers.get("x-telegram-init-data");
}

async function resolveLandingContext(initData: string): Promise<{ landingId: string; plan: SubscriptionPlan } | null> {
  const platformToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!platformToken) return null;
  if (!verifyInitData(initData, platformToken)) return null;

  const tgUser = parseInitData(initData);
  if (!tgUser) return null;

  const user = await prisma.user.findUnique({
    where: { telegramId: BigInt(tgUser.id) },
    include: { subscription: true, ownedLandings: { orderBy: { createdAt: "desc" }, take: 1 } }
  });
  if (!user || user.ownedLandings.length === 0) return null;

  return {
    landingId: user.ownedLandings[0].id,
    plan: user.subscription?.plan ?? SubscriptionPlan.PRO
  };
}

export async function PUT(request: Request, { params }: RouteContext): Promise<NextResponse> {
  const initData = getInitDataFromRequest(request);
  if (!initData) return NextResponse.json({ message: "initData missing" }, { status: 401 });

  const ctx = await resolveLandingContext(initData);
  if (!ctx) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  try {
    const body = updateSchema.parse(await request.json());
    const service = await prisma.service.findUnique({ where: { id: params.id } });
    if (!service || service.landingId !== ctx.landingId) {
      return NextResponse.json({ message: "Not found" }, { status: 404 });
    }

    const updated = await prisma.service.update({
      where: { id: params.id },
      data: {
        title: body.title ?? service.title,
        description: body.description ?? service.description,
        category: body.category ?? service.category,
        price: body.price === undefined ? service.price : body.price,
        duration: body.duration === undefined ? service.duration : body.duration,
        imageUrl: body.imageUrl === undefined ? service.imageUrl : body.imageUrl,
        ctaEnabled: body.ctaEnabled ?? service.ctaEnabled,
        ctaText: body.ctaText === undefined ? service.ctaText : body.ctaText ?? null,
        ctaType: body.ctaType === undefined ? service.ctaType : body.ctaType ?? null,
        ctaUrl: body.ctaUrl === undefined ? service.ctaUrl : body.ctaUrl ?? null,
        isActive: body.isActive ?? service.isActive
      }
    });

    return NextResponse.json({ ok: true, service: updated });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ message: "Bad request" }, { status: 400 });
    }
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: RouteContext): Promise<NextResponse> {
  const initData = getInitDataFromRequest(request);
  if (!initData) return NextResponse.json({ message: "initData missing" }, { status: 401 });

  const ctx = await resolveLandingContext(initData);
  if (!ctx) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const service = await prisma.service.findUnique({ where: { id: params.id } });
  if (!service || service.landingId !== ctx.landingId) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  await prisma.service.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}

export async function GET(request: Request, { params }: RouteContext): Promise<NextResponse> {
  const initData = getInitDataFromRequest(request);
  if (!initData) return NextResponse.json({ message: "initData missing" }, { status: 401 });

  const ctx = await resolveLandingContext(initData);
  if (!ctx) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const service = await prisma.service.findUnique({ where: { id: params.id } });
  if (!service || service.landingId !== ctx.landingId) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true, service });
}



