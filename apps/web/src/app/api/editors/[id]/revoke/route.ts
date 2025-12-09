import { SubscriptionPlan } from "@prisma/client";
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

  if (ctx.plan === SubscriptionPlan.PRO) {
    return NextResponse.json({ message: "Upgrade required" }, { status: 402 });
  }

  try {
    const invite = await prisma.editorInvite.findUnique({
      where: { id: params.id },
      select: { id: true, landingId: true, status: true }
    });

    if (!invite || invite.landingId !== ctx.landingId) {
      return NextResponse.json({ message: "Not found" }, { status: 404 });
    }

    if (invite.status === "revoked") {
      return NextResponse.json({ ok: true });
    }

    await prisma.editorInvite.update({
      where: { id: invite.id },
      data: {
        status: "revoked",
        revokedAt: new Date()
      }
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[editors-revoke]", error);
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}



