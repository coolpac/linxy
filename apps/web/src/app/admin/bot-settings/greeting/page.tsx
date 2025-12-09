"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { BigCTA, Card, Field, SafeArea, SectionTitle } from "@linxy/ui";
import { useTelegram } from "@/hooks/useTelegram";

type BotSettings = {
  greetingMessage: string | null;
  greetingImageUrl: string | null;
  botUsername: string;
};

export default function GreetingSettingsPage(): JSX.Element {
  const { initData, isReady } = useTelegram();
  const [message, setMessage] = useState("");
  const [imageUrl, setImageUrl] = useState("");

  const { isLoading } = useQuery<{ ok: true; bot: BotSettings }>({
    queryKey: ["bot-settings"],
    queryFn: async () => {
      const res = await fetch("/api/bot-settings", {
        headers: { "x-telegram-init-data": initData }
      });
      if (!res.ok) throw new Error("failed");
      const data = await res.json();
      setMessage(data.bot.greetingMessage ?? "");
      setImageUrl(data.bot.greetingImageUrl ?? "");
      return data;
    },
    enabled: isReady && Boolean(initData)
  });

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/bot-settings/greeting", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-telegram-init-data": initData
        },
        body: JSON.stringify({
          greetingMessage: message.trim(),
          greetingImageUrl: imageUrl.trim() || undefined
        })
      });
      if (!res.ok) throw new Error("failed");
      return res.json();
    }
  });

  const canSave = message.trim().length > 0 && mutation.isPending === false;

  return (
    <SafeArea>
      <SectionTitle>Приветствие</SectionTitle>
      <h1 style={{ margin: "8px 0 16px", fontSize: 24 }}>Настройте приветственный текст</h1>

      <Card padded>
        <div style={{ display: "grid", gap: 12 }}>
          <Field
            as="textarea"
            value={message}
            placeholder="Привет! 👋 Добро пожаловать..."
            onChange={setMessage}
            hint="Используйте короткое тёплое приветствие. До 1000 символов."
          />
          <Field
            value={imageUrl}
            placeholder="https://..."
            onChange={setImageUrl}
            hint="Опциональная картинка. Укажите прямую ссылку (S3/CDN)."
          />
          <Preview message={message} imageUrl={imageUrl} />
        </div>
      </Card>

      <div style={{ height: 16 }} />
      <BigCTA disabled={!canSave || isLoading} onClick={() => mutation.mutate()}>
        {mutation.isPending ? "Сохраняем..." : "Сохранить"}
      </BigCTA>
    </SafeArea>
  );
}

function Preview({ message, imageUrl }: { message: string; imageUrl?: string }): JSX.Element {
  return (
    <Card padded style={{ marginTop: 12 }}>
      <div style={{ color: "var(--muted)", marginBottom: 8 }}>Превью</div>
      <div style={{ display: "grid", gap: 8 }}>
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt="greeting"
            style={{ width: "100%", maxWidth: 320, borderRadius: 12, objectFit: "cover" }}
          />
        ) : null}
        <div style={{ whiteSpace: "pre-wrap", lineHeight: "22px" }}>{message || "Текст не задан"}</div>
      </div>
    </Card>
  );
}



