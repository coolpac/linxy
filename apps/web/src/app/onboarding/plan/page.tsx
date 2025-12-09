"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, SafeArea, SectionTitle } from "@linxy/ui";
import { ProgressDots } from "@/components/ProgressDots";
import { useMainButton } from "@/hooks/useMainButton";
import { useOnboardingStore } from "@/store/onboarding";
import { useBackButton } from "@/hooks/useBackButton";

export default function PlanPage(): JSX.Element {
  const router = useRouter();
  const { plan, setPlan, botToken, landingInfo, templateId, initData } = useOnboardingStore();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const selected = plan ?? "PRO";

  const canSubmit = Boolean(botToken && landingInfo?.name && templateId && initData);

  const launch = async (): Promise<void> => {
    if (!canSubmit) {
      setError("Заполните предыдущие шаги");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/onboarding/launch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          initData,
          botToken,
          landingInfo,
          templateId,
          plan: selected
        })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.message ?? "Не удалось запустить онбординг");
      }
      const data = await res.json();
      router.push("/onboarding/done?bot=" + data.botUsername);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка запуска");
    } finally {
      setSubmitting(false);
    }
  };

  useMainButton({
    text: "Запустить",
    disabled: !canSubmit,
    loading: submitting,
    onClick: launch
  });

  useBackButton(() => {
    router.push("/onboarding/template");
  });

  return (
    <SafeArea>
      <SectionTitle>Шаг 5 из 5</SectionTitle>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 8,
          background: "var(--card)",
          borderRadius: 16,
          padding: 12,
          border: "1px solid var(--border)",
          marginBottom: 10
        }}
      >
        <div
          style={{
            alignSelf: "flex-start",
            padding: "6px 10px",
            borderRadius: 999,
            background: "rgba(46, 119, 255, 0.08)",
            color: "var(--primary)",
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: 0.2
          }}
        >
          Тарифы
        </div>
        <h1 style={{ fontSize: 22, margin: 0, lineHeight: "28px" }}>Выберите тариф</h1>
        <p style={{ color: "var(--muted)", margin: 0, lineHeight: "20px" }}>
          Быстрый запуск. Premium убирает брендинг и расширяет возможности — можно переключить позже.
        </p>
      </div>

      <div
        style={{
          display: "grid",
          gap: 8,
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))"
        }}
      >
        <PlanOption
          title="PRO"
          price="2 000 ₽/мес"
          bullets={[
            "Базовый шаблон",
            "До 5 услуг",
            "Базовая аналитика (7 дней)",
            "Расписание и запись",
            "Рассылка до 100 чел/мес",
            'Брендинг "Powered by Linxy"'
          ]}
          footer="Тест ниши и первые продажи"
          active={selected === "PRO"}
          onSelect={() => setPlan("PRO")}
        />
        <PlanOption
          title="PREMIUM"
          price="5 000 ₽/мес"
          bullets={[
            "Все шаблоны",
            "Безлимит услуг",
            "Аналитика 365 дней",
            "Расширенные рассылки",
            "Без брендинга",
            "Приоритетная поддержка",
            "Редакторы (до 3)"
          ]}
          badge="Рекомендуем"
          footer="3 дня бесплатно. Для стабильных продаж и команды"
          active={selected === "PREMIUM"}
          onSelect={() => setPlan("PREMIUM")}
        />
        <button
          type="button"
          onClick={() => setPlan("PREMIUM")}
          aria-pressed={selected === "PREMIUM"}
          style={{
            width: "100%",
            border: "none",
            background: "linear-gradient(135deg, #1c8adb, #9333ea)",
            color: "#fff",
            borderRadius: 14,
            padding: 14,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            cursor: "pointer",
            boxShadow: "0 10px 30px rgba(0,0,0,0.14)"
          }}
        >
          <div style={{ textAlign: "left" }}>
            <div style={{ fontWeight: 800, marginBottom: 2 }}>Попробовать Premium</div>
            <div style={{ fontSize: 13 }}>3 дня бесплатно, оплата после выбора тарифа</div>
          </div>
          <div
            style={{
              padding: "6px 10px",
              borderRadius: 999,
              background: "rgba(255,255,255,0.18)",
              fontSize: 12,
              fontWeight: 700
            }}
          >
            Выбрать Premium
          </div>
        </button>
      </div>

      {error ? <div style={{ color: "var(--danger)", marginTop: 12 }}>{error}</div> : null}

      <div style={{ marginTop: 20, display: "flex", justifyContent: "center" }}>
        <ProgressDots current={5} />
      </div>
    </SafeArea>
  );
}

function PlanOption({
  title,
  price,
  bullets,
  footer,
  badge,
  active,
  onSelect
}: {
  title: string;
  price: string;
  bullets: string[];
  footer?: string;
  badge?: string;
  active: boolean;
  onSelect: () => void;
}): JSX.Element {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={active}
      style={{
        textAlign: "left",
        padding: 12,
        borderRadius: 14,
        border: active ? `2px solid var(--primary)` : `1px solid var(--border)`,
        background: active ? "linear-gradient(145deg, #f8fbff, #f5f1ff)" : "var(--card)",
        boxShadow: active ? "0 8px 22px rgba(0,0,0,0.08)" : "var(--shadow)",
        cursor: "pointer",
        width: "100%",
        display: "grid",
        gap: 8
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <div>
          <div style={{ fontSize: 18, fontWeight: 800 }}>{title}</div>
          <div style={{ color: "var(--muted)", fontWeight: 700, marginTop: 2 }}>{price}</div>
        </div>
        {badge ? (
          <span
            style={{
              padding: "6px 10px",
              borderRadius: 12,
              background: "var(--primary)",
              color: "#fff",
              fontSize: 12,
              fontWeight: 700
            }}
          >
            {badge}
          </span>
        ) : null}
      </div>
      <ul
        style={{
          margin: "4px 0 0",
          paddingLeft: 16,
          color: "var(--muted)",
          lineHeight: "20px",
          fontSize: 14,
          display: "grid",
          gap: 4
        }}
      >
        {bullets.map((b) => (
          <li key={b}>{b}</li>
        ))}
      </ul>
      {footer ? (
        <div style={{ color: "var(--muted)", fontSize: 13, lineHeight: "18px" }}>{footer}</div>
      ) : null}
    </button>
  );
}



