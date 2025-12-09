import { SubscriptionPlan } from "@prisma/client";
import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { z } from "zod";

import { prisma } from "@linxy/db/src/client";
import { resolveOwnerContext } from "@/lib/server/owner-context";

const PERMISSIONS_SCHEMA = z.object({
  canEditContent: z.boolean().default(true),
  canEditServices: z.boolean().default(true),
  canEditSchedule: z.boolean().default(false)
});

const createSchema = z.object({
  permissions: PERMISSIONS_SCHEMA.optional()
});

export async function GET(request: Request): Promise<NextResponse> {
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
    const invites = await prisma.editorInvite.findMany({
      where: { landingId: ctx.landingId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        inviteCode: true,
        invitedUserId: true,
        invitedUser: {
          select: { username: true, firstName: true, lastName: true }
        },
        permissions: true,
        status: true,
        createdAt: true,
        acceptedAt: true,
        revokedAt: true
      }
    });

    const botUsername = process.env.PLATFORM_BOT_USERNAME;
    if (!botUsername) {
      return NextResponse.json({ message: "Config missing" }, { status: 500 });
    }

    const invitesWithLinks = invites.map((invite) => ({
      ...invite,
      link: `https://t.me/${botUsername}?start=editor_${invite.inviteCode}`
    }));

    return NextResponse.json({ ok: true, invites: invitesWithLinks });
  } catch (error) {
    console.error("[editors-get]", error);
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  const initData = request.headers.get("x-telegram-init-data");
  const ctx = await resolveOwnerContext(initData);

  if (!ctx.ok) {
    const status = ctx.reason === "config_missing" ? 500 : 401;
    return NextResponse.json({ message: "Unauthorized" }, { status });
  }

  if (ctx.plan === SubscriptionPlan.PRO) {
    return NextResponse.json({ message: "Upgrade required" }, { status: 402 });
  }

  const botUsername = process.env.PLATFORM_BOT_USERNAME;
  if (!botUsername) {
    return NextResponse.json({ message: "Config missing" }, { status: 500 });
  }

  try {
    const body = createSchema.parse(await request.json());
    const inviteCode = nanoid(12);

    const invite = await prisma.editorInvite.create({
      data: {
        landingId: ctx.landingId,
        inviteCode,
        permissions: body.permissions ?? undefined,
        status: "pending"
      },
      select: {
        id: true,
        inviteCode: true,
        permissions: true,
        status: true,
        createdAt: true
      }
    });

    const link = `https://t.me/${botUsername}?start=editor_${invite.inviteCode}`;
    return NextResponse.json({ ok: true, invite: { ...invite, link } }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ message: "Bad request" }, { status: 400 });
    }
    console.error("[editors-post]", error);
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}



