import { NextResponse } from "next/server";
import { prisma } from "@linxy/db/src/client";
import { decryptBotToken } from "@linxy/db/src/encryption";
import { resolveOwnerContext } from "@/lib/server/owner-context";

type Params = { id: string };

const RATE_DELAY_MS = 40; // ~25 msg/sec under 30 msg/sec limit

export async function POST(request: Request, { params }: { params: Params }): Promise<NextResponse> {
  const initData = request.headers.get("x-telegram-init-data");
  const ctx = await resolveOwnerContext(initData);
  if (!ctx.ok) {
    const status = ctx.reason === "config_missing" ? 500 : 401;
    return NextResponse.json({ message: "Unauthorized" }, { status });
  }

  try {
    const broadcast = await prisma.broadcast.findUnique({
      where: { id: params.id },
      include: {
        landing: {
          select: {
            botInstanceId: true
          }
        }
      }
    });

    if (!broadcast || broadcast.landingId !== ctx.landingId) {
      return NextResponse.json({ message: "Not found" }, { status: 404 });
    }

    if (!broadcast.landing?.botInstanceId) {
      return NextResponse.json({ message: "Bot not connected" }, { status: 400 });
    }

    const botInstance = await prisma.botInstance.findUnique({
      where: { id: broadcast.landing.botInstanceId },
      select: { encryptedToken: true }
    });

    if (!botInstance) {
      return NextResponse.json({ message: "Bot not found" }, { status: 404 });
    }

    const token = decryptBotToken(botInstance.encryptedToken);

    const now = new Date();
    await prisma.broadcast.update({
      where: { id: params.id },
      data: {
        status: "SENDING",
        startedAt: now
      }
    });

    const audience = await loadRecipients(broadcast.landing.botInstanceId, broadcast.segment);
    const totalRecipients = audience.length;
    let delivered = 0;
    let failed = 0;

    for (const recipient of audience) {
      const sent = await sendBroadcastMessage(token, recipient.telegramId, {
        text: broadcast.message,
        imageUrl: broadcast.imageUrl ?? undefined,
        buttonText: broadcast.buttonText ?? undefined,
        buttonUrl: broadcast.buttonUrl ?? undefined
      });

      if (sent.ok) {
        delivered += 1;
      } else {
        failed += 1;
        if (sent.blocked) {
          await prisma.audienceMember.updateMany({
            where: {
              botInstanceId: broadcast.landing.botInstanceId,
              telegramId: recipient.telegramId
            },
            data: { isBlocked: true }
          });
        }
      }

      await sleep(RATE_DELAY_MS);
    }

    const updated = await prisma.broadcast.update({
      where: { id: params.id },
      data: {
        status: "COMPLETED",
        completedAt: new Date(),
        totalRecipients,
        delivered,
        failed
      }
    });

    return NextResponse.json({ ok: true, broadcast: updated });
  } catch (error) {
    console.error("[broadcast-send]", error);
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}

async function loadRecipients(botInstanceId: string, segment: string) {
  const whereBase = { botInstanceId, isBlocked: false };
  if (segment === "active") {
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    return prisma.audienceMember.findMany({
      where: { ...whereBase, lastSeenAt: { gte: since } },
      select: { telegramId: true }
    });
  }
  if (segment === "subscribed") {
    return prisma.audienceMember.findMany({
      where: { ...whereBase, isChannelMember: true },
      select: { telegramId: true }
    });
  }
  return prisma.audienceMember.findMany({
    where: whereBase,
    select: { telegramId: true }
  });
}

type SendResult = { ok: true } | { ok: false; blocked?: boolean };

async function sendBroadcastMessage(
  token: string,
  telegramId: bigint,
  payload: { text: string; imageUrl?: string; buttonText?: string; buttonUrl?: string }
): Promise<SendResult> {
  const chatId = telegramId.toString();
  const keyboard =
    payload.buttonText && payload.buttonUrl
      ? {
          inline_keyboard: [[{ text: payload.buttonText, url: payload.buttonUrl }]]
        }
      : undefined;

  const method = payload.imageUrl ? "sendPhoto" : "sendMessage";
  const body =
    method === "sendPhoto"
      ? {
          chat_id: chatId,
          photo: payload.imageUrl,
          caption: payload.text,
          reply_markup: keyboard
        }
      : {
          chat_id: chatId,
          text: payload.text,
          reply_markup: keyboard
        };

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });

    if (res.ok) {
      return { ok: true };
    }

    const data = (await res.json().catch(() => ({}))) as { description?: string };
    const blocked = res.status === 403 || (data.description ?? "").toLowerCase().includes("blocked");
    return { ok: false, blocked };
  } catch (error) {
    console.error("[broadcast-send] telegram error", error);
    return { ok: false };
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

