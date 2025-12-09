import { createHmac, timingSafeEqual } from "crypto";
import { z } from "zod";

const telegramUserSchema = z.object({
  id: z.union([z.number(), z.string().transform((v) => Number(v))]),
  first_name: z.string(),
  last_name: z.string().optional(),
  username: z.string().optional(),
  language_code: z.string().optional(),
  is_premium: z.boolean().optional(),
  allows_write_to_pm: z.boolean().optional(),
  photo_url: z.string().optional()
});

export type TelegramUser = z.infer<typeof telegramUserSchema>;

function safeCompare(a: string, b: string): boolean {
  const aBuffer = Buffer.from(a);
  const bBuffer = Buffer.from(b);
  if (aBuffer.length !== bBuffer.length) {
    return false;
  }
  return timingSafeEqual(aBuffer, bBuffer);
}

/**
 * Verify initData signature from Telegram WebApp.
 * Spec: https://core.telegram.org/bots/webapps#validating-data-received-via-the-web-app
 */
export function verifyInitData(initData: string, botToken: string): boolean {
  if (!initData || !botToken) {
    return false;
  }

  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) {
    return false;
  }

  const dataCheckString = Array.from(params.entries())
    .filter(([key]) => key !== "hash")
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");

  const secret = createHmac("sha256", "WebAppData").update(botToken).digest();
  const signature = createHmac("sha256", secret).update(dataCheckString).digest("hex");

  return safeCompare(signature, hash);
}

/**
 * Parse Telegram user from initData with validation.
 */
export function parseInitData(initData: string): TelegramUser | null {
  const params = new URLSearchParams(initData);
  const userJson = params.get("user");
  if (!userJson) {
    return null;
  }

  try {
    const parsed = JSON.parse(userJson);
    return telegramUserSchema.parse(parsed);
  } catch {
    return null;
  }
}

/**
 * Extract auth_date and ensure it is not older than 24 hours.
 */
export function extractAuthDate(initData: string): Date | null {
  const params = new URLSearchParams(initData);
  const authDateRaw = params.get("auth_date");
  if (!authDateRaw) {
    return null;
  }

  const timestampMs = Number(authDateRaw) * 1000;
  if (Number.isNaN(timestampMs)) {
    return null;
  }

  const authDate = new Date(timestampMs);
  const now = Date.now();
  const twentyFourHoursMs = 24 * 60 * 60 * 1000;
  if (now - timestampMs > twentyFourHoursMs) {
    return null;
  }

  return authDate;
}



