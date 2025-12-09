import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { PaymentStatus, PaymentType, SubscriptionPlan } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@linxy/db/src/client";
import { resolveOwnerContext } from "@/lib/server/owner-context";
import { resolvePaymentDescriptor } from "@/lib/payments/pricing";
import { createTelegramInvoiceLink } from "@/lib/payments/telegram";
import { createYooKassaPayment } from "@/lib/payments/yookassa";

const bodySchema = z.object({
  provider: z.enum(["telegram", "yookassa"]),
  type: z.nativeEnum(PaymentType),
  plan: z.nativeEnum(SubscriptionPlan).optional(),
  templateId: z.string().optional(),
  landingId: z.string().optional(),
  returnUrl: z.string().url().optional()
});

function getIdempotency(): string {
  return randomUUID();
}

export async function POST(request: Request): Promise<NextResponse> {
  const initData = request.headers.get("x-telegram-init-data");
  const ctx = await resolveOwnerContext(initData);

  if (!ctx.ok) {
    const status = ctx.reason === "config_missing" ? 500 : 401;
    return NextResponse.json({ message: "Unauthorized" }, { status });
  }

  try {
    const body = bodySchema.parse(await request.json());
    const landingId = body.landingId ?? ctx.landingId;
    const idempotencyKey = getIdempotency();

    const descriptor = resolvePaymentDescriptor({
      type: body.type,
      plan: body.plan,
      templateId: body.templateId,
      landingId,
      userId: ctx.userId
    });

    const payment = await prisma.payment.create({
      data: {
        userId: ctx.userId,
        type: body.type,
        amount: descriptor.amount,
        currency: descriptor.currency,
        status: PaymentStatus.PENDING,
        provider: body.provider,
        idempotencyKey,
        metadata: {
          ...descriptor.payload,
          plan: body.plan,
          landingId,
          templateId: body.templateId
        }
      }
    });

    if (body.provider === "telegram") {
      const url = await createTelegramInvoiceLink({ descriptor, idempotencyKey });
      return NextResponse.json({
        ok: true,
        provider: body.provider,
        url,
        paymentId: payment.id,
        idempotencyKey
      });
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? process.env.APP_URL;
    const returnUrl = body.returnUrl ?? (appUrl ? `${appUrl.replace(/\/$/, "")}/admin/dashboard` : undefined);
    if (!returnUrl) {
      throw new Error("App URL missing");
    }

    const yk = await createYooKassaPayment({
      descriptor,
      idempotencyKey,
      returnUrl
    });

    await prisma.payment.update({
      where: { id: payment.id },
      data: { externalId: yk.paymentId }
    });

    return NextResponse.json({
      ok: true,
      provider: body.provider,
      url: yk.confirmationUrl,
      paymentId: payment.id,
      idempotencyKey
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ message: "Bad request" }, { status: 400 });
    }
    console.error("[payments-create]", error);
    return NextResponse.json({ message: "Failed to create payment" }, { status: 500 });
  }
}


