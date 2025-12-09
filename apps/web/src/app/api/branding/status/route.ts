import { SubscriptionPlan } from "@prisma/client";
import { NextResponse } from "next/server";

import { prisma } from "@linxy/db/src/client";
import { resolveOwnerContext } from "@/lib/server/owner-context";

type StatusResponse = {
  ok: true;
  hasBrandRemoved: boolean;
  included: boolean;
  plan: SubscriptionPlan;
};

export async function GET(request: Request): Promise<NextResponse> {
  const initData = request.headers.get("x-telegram-init-data");
  const ctx = await resolveOwnerContext(initData);

  if (!ctx.ok) {
    const status = ctx.reason === "config_missing" ? 500 : 401;
    return NextResponse.json({ message: "Unauthorized" }, { status });
  }

  try {
    const landing = await prisma.landing.findUnique({
      where: { id: ctx.landingId },
      select: { hasBrandRemoved: true }
    });

    if (!landing) {
      return NextResponse.json({ message: "Landing not found" }, { status: 404 });
    }

    const included = ctx.plan === SubscriptionPlan.PREMIUM;
    const hasBrandRemoved = included || landing.hasBrandRemoved;

    const body: StatusResponse = {
      ok: true,
      hasBrandRemoved,
      included,
      plan: ctx.plan
    };

    return NextResponse.json(body);
  } catch (error) {
    console.error("[branding-status]", error);
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}



