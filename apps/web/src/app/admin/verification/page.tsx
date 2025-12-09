"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";

import { BigCTA, Card, ProgressBar, SafeArea, SectionTitle } from "@linxy/ui";
import { useTelegram } from "@/hooks/useTelegram";

type Status =
  | {
      ok: true;
      hasBadge: boolean;
      eligibleForFree: boolean;
      stats: {
        audienceCount: number;
        bookingsCount: number;
        requiredAudience: number;
        requiredBookings: number;
      };
    }
  | { message: string };

export default function VerificationPage(): JSX.Element {
  const { initData, isReady } = useTelegram();
  const [info, setInfo] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = useQuery<Status>({
    queryKey: ["verification-status"],
    enabled: isReady && Boolean(initData),
    queryFn: async () => {
      const res = await fetch("/api/verification/status", {
        headers: { "x-telegram-init-data": initData }
      });
      if (!res.ok) throw new Error("failed");
      return res.json();
    }
  });

  const buyBadge = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/payments/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-telegram-init-data": initData
        },
        body: JSON.stringify({ provider: "telegram", type: "ADDON_BADGE" })
      });
      if (!res.ok) {
        const payload = (await res.json().catch(() => ({}))) as { message?: string };
        throw new Error(payload.message || "Не удалось создать счёт");
      }
      return res.json() as Promise<{ url: string; provider: "telegram" | "yookassa" }>;
    },
    onSuccess: (payload) => {
      if (payload.provider === "telegram") {
        setInfo("Откройте счёт в Telegram и завершите оплату.");
        const tg = typeof window !== "undefined" ? window.Telegram?.WebApp : undefined;
        if (tg?.openInvoice) {
          tg.openInvoice(payload.url);
        } else {
          window.open(payload.url, "_blank", "noopener");
        }
      } else {
        window.location.href = payload.url;
      }
    },
    onError: (err) => {
      setInfo(err instanceof Error ? err.message : "Ошибка создания платежа");
    }
  });

  const grantFree = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/verification/purchase", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-telegram-init-data": initData
        },
        body: JSON.stringify({ mode: "free" })
      });
      if (!res.ok) {
        const payload = (await res.json().catch(() => ({}))) as { message?: string };
        throw new Error(payload.message || "failed");
      }
      return res.json();
    },
    onSuccess: () => {
      setInfo("Бейдж выдан бесплатно. Обновляем данные...");
      void refetch();
    },
    onError: (err) => {
      setInfo(err instanceof Error ? err.message : "Ошибка выдачи бейджа");
    }
  });

  const stats = useMemo(() => (data && "stats" in data ? data.stats : null), [data]);

  if (!isReady) {
    return (
      <SafeArea>
        <Card padded>
          <div style={{ color: "var(--muted)" }}>Ожидаем данные Telegram...</div>
        </Card>
      </SafeArea>
    );
  }

  if (isLoading) {
    return (
      <SafeArea>
        <SectionTitle>Верификация</SectionTitle>
        <Card padded>
          <div style={{ color: "var(--muted)" }}>Загружаем статус бейджа...</div>
        </Card>
      </SafeArea>
    );
  }

  if (isError || !data || "ok" in data === false) {
    return (
      <SafeArea>
        <SectionTitle>Верификация</SectionTitle>
        <Card padded>
          <div style={{ color: "var(--danger)" }}>Не удалось загрузить статус.</div>
          <div style={{ color: "var(--muted)", marginTop: 4 }}>Попробуйте обновить позже.</div>
        </Card>
      </SafeArea>
    );
  }

  if (data.hasBadge) {
    return (
      <SafeArea>
        <SectionTitle>Верификация</SectionTitle>
        <Card padded>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <Badge />
            <div>
              <div style={{ fontWeight: 700 }}>Бейдж уже активен</div>
              <div style={{ color: "var(--muted)" }}>Ваш лендинг отмечен синей галочкой.</div>
            </div>
          </div>
        </Card>
      </SafeArea>
    );
  }

  return (
    <SafeArea>
      <SectionTitle>Верификация</SectionTitle>
      <Card padded>
        <div style={{ display: "grid", gap: 10 }}>
          <div>
            <div style={{ fontWeight: 700, marginBottom: 4 }}>Получите синюю галочку</div>
            <div style={{ color: "var(--muted)" }}>
              Бейдж повышает доверие и конверсию. Можно получить бесплатно при выполнении условий или купить за 3000₽.
            </div>
          </div>

          {stats ? (
            <div style={{ display: "grid", gap: 10 }}>
              <ProgressCard
                label="Аудитория"
                current={stats.audienceCount}
                total={stats.requiredAudience}
                hint="Нужно 1000 подписчиков/аудитории бота"
              />
              <ProgressCard
                label="Бронирования"
                current={stats.bookingsCount}
                total={stats.requiredBookings}
                hint="Нужно 500 подтверждённых или завершённых записей"
              />
            </div>
          ) : null}

          {info ? <div style={{ color: "var(--muted)" }}>{info}</div> : null}

          {data.eligibleForFree ? (
            <BigCTA disabled={grantFree.isPending} onClick={() => grantFree.mutate()}>
              {grantFree.isPending ? "Выдаём бейдж..." : "Получить бесплатно"}
            </BigCTA>
          ) : (
            <div style={{ display: "grid", gap: 8 }}>
              <BigCTA disabled={buyBadge.isPending} onClick={() => buyBadge.mutate()}>
                {buyBadge.isPending ? "Создаём счёт..." : "Купить за 3000₽"}
              </BigCTA>
              <div style={{ color: "var(--muted)", fontSize: 12 }}>
                Оплата проходит через Telegram invoice. После оплаты статус обновится автоматически.
              </div>
            </div>
          )}
        </div>
      </Card>
    </SafeArea>
  );
}

function ProgressCard({
  label,
  current,
  total,
  hint
}: {
  label: string;
  current: number;
  total: number;
  hint: string;
}): JSX.Element {
  const percent = Math.min(100, Math.round((current / total) * 100));
  return (
    <div style={{ border: "1px solid var(--border)", borderRadius: 10, padding: "10px 12px", background: "var(--card)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6, alignItems: "center" }}>
        <div style={{ fontWeight: 600 }}>{label}</div>
        <div style={{ color: "var(--muted)", fontSize: 12 }}>
          {current} / {total}
        </div>
      </div>
      <ProgressBar value={percent} />
      <div style={{ color: "var(--muted)", fontSize: 12, marginTop: 4 }}>{hint}</div>
    </div>
  );
}

function Badge(): JSX.Element {
  return (
    <div
      style={{
        width: 40,
        height: 40,
        borderRadius: 12,
        background: "linear-gradient(135deg, #1d9bf0, #63c6ff)",
        display: "grid",
        placeItems: "center",
        color: "#fff",
        fontWeight: 800
      }}
    >
      ✓
    </div>
  );
}

