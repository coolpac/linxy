import { NextResponse } from "next/server";
import { prisma } from "@linxy/db/src/client";
import { resolveOwnerContext } from "@/lib/server/owner-context";

export async function GET(request: Request): Promise<NextResponse> {
  const initData = request.headers.get("x-telegram-init-data");
  const ctx = await resolveOwnerContext(initData);

  if (!ctx.ok) {
    const status = ctx.reason === "config_missing" ? 500 : 401;
    return NextResponse.json({ message: "Unauthorized" }, { status });
  }

  try {
    const bot = await prisma.botInstance.findFirst({
      where: { landing: { id: ctx.landingId } },
      select: {
        greetingMessage: true,
        greetingImageUrl: true,
        requiredChannelId: true,
        requiredChannelUsername: true,
        notifyNewBooking: true,
        notifyBookingReminder: true,
        notifySubscription: true,
        botUsername: true
      }
    });

    if (!bot) {
      return NextResponse.json({ message: "Bot not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true, bot });
  } catch {
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}



