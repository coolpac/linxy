import { NextResponse } from "next/server";
import { prisma } from "@linxy/db/src/client";
import { resolveOwnerContext } from "@/lib/server/owner-context";

type Block = {
  id: string;
  type: string;
  enabled?: boolean;
  data?: Record<string, unknown>;
};

function hasHero(blocks: Block[]): boolean {
  const hero = blocks.find((b) => b.type === "hero" && b.enabled !== false);
  if (!hero) return false;
  const data = (hero.data ?? {}) as Record<string, unknown>;
  return typeof data.title === "string" && data.title.trim().length > 0;
}

export async function POST(request: Request): Promise<NextResponse> {
  const initData = request.headers.get("x-telegram-init-data");
  const ctx = await resolveOwnerContext(initData);

  if (!ctx.ok) {
    const status = ctx.reason === "config_missing" ? 500 : 401;
    return NextResponse.json({ message: "Unauthorized" }, { status });
  }

  const landing = await prisma.landing.findUnique({
    where: { id: ctx.landingId },
    select: { id: true, title: true, status: true, blocks: true }
  });

  if (!landing) {
    return NextResponse.json({ message: "Landing not found" }, { status: 404 });
  }

  const blocks = (Array.isArray(landing.blocks) ? landing.blocks : []) as Block[];

  if (!landing.title || !landing.title.trim()) {
    return NextResponse.json({ message: "Заполните заголовок" }, { status: 400 });
  }

  if (!hasHero(blocks)) {
    return NextResponse.json({ message: "Заполните Hero блок (заголовок)" }, { status: 400 });
  }

  await prisma.landing.update({
    where: { id: landing.id },
    data: {
      status: "PUBLISHED",
      publishedAt: new Date()
    }
  });

  return NextResponse.json({ ok: true, status: "PUBLISHED" });
}


