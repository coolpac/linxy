import { NextResponse } from "next/server";
import { BookingStatus } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@linxy/db/src/client";
import { parseInitData, verifyInitData } from "@/lib/server/telegram-auth";

type Filter = "upcoming" | "past" | "cancelled";

const querySchema = z.object({
  landingId: z.string().min(1),
  filter: z.enum(["upcoming", "past", "cancelled"]).default("upcoming")
});

export async function GET(request: Request): Promise<NextResponse> {
  const platformToken = process.env.TELEGRAM_BOT_TOKEN;
  const initData = request.headers.get("x-telegram-init-data");

  if (!platformToken || !initData || !verifyInitData(initData, platformToken)) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const tgUser = parseInitData(initData);
  if (!tgUser) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const parseResult = querySchema.safeParse({
    landingId: new URL(request.url).searchParams.get("landingId"),
    filter: new URL(request.url).searchParams.get("filter") ?? undefined
  });

  if (!parseResult.success) {
    return NextResponse.json({ message: "Bad request" }, { status: 400 });
  }

  const { landingId, filter } = parseResult.data;
  const now = new Date();

  const whereByFilter =
    filter === "upcoming"
      ? {
          landingId,
          visitorTelegramId: BigInt(tgUser.id),
          status: { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED] },
          dateTime: { gte: now }
        }
      : filter === "past"
        ? {
            landingId,
            visitorTelegramId: BigInt(tgUser.id),
            OR: [
              { status: BookingStatus.COMPLETED },
              { AND: [{ status: BookingStatus.CONFIRMED }, { dateTime: { lt: now } }] }
            ]
          }
        : {
            landingId,
            visitorTelegramId: BigInt(tgUser.id),
            status: BookingStatus.CANCELLED
          };

  const bookings = await prisma.booking.findMany({
    where: whereByFilter,
    orderBy: [{ dateTime: "asc" }, { id: "asc" }],
    include: { service: { select: { id: true, title: true } } }
  });

  return NextResponse.json({ ok: true, bookings });
}


