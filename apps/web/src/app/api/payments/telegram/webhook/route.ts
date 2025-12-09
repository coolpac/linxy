import { NextResponse } from "next/server";
import { finalizePaymentByIdempotency } from "@/lib/payments/finalize";

type SuccessfulPayment = {
  invoice_payload?: string;
  provider_payment_charge_id?: string;
  telegram_payment_charge_id?: string;
};

type TelegramUpdate = {
  message?: { successful_payment?: SuccessfulPayment };
};

function verifySecret(request: Request): boolean {
  const expected = process.env.TELEGRAM_WEBHOOK_SECRET ?? process.env.WEBHOOK_SECRET;
  if (!expected) return true;
  const header = request.headers.get("x-telegram-bot-api-secret-token");
  return header === expected;
}

export async function POST(request: Request): Promise<NextResponse> {
  if (!verifySecret(request)) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const update = (await request.json().catch(() => ({}))) as TelegramUpdate;
  const payment = update.message?.successful_payment;

  if (!payment?.invoice_payload) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  let idempotencyKey: string | null = null;
  try {
    const parsed = JSON.parse(payment.invoice_payload) as { k?: string };
    if (parsed && typeof parsed.k === "string") {
      idempotencyKey = parsed.k;
    }
  } catch {
    idempotencyKey = null;
  }

  if (!idempotencyKey) {
    return NextResponse.json({ ok: false, error: "payload_missing" }, { status: 400 });
  }

  const externalId = payment.provider_payment_charge_id ?? payment.telegram_payment_charge_id;
  await finalizePaymentByIdempotency({
    idempotencyKey,
    provider: "telegram",
    externalId
  });

  return NextResponse.json({ ok: true });
}


