import { PaymentStatus, PaymentType, Prisma, SubscriptionPlan } from "@prisma/client";
import { prisma } from "@linxy/db/src/client";

type PaymentMetadata = {
  plan?: string;
  landingId?: string;
  templateId?: string;
};

type FinalizeResult = "completed" | "skipped" | "missing" | "failed";

export async function finalizePaymentByIdempotency(params: {
  idempotencyKey: string;
  provider: string;
  externalId?: string;
}): Promise<FinalizeResult> {
  const payment = await prisma.payment.findUnique({ where: { idempotencyKey: params.idempotencyKey } });
  if (!payment) return "missing";
  if (payment.status === PaymentStatus.COMPLETED) return "skipped";

  const meta = (payment.metadata ?? {}) as PaymentMetadata;

  try {
    await prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: PaymentStatus.COMPLETED,
          completedAt: new Date(),
          externalId: params.externalId ?? payment.externalId,
          provider: params.provider
        }
      });

      await applyEffect(tx, payment.type, payment.userId, meta, params.provider);
    });
    return "completed";
  } catch (error) {
    console.error("[payment-finalize]", error);
    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: PaymentStatus.FAILED }
    });
    return "failed";
  }
}

async function applyEffect(
  tx: Prisma.TransactionClient,
  type: PaymentType,
  userId: string,
  meta: PaymentMetadata,
  provider: string
): Promise<void> {
  const landingId = await resolveLandingId(tx, userId, meta.landingId);

  switch (type) {
    case PaymentType.SUBSCRIPTION: {
      const plan = meta.plan === SubscriptionPlan.PREMIUM ? SubscriptionPlan.PREMIUM : SubscriptionPlan.PRO;
      const now = new Date();
      const periodEnd = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

      await tx.subscription.upsert({
        where: { userId },
        update: {
          plan,
          status: "ACTIVE",
          currentPeriodStart: now,
          currentPeriodEnd: periodEnd,
          provider
        },
        create: {
          userId,
          plan,
          status: "ACTIVE",
          currentPeriodStart: now,
          currentPeriodEnd: periodEnd,
          provider
        }
      });

      if (plan === SubscriptionPlan.PREMIUM && landingId) {
        await tx.landing.update({
          where: { id: landingId },
          data: { hasBrandRemoved: true, hasScheduleFeature: true }
        });
      }
      break;
    }
    case PaymentType.ADDON_BADGE:
      if (landingId) {
        await tx.landing.update({
          where: { id: landingId },
          data: { hasVerificationBadge: true }
        });
      }
      break;
    case PaymentType.ADDON_BRAND_REMOVAL:
      if (landingId) {
        await tx.landing.update({
          where: { id: landingId },
          data: { hasBrandRemoved: true }
        });
      }
      break;
    case PaymentType.ADDON_ANALYTICS:
      // No explicit field yet — payment recorded for future feature flag.
      break;
    case PaymentType.TEMPLATE_PURCHASE:
      if (meta.templateId) {
        await tx.templatePurchase.upsert({
          where: {
            userId_templateId: { userId, templateId: meta.templateId }
          },
          update: {},
          create: { userId, templateId: meta.templateId }
        });
      }
      break;
    default:
      break;
  }
}

async function resolveLandingId(
  tx: Prisma.TransactionClient,
  userId: string,
  preferred?: string
): Promise<string | null> {
  if (preferred) return preferred;
  const landing = await tx.landing.findFirst({
    where: { ownerId: userId },
    select: { id: true }
  });
  return landing?.id ?? null;
}


