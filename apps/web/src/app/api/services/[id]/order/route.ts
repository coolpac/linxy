import { NextResponse } from "next/server";
import { z } from "zod";
import { SubscriptionPlan } from "@prisma/client";
import { prisma } from "@linxy/db/src/client";
import { parseInitData, verifyInitData } from "@/lib/server/telegram-auth";

const bodySchema = z.object({
  order: z.number().int().min(0)
});

type RouteContext = { params: { id: string } };

function getInitDataFromRequest(request: Request): string | null {
  return request.headers.get("x-telegram-init-data");
}

async function resolveLandingId(initData: string): Promise<{ landingId: string; plan: SubscriptionPlan } | null> {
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

export async function PATCH(request: Request, { params }: RouteContext): Promise<NextResponse> {
  const initData = getInitDataFromRequest(request);
  if (!initData) return NextResponse.json({ message: "initData missing" }, { status: 401 });

  const ctx = await resolveLandingId(initData);
  if (!ctx) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  try {
    const { order } = bodySchema.parse(await request.json());
    const services = await prisma.service.findMany({
      where: { landingId: ctx.landingId },
      orderBy: { order: "asc" }
    });

    const currentIndex = services.findIndex((s) => s.id === params.id);
    if (currentIndex === -1) {
      return NextResponse.json({ message: "Not found" }, { status: 404 });
    }

    const targetIndex = Math.min(order, services.length - 1);
    const reordered = [...services];
    const [item] = reordered.splice(currentIndex, 1);
    reordered.splice(targetIndex, 0, item);

    await prisma.$transaction(
      reordered.map((service, idx) =>
        prisma.service.update({
          where: { id: service.id },
          data: { order: idx }
        })
      )
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ message: "Bad request" }, { status: 400 });
    }
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}



