import { NextResponse } from "next/server";
import { prisma } from "@linxy/db/src/client";
import { resolveOwnerContext } from "@/lib/server/owner-context";

type Params = { id: string };

export async function POST(request: Request, { params }: { params: Params }): Promise<NextResponse> {
  const initData = request.headers.get("x-telegram-init-data");
  const ctx = await resolveOwnerContext(initData);
  if (!ctx.ok) {
    const status = ctx.reason === "config_missing" ? 500 : 401;
    return NextResponse.json({ message: "Unauthorized" }, { status });
  }

  try {
    const broadcast = await prisma.broadcast.findUnique({
      where: { id: params.id },
      select: { id: true, landingId: true, status: true }
    });

    if (!broadcast || broadcast.landingId !== ctx.landingId) {
      return NextResponse.json({ message: "Not found" }, { status: 404 });
    }

    if (!["SCHEDULED", "DRAFT"].includes(broadcast.status)) {
      return NextResponse.json({ message: "Cannot cancel" }, { status: 400 });
    }

    const updated = await prisma.broadcast.update({
      where: { id: params.id },
      data: { status: "CANCELLED" }
    });

    return NextResponse.json({ ok: true, broadcast: updated });
  } catch {
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}



