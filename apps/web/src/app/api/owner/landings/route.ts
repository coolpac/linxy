import { NextResponse } from "next/server";
import { prisma } from "@linxy/db/src/client";
import { parseInitData, verifyInitData } from "@/lib/server/telegram-auth";

export async function GET(request: Request): Promise<NextResponse> {
  const initData = request.headers.get("x-telegram-init-data");
  const platformToken = process.env.TELEGRAM_BOT_TOKEN;

  if (!initData || !platformToken) {
    const status = platformToken ? 401 : 500;
    return NextResponse.json({ message: "Unauthorized" }, { status });
  }

  if (!verifyInitData(initData, platformToken)) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const tgUser = parseInitData(initData);
  if (!tgUser) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { telegramId: BigInt(tgUser.id) },
      select: {
        id: true,
        activeLandingId: true,
        ownedLandings: {
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            slug: true,
            createdAt: true,
            botInstance: { select: { botUsername: true } }
          }
        }
      }
    });

    if (!user) {
      return NextResponse.json({ message: "Not found" }, { status: 404 });
    }

    return NextResponse.json({
      ok: true,
      activeLandingId: user.activeLandingId ?? null,
      landings: user.ownedLandings.map((l) => ({
        id: l.id,
        slug: l.slug,
        botUsername: l.botInstance?.botUsername ?? null,
        createdAt: l.createdAt
      }))
    });
  } catch {
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}
