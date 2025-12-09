import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@linxy/db/src/client";
import { resolveOwnerContext } from "@/lib/server/owner-context";

type Block = {
  id: string;
  type: string;
  enabled?: boolean;
  data?: Record<string, unknown>;
};

const blockSchema: z.ZodType<Block> = z.object({
  id: z.string().min(1).max(64),
  type: z.string().min(1).max(48),
  enabled: z.boolean().optional(),
  data: z.record(z.any()).optional()
});

const patchSchema = z.object({
  title: z.string().min(1).max(80),
  description: z.string().max(200).optional(),
  blocks: z.array(blockSchema).max(50)
});

export async function GET(request: Request): Promise<NextResponse> {
  const initData = request.headers.get("x-telegram-init-data");
  const ctx = await resolveOwnerContext(initData);

  if (!ctx.ok) {
    const status = ctx.reason === "config_missing" ? 500 : 401;
    return NextResponse.json({ message: "Unauthorized" }, { status });
  }

  const landing = await prisma.landing.findUnique({
    where: { id: ctx.landingId },
    select: {
      id: true,
      slug: true,
      title: true,
      description: true,
      status: true,
      templateId: true,
      hasVerificationBadge: true,
      hasBrandRemoved: true,
      hasScheduleFeature: true,
      blocks: true,
      template: { select: { slug: true, themeVars: true } }
    }
  });

  if (!landing) {
    return NextResponse.json({ message: "Landing not found" }, { status: 404 });
  }

  return NextResponse.json({
    ok: true,
    landing: {
      id: landing.id,
      slug: landing.slug,
      title: landing.title,
      description: landing.description,
      status: landing.status,
      templateId: landing.templateId,
      hasVerificationBadge: landing.hasVerificationBadge,
      hasBrandRemoved: landing.hasBrandRemoved,
      hasScheduleFeature: landing.hasScheduleFeature,
      blocks: (Array.isArray(landing.blocks) ? landing.blocks : []) as Block[],
      template: landing.template
    }
  });
}

export async function PATCH(request: Request): Promise<NextResponse> {
  const initData = request.headers.get("x-telegram-init-data");
  const ctx = await resolveOwnerContext(initData);

  if (!ctx.ok) {
    const status = ctx.reason === "config_missing" ? 500 : 401;
    return NextResponse.json({ message: "Unauthorized" }, { status });
  }

  try {
    const body = patchSchema.parse(await request.json());

    const updated = await prisma.landing.update({
      where: { id: ctx.landingId },
      data: {
        title: body.title,
        description: body.description ?? null,
        blocks: body.blocks
      },
      select: {
        id: true,
        title: true,
        description: true,
        status: true,
        blocks: true
      }
    });

    return NextResponse.json({ ok: true, landing: updated });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ message: "Bad request", issues: error.issues }, { status: 400 });
    }
    console.error("[landing-content-patch]", error);
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}


