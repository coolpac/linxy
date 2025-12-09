"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { BigCTA, Card, SafeArea, SectionTitle, Switch } from "@linxy/ui";
import { useTelegram } from "@/hooks/useTelegram";

type NotificationSettings = {
  notifyNewBooking: boolean;
  notifyBookingReminder: boolean;
  notifySubscription: boolean;
};

export default function NotificationsSettingsPage(): JSX.Element {
  const { initData, isReady } = useTelegram();
  const [settings, setSettings] = useState<NotificationSettings>({
    notifyNewBooking: true,
    notifyBookingReminder: true,
    notifySubscription: true
  });

  const { isLoading } = useQuery<{ ok: true; bot: NotificationSettings }>({
    queryKey: ["bot-settings"],
    queryFn: async () => {
      const res = await fetch("/api/bot-settings", {
        headers: { "x-telegram-init-data": initData }
      });
      if (!res.ok) throw new Error("failed");
      const data = await res.json();
      setSettings({
        notifyNewBooking: data.bot.notifyNewBooking,
        notifyBookingReminder: data.bot.notifyBookingReminder,
        notifySubscription: data.bot.notifySubscription
      });
      return data;
    },
    enabled: isReady && Boolean(initData)
  });

  const mutation = useMutation({
    mutationFn: async (next: NotificationSettings) => {
      const res = await fetch("/api/bot-settings/notifications", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-telegram-init-data": initData
        },
        body: JSON.stringify(next)
      });
      if (!res.ok) throw new Error("failed");
      return res.json();
    }
  });

  const toggle = (key: keyof NotificationSettings): void => {
    const next = { ...settings, [key]: !settings[key] };
    setSettings(next);
  };

  const canSave = !mutation.isPending;

  return (
    <SafeArea>
      <SectionTitle>Уведомления</SectionTitle>
      <h1 style={{ margin: "8px 0 16px", fontSize: 24 }}>Когда уведомлять</h1>

      <Card padded>
        <div style={{ display: "grid", gap: 12 }}>
          <ToggleRow
            label="Новая запись"
            description="Оповещение владельцу при новой брони."
            checked={settings.notifyNewBooking}
            onChange={() => toggle("notifyNewBooking")}
          />
          <ToggleRow
            label="Напоминание о брони"
            description="Напомнить владельцу о предстоящей записи."
            checked={settings.notifyBookingReminder}
            onChange={() => toggle("notifyBookingReminder")}
          />
          <ToggleRow
            label="Подписка"
            description="Напоминать о продлении подписки."
            checked={settings.notifySubscription}
            onChange={() => toggle("notifySubscription")}
          />
        </div>
      </Card>

      <div style={{ height: 16 }} />
      <BigCTA
        disabled={!canSave || isLoading}
        onClick={() => mutation.mutate(settings)}
      >
        {mutation.isPending ? "Сохраняем..." : "Сохранить"}
      </BigCTA>
    </SafeArea>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onChange
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: () => void;
}): JSX.Element {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
      <div>
        <div style={{ fontWeight: 600 }}>{label}</div>
        <div style={{ color: "var(--muted)", fontSize: 13 }}>{description}</div>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}



