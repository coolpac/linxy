"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BigCTA, Card, Field, SafeArea, SectionTitle, Switch } from "@linxy/ui";
import { useTelegram } from "@/hooks/useTelegram";

type Broadcast = {
  id: string;
  message: string;
  imageUrl?: string | null;
  buttonText?: string | null;
  buttonUrl?: string | null;
  segment: "all" | "active" | "subscribed";
  status: "DRAFT" | "SCHEDULED" | "SENDING" | "COMPLETED" | "CANCELLED";
  scheduledAt?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  totalRecipients: number;
  delivered: number;
  failed: number;
  clicked: number;
  createdAt: string;
};

export default function BroadcastPage(): JSX.Element {
  const { initData, isReady } = useTelegram();
  const queryClient = useQueryClient();

  const [message, setMessage] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [buttonText, setButtonText] = useState("");
  const [buttonUrl, setButtonUrl] = useState("");
  const [segment, setSegment] = useState<Broadcast["segment"]>("all");
  const [scheduled, setScheduled] = useState(false);
  const [scheduledAt, setScheduledAt] = useState("");

  const { data, isLoading, isError } = useQuery<{ ok: true; broadcasts: Broadcast[] }>({
    queryKey: ["broadcasts"],
    queryFn: async () => {
      const res = await fetch("/api/broadcasts", {
        headers: { "x-telegram-init-data": initData }
      });
      if (!res.ok) throw new Error("failed");
      return res.json();
    },
    enabled: isReady && Boolean(initData)
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/broadcasts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-telegram-init-data": initData
        },
        body: JSON.stringify({
          message: message.trim(),
          imageUrl: imageUrl.trim() || undefined,
          buttonText: buttonText.trim() || undefined,
          buttonUrl: buttonUrl.trim() || undefined,
          segment,
          scheduledAt: scheduled && scheduledAt ? new Date(scheduledAt).toISOString() : undefined
        })
      });
      if (!res.ok) throw new Error("failed");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["broadcasts"] });
      setMessage("");
      setImageUrl("");
      setButtonText("");
      setButtonUrl("");
      setScheduled(false);
      setScheduledAt("");
    }
  });

  const sendMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/broadcasts/${id}/send`, {
        method: "POST",
        headers: { "x-telegram-init-data": initData }
      });
      if (!res.ok) throw new Error("failed");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["broadcasts"] })
  });

  const cancelMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/broadcasts/${id}/cancel`, {
        method: "POST",
        headers: { "x-telegram-init-data": initData }
      });
      if (!res.ok) throw new Error("failed");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["broadcasts"] })
  });

  const broadcasts = useMemo(() => data?.broadcasts ?? [], [data]);
  const canSubmit =
    message.trim().length > 0 &&
    (!buttonText || (buttonText && buttonUrl)) &&
    (!scheduled || scheduledAt.length > 0) &&
    !createMutation.isPending;

  if (!isReady || isLoading) {
    return (
      <SafeArea>
        <Card padded>
          <div style={{ color: "var(--muted)" }}>Загружаем рассылки...</div>
        </Card>
      </SafeArea>
    );
  }

  if (isError) {
    return (
      <SafeArea>
        <Card padded>
          <div style={{ color: "var(--danger)" }}>Не удалось загрузить рассылки.</div>
        </Card>
      </SafeArea>
    );
  }

  return (
    <SafeArea>
      <SectionTitle>Рассылка</SectionTitle>
      <h1 style={{ margin: "8px 0 12px", fontSize: 24 }}>Создать рассылку</h1>

      <Card padded>
        <div style={{ display: "grid", gap: 12 }}>
          <Field
            as="textarea"
            value={message}
            placeholder="Текст сообщения"
            onChange={setMessage}
            hint="До 2000 символов"
          />
          <Field value={imageUrl} placeholder="Ссылка на изображение (опционально)" onChange={setImageUrl} />
          <div style={{ display: "grid", gap: 8, gridTemplateColumns: "1fr 1fr" }}>
            <Field value={buttonText} placeholder="Текст кнопки (опционально)" onChange={setButtonText} />
            <Field value={buttonUrl} placeholder="URL кнопки (если есть текст)" onChange={setButtonUrl} />
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <SegmentChip label="Все" active={segment === "all"} onClick={() => setSegment("all")} />
            <SegmentChip label="Активные 7д" active={segment === "active"} onClick={() => setSegment("active")} />
            <SegmentChip
              label="Подписанные на канал"
              active={segment === "subscribed"}
              onClick={() => setSegment("subscribed")}
            />
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Switch checked={scheduled} onCheckedChange={(v) => setScheduled(Boolean(v))} />
            <div>
              <div style={{ fontWeight: 600 }}>Запланировать отправку</div>
              <div style={{ color: "var(--muted)", fontSize: 13 }}>Если выключено — черновик, отправьте вручную.</div>
            </div>
          </div>

          {scheduled ? (
            <input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              style={{
                height: 44,
                borderRadius: 12,
                border: `1px solid var(--border)`,
                padding: "0 12px",
                background: "var(--card)",
                color: "var(--text)"
              }}
            />
          ) : null}
        </div>
      </Card>

      <div style={{ height: 12 }} />
      <BigCTA disabled={!canSubmit} onClick={() => createMutation.mutate()}>
        {createMutation.isPending ? "Создаём..." : "Сохранить черновик"}
      </BigCTA>

      <h2 style={{ margin: "16px 0 8px", fontSize: 20 }}>История</h2>
      <div style={{ display: "grid", gap: 12 }}>
        {broadcasts.length === 0 ? (
          <Card padded>
            <div style={{ color: "var(--muted)" }}>Рассылок пока нет.</div>
          </Card>
        ) : (
          broadcasts.map((b) => (
            <Card key={b.id} padded>
              <div style={{ display: "grid", gap: 8 }}>
                <div style={{ fontWeight: 600 }}>{b.message.slice(0, 120)}</div>
                <div style={{ color: "var(--muted)", fontSize: 13 }}>
                  Статус: {statusLabel(b.status)} · Сегмент: {segmentLabel(b.segment)}
                </div>
                <div style={{ color: "var(--muted)", fontSize: 13 }}>
                  Отправлено: {b.delivered}/{b.totalRecipients} · Ошибок: {b.failed} · Клики: {b.clicked}
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {b.status === "DRAFT" || b.status === "SCHEDULED" ? (
                    <button
                      type="button"
                      onClick={() => sendMutation.mutate(b.id)}
                      style={btn()}
                      disabled={sendMutation.isPending}
                    >
                      {sendMutation.isPending ? "Отправляем..." : "Отправить"}
                    </button>
                  ) : null}
                  {b.status === "SCHEDULED" ? (
                    <button
                      type="button"
                      onClick={() => cancelMutation.mutate(b.id)}
                      style={btn("var(--danger)", "#fff")}
                      disabled={cancelMutation.isPending}
                    >
                      Отменить
                    </button>
                  ) : null}
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </SafeArea>
  );
}

function SegmentChip({
  label,
  active,
  onClick
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}): JSX.Element {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        padding: "8px 12px",
        borderRadius: 999,
        border: `1px solid ${active ? "var(--primary)" : "var(--border)"}`,
        background: active ? "var(--primary)" : "var(--card)",
        color: active ? "#fff" : "var(--text)",
        cursor: "pointer"
      }}
    >
      {label}
    </button>
  );
}

function statusLabel(status: Broadcast["status"]): string {
  switch (status) {
    case "DRAFT":
      return "Черновик";
    case "SCHEDULED":
      return "Запланирована";
    case "SENDING":
      return "Отправляется";
    case "COMPLETED":
      return "Завершена";
    case "CANCELLED":
      return "Отменена";
    default:
      return status;
  }
}

function segmentLabel(segment: Broadcast["segment"]): string {
  switch (segment) {
    case "all":
      return "Все";
    case "active":
      return "Активные 7д";
    case "subscribed":
      return "Подписанные на канал";
    default:
      return segment;
  }
}

function btn(bg = "var(--card)", color = "var(--text)"): React.CSSProperties {
  return {
    padding: "8px 12px",
    borderRadius: 10,
    border: `1px solid var(--border)`,
    background: bg,
    color,
    cursor: "pointer"
  };
}



