import { notFound } from "next/navigation";

import { prisma } from "@linxy/db/src/client";
import { LandingTemplate as TelegramTemplate } from "@/templates/telegram";
import { LandingTemplate as BusinessTemplate } from "@/templates/business";
import { LandingTemplate as SpeakerTemplate } from "@/templates/speaker";
import { LandingTemplate as CreativeTemplate } from "@/templates/creative";
import { LandingTemplate as InfluencerTemplate } from "@/templates/influencer";
import { ClientLanding } from "./ClientLanding";

export const dynamic = "force-dynamic";

type Props = {
  params: { slug: string };
};

export default async function LandingPage({ params }: Props): Promise<JSX.Element> {
  const landing = await prisma.landing.findUnique({
    where: { slug: params.slug },
    select: {
      id: true,
      slug: true,
      title: true,
      description: true,
      status: true,
      hasBrandRemoved: true,
      hasVerificationBadge: true,
      hasScheduleFeature: true,
      blocks: true,
      templateId: true,
      template: { select: { themeVars: true, slug: true } }
    }
  });

  if (!landing || landing.status !== "PUBLISHED") {
    notFound();
  }

  type Block = { id: string; type: string; enabled?: boolean; data?: Record<string, unknown> };
  const blocks: Block[] = Array.isArray(landing.blocks) ? (landing.blocks as Block[]) : [];
  const products = await prisma.product.findMany({
    where: { landingId: landing.id, isActive: true },
    orderBy: { order: "asc" }
  });
  const hydratedBlocks = hydrateProductBlocks(blocks, products);

  const templateSlug = landing.template?.slug ?? "telegram";
  const TemplateComponent =
    templateSlug === "business"
      ? BusinessTemplate
      : templateSlug === "speaker"
        ? SpeakerTemplate
        : templateSlug === "creative"
          ? CreativeTemplate
          : templateSlug === "influencer"
            ? InfluencerTemplate
            : TelegramTemplate; // fallback to telegram for unknown templates

  return (
    <ClientLanding
      landingId={landing.id}
      title={landing.title}
      description={landing.description ?? ""}
      hasVerificationBadge={landing.hasVerificationBadge}
      hasBrandRemoved={landing.hasBrandRemoved}
      hasScheduleFeature={landing.hasScheduleFeature}
      themeVars={landing.template?.themeVars ?? {}}
      blocks={hydratedBlocks}
      TemplateComponent={TemplateComponent}
    />
  );
}

function hydrateProductBlocks(
  blocks: { id: string; type: string; enabled?: boolean; data?: Record<string, unknown> }[],
  products: {
    id: string;
    title: string;
    description: string | null;
    imageUrl: string | null;
    price: number | null;
    oldPrice: number | null;
    currency: string;
    ctaText: string;
    ctaUrl: string;
    type: string;
    digitalDelivery: string | null;
    digitalUrl: string | null;
    digitalInstruction: string | null;
  }[]
): { id: string; type: string; enabled?: boolean; data?: Record<string, unknown> }[] {
  if (!blocks || blocks.length === 0) return [];

  const productItems = products.map((p) => ({
    id: p.id,
    title: p.title,
    description: p.description ?? undefined,
    price: p.price != null ? p.price * 100 : undefined,
    oldPrice: p.oldPrice != null ? p.oldPrice * 100 : undefined,
    currency: p.currency,
    ctaText: p.ctaText,
    ctaUrl: p.ctaUrl,
    image: p.imageUrl ?? undefined,
    type: p.type,
    digitalDelivery: p.digitalDelivery,
    digitalUrl: p.digitalUrl ?? undefined,
    digitalInstruction: p.digitalInstruction ?? undefined
  }));

  return blocks.map((block) => {
    if (block.type !== "products") return block;
    const data = { ...(block.data ?? {}) };
    return { ...block, data: { ...data, products: productItems } };
  });
}


