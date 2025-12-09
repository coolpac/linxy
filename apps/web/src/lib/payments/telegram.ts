import type { PaymentDescriptor } from "./pricing";

type TelegramInvoiceResponse = { ok: boolean; result?: string; description?: string };

export async function createTelegramInvoiceLink(params: {
  descriptor: PaymentDescriptor;
  idempotencyKey: string;
}): Promise<string> {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const providerToken = process.env.TELEGRAM_PAYMENT_TOKEN;

  if (!botToken || !providerToken) {
    throw new Error("Telegram payment configuration missing");
  }

  const payload = JSON.stringify({ k: params.idempotencyKey });

  const response = await fetch(`https://api.telegram.org/bot${botToken}/createInvoiceLink`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      title: params.descriptor.title,
      description: params.descriptor.description,
      payload,
      provider_token: providerToken,
      currency: params.descriptor.currency,
      prices: [
        {
          label: params.descriptor.title,
          amount: params.descriptor.amount
        }
      ]
    })
  });

  const data = (await response.json()) as TelegramInvoiceResponse;
  if (!response.ok || !data.ok || !data.result) {
    throw new Error(data.description ?? "Failed to create Telegram invoice");
  }

  return data.result;
}


