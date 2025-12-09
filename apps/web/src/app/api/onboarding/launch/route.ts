import { NextResponse } from "next/server";
import { z } from "zod";
// @ts-ignore workspace alias
import { Prisma, prisma } from "@linxy/db/src/client";
// @ts-ignore workspace alias
import { encryptBotToken, generateWebhookSecret } from "@linxy/db/src/encryption";
import { extractAuthDate, parseInitData, verifyInitData } from "@/lib/server/telegram-auth";

const bodySchema = z.object({
  initData: z.string().min(1),
  botToken: z.string().regex(/^(\d+):[A-Za-z0-9_-]{35,64}$/),
  landingInfo: z.object({
    name: z.string().min(1).max(50),
    description: z.string().max(200).optional(),
    category: z.string().optional()
  }),
  templateId: z.string().min(1),
  plan: z.enum(["PRO", "PREMIUM"])
});

const PLAN_LIMIT: Record<"PRO" | "PREMIUM", number> = {
  PRO: 1,
  PREMIUM: 5
};

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9а-яё\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40) || "landing";
}

export async function POST(request: Request): Promise<NextResponse> {
  let botTokenForCleanup: string | undefined;
  let webhookConfigured = false;

  try {
    const parsed = bodySchema.parse(await request.json());
    botTokenForCleanup = parsed.botToken;

    const platformToken = process.env.TELEGRAM_BOT_TOKEN;
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? process.env.APP_URL;
    if (!platformToken || !appUrl) {
      return NextResponse.json({ message: "Platform configuration missing" }, { status: 500 });
    }

    if (!verifyInitData(parsed.initData, platformToken)) {
      console.warn("[onboarding/launch] initData invalid", {
        platformTokenPrefix: platformToken.slice(0, 6),
        initDataLength: parsed.initData.length
      });
      return NextResponse.json({ message: "initData invalid" }, { status: 401 });
    }

    const authDate = extractAuthDate(parsed.initData);
    if (!authDate) {
      return NextResponse.json({ message: "Session expired, please reload" }, { status: 401 });
    }

    const tgUser = parseInitData(parsed.initData);
    if (!tgUser) {
      return NextResponse.json({ message: "User info missing" }, { status: 401 });
    }

    // Enforce per-plan limits before provisioning
    const existingUser = await prisma.user.findUnique({
      where: { telegramId: BigInt(tgUser.id) },
      include: { ownedLandings: true, subscription: true }
    });
    const currentPlan = parsed.plan;
    const limit = PLAN_LIMIT[currentPlan];
    const existingLandingsCount = existingUser?.ownedLandings.length ?? 0;

    if (existingLandingsCount >= limit) {
      return NextResponse.json(
        {
          message: currentPlan === "PRO" ? "Лимит: на PRO доступен только 1 бот" : "Лимит: на Premium доступно до 5 ботов"
        },
        { status: 409 }
      );
    }

    const tgResp = await fetch(`https://api.telegram.org/bot${parsed.botToken}/getMe`);
    if (!tgResp.ok) {
      return NextResponse.json({ message: "Невалидный токен" }, { status: 401 });
    }
    const tgData = await tgResp.json();
    if (!tgData.ok || !tgData.result) {
      return NextResponse.json({ message: "Невалидный токен" }, { status: 401 });
    }

    const { id: botId, username: botUsername } = tgData.result as { id: number; username: string };

    const existingBot = await prisma.botInstance.findUnique({
      where: { botId: BigInt(botId) },
      include: { landing: true }
    });
    if (existingBot?.landing) {
      return NextResponse.json({ message: "Этот бот уже используется другим пользователем" }, { status: 409 });
    }

    const encryptedToken = encryptBotToken(parsed.botToken);
    const webhookSecret = generateWebhookSecret();

    const baseSlug = slugify(parsed.landingInfo.name);
    let slugCandidate = `${baseSlug}-${botUsername ?? botId}`.toLowerCase();
    let uniqueSlugFound = false;
    for (let i = 0; i < 5 && !uniqueSlugFound; i += 1) {
      const conflict = await prisma.landing.findUnique({ where: { slug: slugCandidate } });
      if (!conflict) {
        uniqueSlugFound = true;
      } else {
        slugCandidate = `${baseSlug}-${Math.random().toString(36).slice(2, 8)}`;
      }
    }

    const webhookUrl = `${appUrl}/api/bot/${botId}/webhook`;
    const webhookResponse = await fetch(`https://api.telegram.org/bot${parsed.botToken}/setWebhook`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: webhookUrl, secret_token: webhookSecret })
    });

    if (!webhookResponse.ok) {
      const errText = await webhookResponse.text().catch(() => "");
      console.error("[onboarding/launch] setWebhook failed", webhookResponse.status, errText);
      return NextResponse.json(
        { message: "Не удалось установить webhook", detail: errText || undefined },
        { status: 502 }
      );
    }
    webhookConfigured = true;

    const menuResponse = await fetch(`https://api.telegram.org/bot${parsed.botToken}/setChatMenuButton`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        menu_button: {
          type: "web_app",
          text: "Открыть",
          web_app: { url: `${appUrl}/landing/${slugCandidate}` }
        }
      })
    });

    if (!menuResponse.ok) {
      // best-effort cleanup webhook
      await fetch(`https://api.telegram.org/bot${parsed.botToken}/deleteWebhook`, { method: "POST" });
      const errText = await menuResponse.text().catch(() => "");
      console.error("[onboarding/launch] setChatMenuButton failed", menuResponse.status, errText);
      return NextResponse.json(
        { message: "Не удалось установить меню бота", detail: errText || undefined },
        { status: 502 }
      );
    }

    const now = new Date();
    const periodEnd = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const template =
        (await tx.template.findUnique({ where: { id: parsed.templateId } })) ??
        (await tx.template.findUnique({ where: { slug: parsed.templateId } }));
      if (!template) {
        throw new Error("Template not found");
      }

      const user = await tx.user.upsert({
        where: { telegramId: BigInt(tgUser.id) },
        update: {
          username: tgUser.username ?? null,
          firstName: tgUser.first_name,
          lastName: tgUser.last_name ?? null,
          languageCode: tgUser.language_code ?? "ru"
        },
        create: {
          telegramId: BigInt(tgUser.id),
          username: tgUser.username ?? null,
          firstName: tgUser.first_name,
          lastName: tgUser.last_name ?? null,
          languageCode: tgUser.language_code ?? "ru"
        }
      });

      const botInstance = await tx.botInstance.create({
        data: {
          encryptedToken,
          botId: BigInt(botId),
          botUsername,
          webhookSecret
        }
      });

      const landing = await tx.landing.create({
        data: {
          slug: slugCandidate,
          ownerId: user.id,
          botInstanceId: botInstance.id,
          templateId: template.id,
          status: "DRAFT",
          blocks: [],
          title: parsed.landingInfo.name,
          description: parsed.landingInfo.description,
          hasVerificationBadge: false,
          hasBrandRemoved: parsed.plan === "PREMIUM",
          hasScheduleFeature: parsed.plan === "PREMIUM",
          contentRu: Prisma.JsonNull,
          contentEn: Prisma.JsonNull
        }
      });

      const canSetActiveLanding = Boolean((Prisma as any).UserScalarFieldEnum?.activeLandingId);
      if (canSetActiveLanding) {
        await tx.user.update({
          where: { id: user.id },
          data: { activeLandingId: landing.id }
        });
      } else {
        console.warn("[onboarding/launch] activeLandingId not present in Prisma client, skip update");
      }

      await tx.subscription.upsert({
        where: { userId: user.id },
        update: {
          plan: parsed.plan,
          status: "ACTIVE",
          currentPeriodStart: now,
          currentPeriodEnd: periodEnd,
          provider: "telegram"
        },
        create: {
          userId: user.id,
          plan: parsed.plan,
          status: "ACTIVE",
          currentPeriodStart: now,
          currentPeriodEnd: periodEnd,
          provider: "telegram"
        }
      });

      return { user, landing, botInstance };
    });

    return NextResponse.json({
      ok: true,
      landingId: result.landing.id,
      landingSlug: result.landing.slug,
      botUsername,
      landingUrl: `${appUrl}/landing/${result.landing.slug}`,
      telegramUrl: `https://t.me/${botUsername}?startapp=${result.landing.slug}`
    });
  } catch (err) {
    if (webhookConfigured && botTokenForCleanup) {
      await fetch(`https://api.telegram.org/bot${botTokenForCleanup}/deleteWebhook`, { method: "POST" });
    }
    if (err instanceof z.ZodError) {
      return NextResponse.json({ message: "Bad request" }, { status: 400 });
    }
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}



