import { NextResponse } from "next/server";
import { BookingStatus } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@linxy/db/src/client";
import { resolveOwnerContext } from "@/lib/server/owner-context";
import { sendTelegramMessage } from "@/lib/server/telegram-bot";

const bodySchema = z.object({
  status: z.enum(["CONFIRMED", "CANCELLED", "COMPLETED"])
});

type RouteContext = { params: { id: string } };

export async function PATCH(request: Request, { params }: RouteContext): Promise<NextResponse> {
  const initData = request.headers.get("x-telegram-init-data");
  const ctx = await resolveOwnerContext(initData);
  if (!ctx.ok) {
    const status = ctx.reason === "config_missing" ? 500 : 401;
    return NextResponse.json({ message: "Unauthorized" }, { status });
  }

  try {
    const { status } = bodySchema.parse(await request.json());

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
    if (!booking || booking.landingId !== ctx.landingId) {
      return NextResponse.json({ message: "Not found" }, { status: 404 });
    }

    const updated = await prisma.booking.update({
      where: { id: params.id },
      data: { status: status as BookingStatus }
    });

    void notifyStatusChange({
      booking: updated,
      landingTitle: booking.landing.title,
      serviceTitle: booking.service?.title,
      encryptedToken: booking.landing.botInstance?.encryptedToken ?? null,
      notifyEnabled: booking.landing.botInstance?.notifyNewBooking !== false,
      ownerTelegramId: booking.landing.owner?.telegramId
    });

    return NextResponse.json({ ok: true, booking: updated });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ message: "Bad request" }, { status: 400 });
    }
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}

type StatusNotifyPayload = {
  booking: { id: string; dateTime: Date; status: BookingStatus; visitorTelegramId: bigint };
  landingTitle: string | null;
  serviceTitle?: string | null;
  encryptedToken: string | null;
  notifyEnabled: boolean;
  ownerTelegramId: bigint | null | undefined;
};

function formatDateTimeRu(value: Date): string {
  return new Intl.DateTimeFormat("ru-RU", { dateStyle: "medium", timeStyle: "short" }).format(value);
}

async function notifyStatusChange(payload: StatusNotifyPayload): Promise<void> {
  const { booking, encryptedToken, notifyEnabled, ownerTelegramId } = payload;
  if (!encryptedToken || !notifyEnabled) return;

  const service = payload.serviceTitle ?? "Услуга";
  const when = formatDateTimeRu(booking.dateTime);
  const base = `${service} · ${when}`;

  const messages: Record<BookingStatus, { client: string; owner: string }> = {
    PENDING: {
      client: `Заявка создана: ${base}`,
      owner: `Заявка создана: ${base}`
    },
    CONFIRMED: {
      client: `Запись подтверждена: ${base}`,
      owner: `Подтверждено: ${base}`
    },
    CANCELLED: {
      client: `Запись отменена: ${base}`,
      owner: `Отменено: ${base}`
    },
    COMPLETED: {
      client: `Услуга завершена: ${base}`,
      owner: `Завершено: ${base}`
    }
  };

  const msg = messages[booking.status];
  await Promise.allSettled([
    sendTelegramMessage(encryptedToken, booking.visitorTelegramId, msg.client),
    sendTelegramMessage(encryptedToken, ownerTelegramId, msg.owner)
  ]);
}


