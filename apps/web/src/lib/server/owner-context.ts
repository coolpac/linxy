import { SubscriptionPlan } from "@prisma/client";
import { prisma } from "@linxy/db/src/client";
import { parseInitData, verifyInitData } from "./telegram-auth";

export type OwnerContext =
  | { ok: true; userId: string; landingId: string; plan: SubscriptionPlan }
  | { ok: false; reason: "initData" | "not_found" | "config_missing" };

export async function resolveOwnerContext(initData: string | null): Promise<OwnerContext> {
  if (!initData) {
    return { ok: false, reason: "initData" };
  }
  const platformToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!platformToken) {
    return { ok: false, reason: "config_missing" };
  }
  if (!verifyInitData(initData, platformToken)) {
    return { ok: false, reason: "initData" };
  }

  const tgUser = parseInitData(initData);
  if (!tgUser) {
    return { ok: false, reason: "initData" };
  }

  const user = await prisma.user.findUnique({
    where: { telegramId: BigInt(tgUser.id) },
    include: { subscription: true }
  });

  if (!user) {
    return { ok: false, reason: "not_found" };
  }

  // Try active landing first
  let landingId: string | null = null;

  if (user.activeLandingId) {
    const activeLanding = await prisma.landing.findFirst({
      where: { id: user.activeLandingId, ownerId: user.id },
      select: { id: true }
    });
    if (activeLanding) {
      landingId = activeLanding.id;
    }
  }

  // Fallback to most recent landing
  if (!landingId) {
    const latestLanding = await prisma.landing.findFirst({
      where: { ownerId: user.id },
      orderBy: { createdAt: "desc" },
      select: { id: true }
    });
    if (!latestLanding) {
      return { ok: false, reason: "not_found" };
    }
    landingId = latestLanding.id;
    if (user.activeLandingId !== landingId) {
      await prisma.user.update({ where: { id: user.id }, data: { activeLandingId: landingId } });
    }
  }

  return {
    ok: true,
    userId: user.id,
    landingId,
    plan: user.subscription?.plan ?? SubscriptionPlan.PRO
  };
}



