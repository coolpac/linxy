"use client";

import { useRef, useState } from "react";
import { useTelegram } from "@/hooks/useTelegram";

type Props = {
  landingId: string;
  // Allow custom media types while server-side validation enforces allowed set
  type: "avatar" | "cover" | "gallery" | "service" | "partner" | "product" | (string & {});
  value?: string;
  onChange: (url: string) => void;
  maxSize?: number; // bytes
};

const MAX_SIZE_DEFAULT = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function ImageUploader({ landingId, type, value, onChange, maxSize = MAX_SIZE_DEFAULT }: Props): JSX.Element {
  const { initData } = useTelegram();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ready = Boolean(landingId);

  const handlePick = (): void => {
    if (!ready) {
      setError("Сначала сохраните лендинг, чтобы загрузить файл.");
      return;
    }
    inputRef.current?.click();
  };

  const handleFile = async (file: File): Promise<void> => {
    setError(null);
    if (!ready) {
      setError("Сначала сохраните лендинг, чтобы загрузить файл.");
      return;
    }
    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("Поддерживаются JPEG, PNG или WebP.");
      return;
    }
    if (file.size > maxSize) {
      const limitMb = Math.round((maxSize / 1024 / 1024) * 10) / 10;
      setError(`Файл слишком большой (максимум ${limitMb}MB).`);
      return;
    }

    setUploading(true);
    try {
      const presignRes = await fetch("/api/media/presign", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(initData ? { "x-telegram-init-data": initData } : {})
        },
        body: JSON.stringify({
          landingId,
          type,
          filename: file.name,
          contentType: file.type,
          size: file.size
        })
      });

      if (!presignRes.ok) {
        const data = (await presignRes.json().catch(() => ({}))) as { message?: string };
        throw new Error(data.message ?? "Не удалось получить ссылку загрузки");
      }

      const { uploadUrl, fileUrl } = (await presignRes.json()) as {
        ok: boolean;
        uploadUrl: string;
        fileUrl: string;
        key: string;
      };

      const uploadRes = await fetch(uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file
      });
      if (!uploadRes.ok) {
        throw new Error("Ошибка при загрузке файла");
      }

      const completeRes = await fetch("/api/media/complete", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(initData ? { "x-telegram-init-data": initData } : {})
        },
        body: JSON.stringify({
          landingId,
          type,
          fileUrl
        })
      });
      if (!completeRes.ok) {
        const data = (await completeRes.json().catch(() => ({}))) as { message?: string };
        throw new Error(data.message ?? "Не удалось подтвердить загрузку");
      }

      onChange(fileUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка загрузки");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div style={{ display: "grid", gap: 8 }}>
      <input
        ref={inputRef}
        type="file"
        accept={ALLOWED_TYPES.join(",")}
        style={{ display: "none" }}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleFile(file);
        }}
      />

      {value ? (
        <div
          style={{
            position: "relative",
            width: "100%",
            paddingTop: "62%",
            borderRadius: 12,
            overflow: "hidden",
            border: "1px solid var(--border)"
          }}
        >
          <img
            src={value}
            alt="preview"
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
          />
        </div>
      ) : (
        <div
          style={{
            border: "1px dashed var(--border)",
            borderRadius: 12,
            padding: 16,
            textAlign: "center",
            color: "var(--muted)"
          }}
        >
          Пока нет изображения
        </div>
      )}

      <div style={{ display: "flex", gap: 8 }}>
        <button
          type="button"
          onClick={handlePick}
          disabled={uploading || !ready}
          style={{
            padding: "10px 12px",
            borderRadius: 10,
            border: "1px solid var(--border)",
            background: "var(--card)",
            color: "var(--text)",
            cursor: uploading || !ready ? "not-allowed" : "pointer",
            flex: "0 0 auto"
          }}
        >
          {uploading ? "Загружаем..." : value ? "Заменить" : "Загрузить"}
        </button>
        {value ? (
          <button
            type="button"
            onClick={() => onChange("")}
            disabled={uploading || !ready}
            style={{
              padding: "10px 12px",
              borderRadius: 10,
              border: "1px solid var(--border)",
              background: "transparent",
              color: "var(--danger, #ef4444)",
              cursor: uploading || !ready ? "not-allowed" : "pointer"
            }}
          >
            Удалить
          </button>
        ) : null}
      </div>

      {error ? <div style={{ color: "var(--danger, #ef4444)", fontSize: 12, fontWeight: 600 }}>{error}</div> : null}
      <div style={{ color: "var(--muted)", fontSize: 12 }}>
        JPEG/PNG/WebP, до {Math.round(maxSize / 1024 / 1024)}MB. Файлы загружаются в S3.
      </div>
    </div>
  );
}


