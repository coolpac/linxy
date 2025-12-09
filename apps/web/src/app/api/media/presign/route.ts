import { NextResponse } from "next/server";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "crypto";
import { z } from "zod";

import { getBucket, getS3Client, buildPublicUrl } from "@/lib/server/s3";
import { resolveOwnerContext } from "@/lib/server/owner-context";

const ALLOWED_TYPES = ["avatar", "cover", "gallery", "service", "partner", "product"] as const;
const ALLOWED_CONTENT_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

const bodySchema = z.object({
  landingId: z.string().min(1),
  type: z.enum(ALLOWED_TYPES),
  filename: z.string().min(1),
  contentType: z.string().refine((v) => ALLOWED_CONTENT_TYPES.includes(v), "Unsupported content type"),
  size: z.number().int().positive()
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

    if (parsed.size > MAX_SIZE_BYTES) {
      return NextResponse.json({ message: "File too large (max 5MB)" }, { status: 400 });
    }

    const key = buildObjectKey(parsed.landingId, parsed.type, parsed.filename, parsed.contentType);
    const bucket = getBucket();
    const client = getS3Client();

    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      ContentType: parsed.contentType,
      ContentLength: parsed.size
    });

    const uploadUrl = await getSignedUrl(client, command, { expiresIn: 300 });
    const fileUrl = buildPublicUrl(key);

    return NextResponse.json({
      ok: true,
      uploadUrl,
      fileUrl,
      key
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ message: "Bad request" }, { status: 400 });
    }
    console.error("[media-presign]", error);
    return NextResponse.json({ message: "Internal error" }, { status: 500 });
  }
}

function buildObjectKey(landingId: string, type: (typeof ALLOWED_TYPES)[number], filename: string, contentType: string): string {
  const ext = extractExtension(filename, contentType);
  return `landings/${landingId}/${type}/${randomUUID()}.${ext}`;
}

function extractExtension(filename: string, contentType: string): string {
  const nameExt = filename.split(".").pop();
  if (nameExt && /^[a-zA-Z0-9]+$/.test(nameExt)) {
    return nameExt.toLowerCase();
  }
  if (contentType === "image/jpeg") return "jpg";
  if (contentType === "image/png") return "png";
  if (contentType === "image/webp") return "webp";
  return "bin";
}


