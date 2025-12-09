import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@linxy/db/src/client";
import { resolveOwnerContext } from "@/lib/server/owner-context";

const bodySchema = z.object({
  order: z.number().int().min(0)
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
    const { order } = bodySchema.parse(await request.json());
    const products = await prisma.product.findMany({
      where: { landingId: ctx.landingId },
      orderBy: { order: "asc" }
    });
    const currentIndex = products.findIndex((p) => p.id === params.id);
    if (currentIndex === -1) {
      return NextResponse.json({ message: "Not found" }, { status: 404 });
    }

    const targetIndex = Math.min(order, products.length - 1);
    const reordered = [...products];
    const [item] = reordered.splice(currentIndex, 1);
    reordered.splice(targetIndex, 0, item);

    await prisma.$transaction(
      reordered.map((product, idx) =>
        prisma.product.update({
          where: { id: product.id },
          data: { order: idx }
        })
      )
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ message: "Bad request" }, { status: 400 });
    }
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}



