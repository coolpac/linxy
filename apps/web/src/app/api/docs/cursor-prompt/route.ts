import { NextResponse } from "next/server";
import { z } from "zod";
import fs from "fs/promises";
import path from "path";

import { resolveOwnerContext } from "@/lib/server/owner-context";

const FILE_PATH = path.join(process.cwd(), "docs", "CURSOR_UNIVERSAL_PROMPT.md");

async function readFileSafe(): Promise<string> {
  return fs.readFile(FILE_PATH, "utf8");
}

async function writeFileSafe(content: string): Promise<void> {
  await fs.writeFile(FILE_PATH, content, "utf8");
}

export async function GET(request: Request): Promise<NextResponse> {
  const initData = request.headers.get("x-telegram-init-data");
  const ctx = await resolveOwnerContext(initData);

  if (!ctx.ok) {
    const status = ctx.reason === "config_missing" ? 500 : 401;
    return NextResponse.json({ message: "Unauthorized" }, { status });
  }

  try {
    const content = await readFileSafe();
    return NextResponse.json({ ok: true, content });
  } catch (error) {
    console.error("[docs-cursor-get]", error);
    return NextResponse.json({ message: "Не удалось прочитать файл" }, { status: 500 });
  }
}

const bodySchema = z.object({
  content: z.string().min(1).max(20000)
});

export async function PATCH(request: Request): Promise<NextResponse> {
  const initData = request.headers.get("x-telegram-init-data");
  const ctx = await resolveOwnerContext(initData);

  if (!ctx.ok) {
    const status = ctx.reason === "config_missing" ? 500 : 401;
    return NextResponse.json({ message: "Unauthorized" }, { status });
  }

  try {
    const body = bodySchema.parse(await request.json());
    await writeFileSafe(body.content);
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ message: "Bad request", issues: error.issues }, { status: 400 });
    }
    console.error("[docs-cursor-patch]", error);
    return NextResponse.json({ message: "Не удалось сохранить файл" }, { status: 500 });
  }
}

