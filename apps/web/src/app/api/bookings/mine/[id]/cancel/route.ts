import { NextResponse } from "next/server";
import { BookingStatus } from "@prisma/client";
import { prisma } from "@linxy/db/src/client";
import { parseInitData, verifyInitData } from "@/lib/server/telegram-auth";
import { sendTelegramMessage } from "@/lib/server/telegram-bot";

type RouteContext = { params: { id: string } };

export async function PATCH(request: Request, { params }: RouteContext): Promise<NextResponse> {
  const platformToken = process.env.TELEGRAM_BOT_TOKEN;
  const initData = request.headers.get("x-telegram-init-data");

  if (!platformToken || !initData || !verifyInitData(initData, platformToken)) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const tgUser = parseInitData(initData);
  if (!tgUser) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const booking = await prisma.booking.findUnique({
      where: { id: params.id },
      include: {
        landing: {
          select: {
            title: true,
            botInstance: { select: { encryptedToken: true, notifyNewBooking: true } },
            owner: { select: { telegramId: true } }
          }
        },
        service: { select: { title: true } }
      }
    });

    if (!booking || booking.visitorTelegramId !== BigInt(tgUser.id)) {
      return NextResponse.json({ message: "Not found" }, { status: 404 });
    }

    if (booking.status === BookingStatus.CANCELLED || booking.status === BookingStatus.COMPLETED) {
      return NextResponse.json({ message: "Already cancelled or completed" }, { status: 400 });
    }

    const updated = await prisma.booking.update({
      where: { id: booking.id },
      data: { status: BookingStatus.CANCELLED }
    });

    void notifyCancel({
      encryptedToken: booking.landing.botInstance?.encryptedToken ?? null,
      notifyEnabled: booking.landing.botInstance?.notifyNewBooking !== false,
      visitorTelegramId: booking.visitorTelegramId,
      ownerTelegramId: booking.landing.owner?.telegramId,
      serviceTitle: booking.service?.title,
      date: booking.dateTime
    });

    return NextResponse.json({ ok: true, booking: updated });
  } catch (error) {
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}

function formatDateTimeRu(value: Date): string {
  return new Intl.DateTimeFormat("ru-RU", { dateStyle: "medium", timeStyle: "short" }).format(value);
}

async function notifyCancel(opts: {
  encryptedToken: string | null;
  notifyEnabled: boolean;
  visitorTelegramId: bigint;
  ownerTelegramId: bigint | null | undefined;
  serviceTitle?: string | null;
  date: Date;
}): Promise<void> {
  if (!opts.encryptedToken || !opts.notifyEnabled) return;
  const service = opts.serviceTitle ?? "Услуга";
  const when = formatDateTimeRu(opts.date);
  const clientText = `Запись отменена: ${service} · ${when}`;
  const ownerText = `Клиент отменил запись: ${service} · ${when}`;

  await Promise.allSettled([
    sendTelegramMessage(opts.encryptedToken, opts.visitorTelegramId, clientText),
    sendTelegramMessage(opts.encryptedToken, opts.ownerTelegramId, ownerText)
  ]);
}


