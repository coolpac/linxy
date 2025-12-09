import type { PaymentDescriptor } from "./pricing";

type YooKassaPayment = {
  id: string;
  status: string;
  metadata?: Record<string, unknown>;
};

function buildAuthHeader(shopId: string, secretKey: string): string {
  return `Basic ${Buffer.from(`${shopId}:${secretKey}`).toString("base64")}`;
}

function formatAmount(amount: number): string {
  return (amount / 100).toFixed(2);
}

export async function createYooKassaPayment(params: {
  descriptor: PaymentDescriptor;
  idempotencyKey: string;
  returnUrl: string;
  shopId?: string;
  secretKey?: string;
}): Promise<{ confirmationUrl: string; paymentId: string }> {
  const shopId = params.shopId ?? process.env.YOOKASSA_SHOP_ID;
  const secretKey = params.secretKey ?? process.env.YOOKASSA_SECRET_KEY;

  if (!shopId || !secretKey) {
    throw new Error("YooKassa configuration missing");
  }

  const response = await fetch("https://api.yookassa.ru/v3/payments", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: buildAuthHeader(shopId, secretKey),
      "Idempotence-Key": params.idempotencyKey
    },
    body: JSON.stringify({
      amount: { value: formatAmount(params.descriptor.amount), currency: params.descriptor.currency },
      confirmation: { type: "redirect", return_url: params.returnUrl },
      capture: true,
      description: params.descriptor.description,
      metadata: { ...params.descriptor.payload, k: params.idempotencyKey }
    })
  });

  const data = (await response.json()) as {
    id?: string;
    confirmation?: { confirmation_url?: string };
    description?: string;
  };

  if (!response.ok || !data.id || !data.confirmation?.confirmation_url) {
    throw new Error(data.description ?? "Failed to create YooKassa payment");
  }

  return { confirmationUrl: data.confirmation.confirmation_url, paymentId: data.id };
}

export async function fetchYooKassaPayment(
  paymentId: string,
  opts?: { shopId?: string; secretKey?: string }
): Promise<YooKassaPayment | null> {
  const shopId = opts?.shopId ?? process.env.YOOKASSA_SHOP_ID;
  const secretKey = opts?.secretKey ?? process.env.YOOKASSA_SECRET_KEY;

  if (!shopId || !secretKey) {
    throw new Error("YooKassa configuration missing");
  }

  const response = await fetch(`https://api.yookassa.ru/v3/payments/${paymentId}`, {
    headers: { Authorization: buildAuthHeader(shopId, secretKey) }
  });

  if (!response.ok) {
    return null;
  }

  const data = (await response.json()) as YooKassaPayment;
  return data ?? null;
}


