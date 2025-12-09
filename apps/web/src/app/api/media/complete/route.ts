import { NextResponse } from "next/server";
import { HeadObjectCommand } from "@aws-sdk/client-s3";
import { z } from "zod";

import { prisma } from "@linxy/db/src/client";
import { getBucket, getS3Client } from "@/lib/server/s3";
import { resolveOwnerContext } from "@/lib/server/owner-context";

const ALLOWED_TYPES = ["avatar", "cover", "gallery", "service", "partner", "product"] as const;

const bodySchema = z.object({
  landingId: z.string().min(1),
  type: z.enum(ALLOWED_TYPES),
  fileUrl: z.string().url(),
  key: z.string().min(1).optional()
});

export async function POST(request: Request): Promise<NextResponse> {
  const initData = request.headers.get("x-telegram-init-data");
  const ctx = await resolveOwnerContext(initData);

  if (!ctx.ok) {
    const status = ctx.reason === "config_missing" ? 500 : 401;
    return NextResponse.json({ message: "Unauthorized" }, { status });
  }

  try {
    const parsed = bodySchema.parse(await request.json());

    if (parsed.landingId !== ctx.landingId) {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    const bucket = getBucket();
    const key = parsed.key ?? deriveKeyFromUrl(parsed.fileUrl, bucket);

    if (!key.startsWith(`landings/${parsed.landingId}/`)) {
      return NextResponse.json({ message: "Invalid key" }, { status: 400 });
    }

    const client = getS3Client();
    try {
      await client.send(
        new HeadObjectCommand({
          Bucket: bucket,
          Key: key
        })
      );
    } catch (err) {
      console.error("[media-complete] head object failed", err);
      return NextResponse.json({ message: "File not found" }, { status: 404 });
    }

    const media = await prisma.media.create({
      data: {
        landingId: parsed.landingId,
        type: parsed.type,
        url: parsed.fileUrl,
        filename: key.split("/").pop() ?? null,
        // mimeType and size could be fetched from HeadObject if needed later
        mimeType: null,
        size: null
      }
    });

    return NextResponse.json({
      ok: true,
      mediaId: media.id,
      cdnUrl: parsed.fileUrl,
      key
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ message: "Bad request" }, { status: 400 });
    }
    console.error("[media-complete]", error);
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}

function deriveKeyFromUrl(fileUrl: string, bucket: string): string {
  const url = new URL(fileUrl);
  const path = url.pathname.replace(/^\/+/, ""); // remove leading slash
  if (path.startsWith(`${bucket}/`)) {
    return path.slice(bucket.length + 1);
  }
  return path;
}


