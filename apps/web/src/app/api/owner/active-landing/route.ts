import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@linxy/db/src/client";
import { parseInitData, verifyInitData } from "@/lib/server/telegram-auth";

const bodySchema = z.object({
  landingId: z.string().min(1)
});

export async function POST(request: Request): Promise<NextResponse> {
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

  let parsed: z.infer<typeof bodySchema>;
  try {
    parsed = bodySchema.parse(await request.json());
  } catch {
    return NextResponse.json({ message: "Bad request" }, { status: 400 });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { telegramId: BigInt(tgUser.id) },
      select: { id: true }
    });

    if (!user) {
      return NextResponse.json({ message: "Not found" }, { status: 404 });
    }

    const landing = await prisma.landing.findFirst({
      where: { id: parsed.landingId, ownerId: user.id },
      select: { id: true }
    });

    if (!landing) {
      return NextResponse.json({ message: "Landing not found" }, { status: 404 });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { activeLandingId: landing.id }
    });

    return NextResponse.json({ ok: true, activeLandingId: landing.id });
  } catch {
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}
