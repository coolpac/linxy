"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";

import { BigCTA, Card, SafeArea, SectionTitle } from "@linxy/ui";
import { useTelegram } from "@/hooks/useTelegram";

type Status =
  | { ok: true; hasBrandRemoved: boolean; included: boolean; plan: "PRO" | "PREMIUM" }
  | { message: string };

export default function BrandingPage(): JSX.Element {
  const { initData, isReady } = useTelegram();
  const [info, setInfo] = useState<string | null>(null);

  const { data, isLoading, isError } = useQuery<Status>({
    queryKey: ["branding-status"],
    enabled: isReady && Boolean(initData),
    queryFn: async () => {
      const res = await fetch("/api/branding/status", {
        headers: { "x-telegram-init-data": initData }
      });
      if (!res.ok) throw new Error("failed");
      return res.json();
    }
  });

  const buyBrandRemoval = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/payments/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-telegram-init-data": initData
        },
        body: JSON.stringify({ provider: "telegram", type: "ADDON_BRAND_REMOVAL" })
      });
      if (!res.ok) {
        const payload = (await res.json().catch(() => ({}))) as { message?: string };
        throw new Error(payload.message || "Не удалось создать платёж");
      }
      return res.json() as Promise<{ url: string; provider: "telegram" | "yookassa" }>;
    },
    onSuccess: (payload) => {
      setInfo("Откройте счёт и завершите оплату, затем вернитесь сюда.");
      const tg = typeof window !== "undefined" ? window.Telegram?.WebApp : undefined;
      if (payload.provider === "telegram" && tg?.openInvoice) {
        tg.openInvoice(payload.url);
      } else {
        window.location.href = payload.url;
      }
    },
    onError: (err) => {
      setInfo(err instanceof Error ? err.message : "Ошибка платежа");
    }
  });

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
        <SectionTitle>Брендинг</SectionTitle>
        <Card padded>
          <div style={{ color: "var(--muted)" }}>Загружаем статус брендинга...</div>
        </Card>
      </SafeArea>
    );
  }

  if (isError || !data || "ok" in data === false) {
    return (
      <SafeArea>
        <SectionTitle>Брендинг</SectionTitle>
        <Card padded>
          <div style={{ color: "var(--danger)" }}>Не удалось загрузить статус.</div>
        </Card>
      </SafeArea>
    );
  }

  if (data.hasBrandRemoved) {
    return (
      <SafeArea>
        <SectionTitle>Брендинг</SectionTitle>
        <Card padded>
          <div style={{ display: "grid", gap: 6 }}>
            <div style={{ fontWeight: 700 }}>Брендинг уже убран</div>
            <div style={{ color: "var(--muted)" }}>
              Вы можете добавить свой текст и ссылку в футер (не реализовано в макете).
            </div>
          </div>
        </Card>
      </SafeArea>
    );
  }

  return (
    <SafeArea>
      <SectionTitle>Брендинг</SectionTitle>
      <Card padded>
        <div style={{ display: "grid", gap: 10 }}>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <Crown />
            <div>
              <div style={{ fontWeight: 700 }}>Ваш бренд</div>
              <div style={{ color: "var(--muted)" }}>
                Уберите &quot;Powered by Linxy&quot; и добавьте свой футер.
              </div>
            </div>
          </div>

          {data.included ? (
            <div style={{ color: "var(--success)", fontWeight: 600 }}>
              У вас Premium — брендинг будет скрыт автоматически.
            </div>
          ) : (
            <div style={{ color: "var(--muted)" }}>
              Доступно на Premium или за 2500₽ через оплату в Telegram.
            </div>
          )}

          {info ? <div style={{ color: "var(--muted)" }}>{info}</div> : null}

          {data.included ? (
            <BigCTA disabled>Убрать брендинг (включено)</BigCTA>
          ) : (
            <BigCTA disabled={buyBrandRemoval.isPending} onClick={() => buyBrandRemoval.mutate()}>
              {buyBrandRemoval.isPending ? "Создаём счёт..." : "Купить за 2500₽"}
            </BigCTA>
          )}
        </div>
      </Card>
    </SafeArea>
  );
}

function Crown(): JSX.Element {
  return (
    <div
      style={{
        width: 36,
        height: 36,
        borderRadius: 10,
        background: "linear-gradient(135deg, #f6c342, #f59f0b)",
        display: "grid",
        placeItems: "center",
        color: "#fff",
        fontWeight: 800,
        fontSize: 18
      }}
    >
      👑
    </div>
  );
}

