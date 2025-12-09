import { NextResponse } from "next/server";
import { Bot } from "grammy";
import type { Update } from "grammy/types";

import { prisma } from "@linxy/db/src/client";
import { decryptBotToken, timingSafeEqualString } from "@linxy/db/src/encryption";

type RouteParams = { botId: string };

const DEFAULT_GREETING =
  "Привет! 👋\n\nНажмите кнопку ниже, чтобы открыть страницу и узнать подробности.";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? process.env.APP_URL;

export async function POST(request: Request, { params }: { params: RouteParams }): Promise<NextResponse> {
  if (!APP_URL) {
    return NextResponse.json({ ok: false, error: "app_url_missing" }, { status: 500 });
  }

  const botIdParam = params.botId;
  let botId: bigint;
  try {
    botId = BigInt(botIdParam);
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_bot_id" }, { status: 400 });
  }

  const botInstance = await prisma.botInstance.findUnique({
    where: { botId },
    include: {
      landing: {
        select: {
          id: true,
          slug: true,
          hasScheduleFeature: true,
          status: true
        }
      }
    }
  });

  if (!botInstance || !botInstance.landing) {
    return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });
  }

  const secret = request.headers.get("x-telegram-bot-api-secret-token") ?? "";
  if (!secret || !timingSafeEqualString(secret, botInstance.webhookSecret)) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  let update: Update;
  try {
    update = (await request.json()) as Update;
  } catch {
    return NextResponse.json({ ok: false, error: "bad_json" }, { status: 400 });
  }

  const token = decryptBotToken(botInstance.encryptedToken);
  const landingUrl = `${APP_URL}/landing/${botInstance.landing.slug}`;

  const bot = new Bot(token);

  // Middleware: track audience
  bot.use(async (ctx, next) => {
    const from = ctx.from;
    if (from) {
      try {
        await prisma.audienceMember.upsert({
          where: {
            botInstanceId_telegramId: {
              botInstanceId: botInstance.id,
              telegramId: BigInt(from.id)
            }
          },
          create: {
            botInstanceId: botInstance.id,
            telegramId: BigInt(from.id),
            username: from.username ?? null,
            firstName: from.first_name ?? null,
            isChannelMember: false
          },
          update: {
            lastSeenAt: new Date(),
            messageCount: { increment: 1 },
            username: from.username ?? null,
            firstName: from.first_name ?? null
          }
        });
      } catch (err) {
        console.error("[bot-webhook] audience upsert failed", err);
      }
    }
    await next();
  });

  // Command: /start with optional payload
  bot.command("start", async (ctx) => {
    const arg = ctx.match ? String(ctx.match).trim() : "";

    // Simple referral click tracking (increment clicks)
    if (arg.startsWith("ref_")) {
      const code = arg.slice(4);
      if (code.length > 0) {
        try {
          await prisma.referralLink.updateMany({
            where: { code },
            data: { clicks: { increment: 1 } }
          });
        } catch (err) {
          console.error("[bot-webhook] referral tracking failed", err);
        }
      }
    }

    // Channel membership check if required
    if (botInstance.requiredChannelId) {
      const userId = ctx.from?.id;
      if (userId) {
        try {
          const member = await ctx.api.getChatMember(Number(botInstance.requiredChannelId), userId);
          const isMember = member.status !== "left" && member.status !== "kicked";
          await prisma.audienceMember.updateMany({
            where: {
              botInstanceId: botInstance.id,
              telegramId: BigInt(userId)
            },
            data: { isChannelMember: isMember }
          });
          if (!isMember) {
            const subscribeUrl = botInstance.requiredChannelUsername
              ? `https://t.me/${botInstance.requiredChannelUsername}`
              : undefined;
            await ctx.reply("Для доступа к материалам подпишитесь на канал и вернитесь в бот.", {
              reply_markup: subscribeUrl
                ? {
                    inline_keyboard: [
                      [{ text: "📢 Подписаться", url: subscribeUrl }],
                      [{ text: "✅ Проверить подписку", callback_data: "check_subscription" }]
                    ]
                  }
                : undefined
            });
            return;
          }
        } catch (err) {
          console.error("[bot-webhook] getChatMember failed", err);
        }
      }
    }

    const greeting = botInstance.greetingMessage?.trim() || DEFAULT_GREETING;

    await ctx.reply(greeting, {
      reply_markup: {
        inline_keyboard: [
          [
            {
              text: "🔗 Открыть",
              web_app: { url: landingUrl }
            }
          ]
        ]
      }
    });
  });

  // Command: /book (if schedule feature)
  bot.command("book", async (ctx) => {
    if (!botInstance.landing?.hasScheduleFeature) {
      await ctx.reply("Функция записи доступна в Premium. Обновите тариф, чтобы принимать записи.", {
        reply_markup: {
          inline_keyboard: [[{ text: "Открыть лендинг", web_app: { url: landingUrl } }]]
        }
      });
      return;
    }

    await ctx.reply("Вы можете выбрать удобное время на странице. Нажмите «Открыть».", {
      reply_markup: {
        inline_keyboard: [[{ text: "Открыть", web_app: { url: landingUrl } }]]
      }
    });
  });

  // Callback: check_subscription
  bot.callbackQuery("check_subscription", async (ctx) => {
    const userId = ctx.from?.id;
    if (!userId || !botInstance.requiredChannelId) {
      await ctx.answerCallbackQuery({ text: "Не удалось проверить подписку", show_alert: true });
      return;
    }
    try {
      const member = await ctx.api.getChatMember(Number(botInstance.requiredChannelId), userId);
      const isMember = member.status !== "left" && member.status !== "kicked";
      await prisma.audienceMember.updateMany({
        where: {
          botInstanceId: botInstance.id,
          telegramId: BigInt(userId)
        },
        data: { isChannelMember: isMember }
      });
      if (isMember) {
        await ctx.editMessageText("Спасибо! Подписка подтверждена. Откройте страницу:", {
          reply_markup: {
            inline_keyboard: [[{ text: "Открыть", web_app: { url: landingUrl } }]]
          }
        });
      } else {
        await ctx.answerCallbackQuery({ text: "Вы ещё не подписаны на канал", show_alert: true });
      }
    } catch (err) {
      console.error("[bot-webhook] check_subscription failed", err);
      await ctx.answerCallbackQuery({ text: "Ошибка проверки", show_alert: true });
    }
  });

  try {
    await bot.handleUpdate(update);
  } catch (err) {
    console.error("[bot-webhook] handleUpdate error", err);
    return NextResponse.json({ ok: false, error: "handle_error" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}


