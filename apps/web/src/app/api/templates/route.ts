import { NextResponse } from "next/server";
import { prisma } from "../../../../../../packages/db/src/client";

type TemplateSeed = {
  id: string;
  name: string;
  slug: string;
  isPremium: boolean;
  price: number | null;
};

const DEFAULT_TEMPLATES: TemplateSeed[] = [
  { id: "telegram", name: "Telegram", slug: "telegram", isPremium: false, price: null },
  { id: "business", name: "Business", slug: "business", isPremium: true, price: null },
  { id: "speaker", name: "Speaker", slug: "speaker", isPremium: true, price: null },
  { id: "creative", name: "Creative", slug: "creative", isPremium: false, price: 1000 },
  { id: "organization", name: "Organization", slug: "organization", isPremium: true, price: null }
] as const;

export async function GET(): Promise<NextResponse> {
  try {
    // Ensure defaults exist while avoiding unique constraint noise in dev
    const seedData = DEFAULT_TEMPLATES.map((tpl) => ({
      id: tpl.id,
      name: tpl.name,
      nameRu: tpl.name,
      slug: tpl.slug,
      blockSchema: {},
      themeVars: {},
      isPremium: tpl.isPremium,
      price: tpl.price ?? null
    }));

    await prisma.$transaction([
      prisma.template.createMany({ data: seedData, skipDuplicates: true }),
      ...DEFAULT_TEMPLATES.map((tpl) =>
        prisma.template.updateMany({
          where: { slug: tpl.slug },
          data: {
            name: tpl.name,
            nameRu: tpl.name,
            isPremium: tpl.isPremium,
            price: tpl.price ?? null
          }
        })
      )
    ]);

    const templates = await prisma.template.findMany({
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        name: true,
        slug: true,
        isPremium: true,
        price: true
      }
    });

    const mapped = templates.map((tpl) => ({
      id: tpl.id,
      name: tpl.name,
      slug: tpl.slug,
      badge: tpl.isPremium ? ("PREMIUM" as const) : ("FREE" as const),
      price: tpl.price ?? undefined
    }));

    return NextResponse.json({ templates: mapped });
  } catch {
    return NextResponse.json({ templates: [] }, { status: 500 });
  }
}
