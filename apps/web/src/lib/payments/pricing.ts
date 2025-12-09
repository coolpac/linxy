import { PaymentType, SubscriptionPlan } from "@prisma/client";

export type PaymentDescriptor = {
  amount: number;
  currency: "RUB";
  title: string;
  description: string;
  payload: Record<string, unknown>;
};

type PaymentParams = {
  type: PaymentType;
  plan?: SubscriptionPlan;
  templateId?: string;
  landingId?: string;
  userId: string;
};

/**
 * Centralised price table (values in kopecks).
 */
const PRICE_RUB: Record<PaymentType, number> = {
  SUBSCRIPTION: 0, // resolved by plan below
  ADDON_BADGE: 300_000, // 3000₽
  ADDON_BRAND_REMOVAL: 250_000, // 2500₽
  ADDON_ANALYTICS: 200_000, // 2000₽
  TEMPLATE_PURCHASE: 100_000 // 1000₽
};

export function resolvePaymentDescriptor(params: PaymentParams): PaymentDescriptor {
  switch (params.type) {
    case PaymentType.SUBSCRIPTION: {
      if (!params.plan) {
        throw new Error("plan is required for subscription payments");
      }
      const amount = params.plan === SubscriptionPlan.PREMIUM ? 500_000 : 200_000;
      return {
        amount,
        currency: "RUB",
        title: params.plan === SubscriptionPlan.PREMIUM ? "Premium" : "Pro",
        description: `Подписка Linxy ${params.plan === SubscriptionPlan.PREMIUM ? "Premium" : "Pro"} на 30 дней`,
        payload: {
          type: params.type,
          plan: params.plan,
          landingId: params.landingId,
          userId: params.userId
        }
      };
    }
    case PaymentType.ADDON_BADGE:
      return {
        amount: PRICE_RUB.ADDON_BADGE,
        currency: "RUB",
        title: "Верификация",
        description: "Синяя галочка доверия для лендинга",
        payload: {
          type: params.type,
          landingId: params.landingId,
          userId: params.userId
        }
      };
    case PaymentType.ADDON_BRAND_REMOVAL:
      return {
        amount: PRICE_RUB.ADDON_BRAND_REMOVAL,
        currency: "RUB",
        title: "Брендинг",
        description: "Убираем \"Powered by Linxy\" с вашего лендинга",
        payload: {
          type: params.type,
          landingId: params.landingId,
          userId: params.userId
        }
      };
    case PaymentType.ADDON_ANALYTICS:
      return {
        amount: PRICE_RUB.ADDON_ANALYTICS,
        currency: "RUB",
        title: "Аналитика",
        description: "Расширенная аналитика и период хранения",
        payload: {
          type: params.type,
          landingId: params.landingId,
          userId: params.userId
        }
      };
    case PaymentType.TEMPLATE_PURCHASE: {
      if (!params.templateId) {
        throw new Error("templateId is required for template purchase");
      }
      return {
        amount: PRICE_RUB.TEMPLATE_PURCHASE,
        currency: "RUB",
        title: "Шаблон",
        description: "Покупка дополнительного шаблона",
        payload: {
          type: params.type,
          templateId: params.templateId,
          userId: params.userId
        }
      };
    }
    default:
      throw new Error("Unsupported payment type");
  }
}


