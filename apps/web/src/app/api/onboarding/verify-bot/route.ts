import { NextResponse } from "next/server";
import { z } from "zod";
import { parseInitData, verifyInitData } from "@/lib/server/telegram-auth";

const bodySchema = z.object({
  token: z.string().regex(/^(\d+):[A-Za-z0-9_-]{35,64}$/),
  initData: z.string().min(1)
});

const rateLimit = new Map<string, number[]>();
const WINDOW_MS = 60_000;
const MAX_REQ = 5;

function checkRateLimit(userId: string): boolean {
  const now = Date.now();
  const arr = rateLimit.get(userId) ?? [];
  const filtered = arr.filter((t) => now - t < WINDOW_MS);
  filtered.push(now);
  rateLimit.set(userId, filtered);
  return filtered.length <= MAX_REQ;
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const parsed = bodySchema.parse(await request.json());

    const platformToken = process.env.TELEGRAM_BOT_TOKEN;
    if (!platformToken) {
      console.error("[verify-bot] TELEGRAM_BOT_TOKEN missing");
      return NextResponse.json({ message: "Platform bot token not configured" }, { status: 500 });
    }

    if (!verifyInitData(parsed.initData, platformToken)) {
      console.warn("[verify-bot] initData invalid", {
        platformTokenPrefix: platformToken.slice(0, 6),
        initDataLength: parsed.initData.length
      });
      // Note: user вводит СВОЙ токен бота, но подпись initData всегда проверяется
      // платформенным ботом, привязанным к мини-приложению. Если бот в env не совпадает
      // с тем, через который открыт WebApp, подпись не сойдётся.
      return NextResponse.json(
        {
          message:
            "initData invalid: проверьте, что TELEGRAM_BOT_TOKEN в окружении совпадает " +
            "с ботом мини-приложения, через который открыт WebApp."
        },
        { status: 401 }
      );
    }

    const tgUser = parseInitData(parsed.initData);
    const userId = tgUser ? String(tgUser.id) : "";

    if (!checkRateLimit(userId)) {
      return NextResponse.json({ message: "Too many requests" }, { status: 429 });
    }

    const resp = await fetch(`https://api.telegram.org/bot${parsed.token}/getMe`);
    if (!resp.ok) {
      return NextResponse.json({ message: "Невалидный токен" }, { status: 401 });
    }
    const data = await resp.json();
    if (!data.ok || !data.result) {
      return NextResponse.json({ message: "Невалидный токен" }, { status: 401 });
    }

    const { id, username, first_name: firstName } = data.result as {
      id: number;
      username: string;
      first_name?: string;
    };

    return NextResponse.json({
      ok: true,
      bot: { id, username, firstName }
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ message: "Bad request" }, { status: 400 });
    }
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}



