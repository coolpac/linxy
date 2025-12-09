import { NextResponse } from "next/server";
import { PaymentStatus } from "@prisma/client";
import { prisma } from "@linxy/db/src/client";
import { finalizePaymentByIdempotency } from "@/lib/payments/finalize";
import { fetchYooKassaPayment } from "@/lib/payments/yookassa";

type YkObject = { id?: string; status?: string; metadata?: Record<string, unknown> };
type YkWebhook = { event?: string; object?: YkObject };

function extractKey(object?: YkObject): string | null {
  const meta = object?.metadata;
  if (meta && typeof meta.k === "string") return meta.k;
  return null;
}

export async function POST(request: Request): Promise<NextResponse> {
  const body = (await request.json().catch(() => ({}))) as YkWebhook;
  const event = body.event;
  const payment = body.object;

  if (!event || !payment?.id) {
    return NextResponse.json({ ok: false, error: "bad_payload" }, { status: 400 });
  }

  if (event === "payment.succeeded") {
    let idempotencyKey = extractKey(payment);
    if (!idempotencyKey) {
      const fetched = await fetchYooKassaPayment(payment.id);
      idempotencyKey = extractKey(fetched ?? undefined);
    }

    if (!idempotencyKey) {
      return NextResponse.json({ ok: false, error: "no_idempotency" }, { status: 400 });
    }

    await finalizePaymentByIdempotency({
      idempotencyKey,
      provider: "yookassa",
      externalId: payment.id
    });

    return NextResponse.json({ ok: true });
  }

  if (event === "payment.canceled") {
    const idempotencyKey = extractKey(payment);
    if (idempotencyKey) {
      await prisma.payment.updateMany({
        where: { idempotencyKey },
        data: { status: PaymentStatus.FAILED }
      });
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ ok: true, skipped: true });
}


