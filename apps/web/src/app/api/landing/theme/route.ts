import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@linxy/db/src/client";
import { extractDesign, DESIGN_DEFAULTS } from "@/lib/theme";

const querySchema = z.object({
  landingId: z.string().min(1)
});

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const parseResult = querySchema.safeParse({ landingId: searchParams.get("landingId") });
    if (!parseResult.success) {
      return NextResponse.json({ message: "Bad request" }, { status: 400 });
    }

    const { landingId } = parseResult.data;
    const landing = await prisma.landing.findUnique({
      where: { id: landingId },
      select: {
        status: true,
        blocks: true,
        template: { select: { themeVars: true } }
      }
    });

    if (!landing || landing.status !== "PUBLISHED") {
      return NextResponse.json({ message: "Landing not found" }, { status: 404 });
    }

    const blocks = Array.isArray(landing.blocks) ? (landing.blocks as Array<{ id: string; type: string; data?: Record<string, unknown> }>) : [];
    const design = extractDesign(blocks);
    const themeVars = landing.template?.themeVars ?? {};

    return NextResponse.json({
      ok: true,
      themeVars,
      design: { ...DESIGN_DEFAULTS, ...design }
    });
  } catch (error) {
    console.error("[landing-theme]", error);
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}


