"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { BigCTA, Card, Field, SafeArea, SectionTitle, Switch } from "@linxy/ui";
import { useTelegram } from "@/hooks/useTelegram";

type BotSettings = {
  requiredChannelUsername: string | null;
};

export default function ChannelSettingsPage(): JSX.Element {
  const { initData, isReady } = useTelegram();
  const [requireSub, setRequireSub] = useState(false);
  const [channel, setChannel] = useState("@");

  const { isLoading } = useQuery<{ ok: true; bot: BotSettings }>({
    queryKey: ["bot-settings"],
    queryFn: async () => {
      const res = await fetch("/api/bot-settings", {
        headers: { "x-telegram-init-data": initData }
      });
      if (!res.ok) throw new Error("failed");
      const data = await res.json();
      setRequireSub(Boolean(data.bot.requiredChannelUsername));
      setChannel(data.bot.requiredChannelUsername ?? "@");
      return data;
    },
    enabled: isReady && Boolean(initData)
  });

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/bot-settings/channel", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-telegram-init-data": initData
        },
        body: JSON.stringify({
          requireSubscription: requireSub,
          channelUsername: requireSub ? channel : undefined
        })
      });
      if (!res.ok) throw new Error("failed");
      return res.json();
    }
  });

  const channelValid = !requireSub || /^@[a-z0-9_]{5,}$/i.test(channel.trim());
  const canSave = !mutation.isPending && channelValid;

  return (
    <SafeArea>
      <SectionTitle>Подписка на канал</SectionTitle>
      <h1 style={{ margin: "8px 0 16px", fontSize: 24 }}>Требование подписки</h1>

      <Card padded>
        <div style={{ display: "grid", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <div style={{ fontWeight: 600 }}>Требовать подписку</div>
              <div style={{ color: "var(--muted)", fontSize: 13 }}>
                Пользователь должен быть подписан на ваш канал перед доступом к материалам.
              </div>
            </div>
            <Switch checked={requireSub} onCheckedChange={(v) => setRequireSub(Boolean(v))} />
          </div>

          {requireSub ? (
            <Field
              value={channel}
              placeholder="@mychannel"
              onChange={setChannel}
              hint="Бот должен быть админом канала. Формат: @username."
            />
          ) : null}

          {!channelValid ? <div style={{ color: "var(--danger)" }}>Неверный формат @username</div> : null}
        </div>
      </Card>

      <div style={{ height: 16 }} />
      <BigCTA disabled={!canSave || isLoading} onClick={() => mutation.mutate()}>
        {mutation.isPending ? "Сохраняем..." : "Сохранить"}
      </BigCTA>
    </SafeArea>
  );
}



