"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { useQuery } from "@tanstack/react-query";

import { Card, SafeArea, SectionTitle } from "@linxy/ui";
import { useTelegram } from "@/hooks/useTelegram";

type Period = "7d" | "30d" | "90d" | "all";

type Summary = {
  ok: true;
  plan: "PRO" | "PREMIUM";
  period: {
    requested: Period;
    effective: Period;
    start: string | null;
    end: string;
    limited: boolean;
  };
  metrics: {
    views: number;
    uniqueVisitors: number;
    ctaClicks: number;
    bookings: number;
    conversion: number;
  };
  timeline: Array<{ date: string; views: number; ctaClicks: number; bookings: number }>;
  funnel: { views: number; ctaClicks: number; bookings: number; conversion: number };
  topServices: Array<{ id: string; title: string; views: number; bookings: number }>;
  geography: Array<{ locale: string; count: number }>;
};

const periodOptions: Array<{ value: Period; label: string }> = [
  { value: "7d", label: "7 дней" },
  { value: "30d", label: "30 дней" },
  { value: "90d", label: "90 дней" },
  { value: "all", label: "Всё время" }
];

export default function AnalyticsPage(): JSX.Element {
  const { initData, isReady } = useTelegram();
  const [period, setPeriod] = useState<Period>("7d");

  const { data, isLoading, isError, refetch, isFetching } = useQuery<Summary>({
    queryKey: ["analytics-summary", period],
    enabled: isReady && Boolean(initData),
    queryFn: async () => {
      const res = await fetch(`/api/analytics/summary?period=${period}`, {
        headers: { "x-telegram-init-data": initData }
      });
      if (!res.ok) throw new Error("failed");
      return res.json();
    }
  });

  const timeline = useMemo(() => data?.timeline ?? [], [data]);
  const metrics = data?.metrics;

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
        <GlassHero loading />
        <div style={{ display: "grid", gap: 12, marginTop: 12 }}>
          <GlassMetricsSkeleton />
          <GlassCard>
            <div style={{ color: "var(--muted)" }}>Загружаем метрики...</div>
          </GlassCard>
        </div>
      </SafeArea>
    );
  }

  if (isError || !data) {
    return (
      <SafeArea>
        <SectionTitle>Аналитика</SectionTitle>
        <Card padded>
          <div style={{ color: "var(--danger)" }}>Не удалось загрузить аналитику.</div>
          <button type="button" onClick={() => refetch()} style={buttonStyle()}>
            Повторить
          </button>
        </Card>
      </SafeArea>
    );
  }

  return (
    <SafeArea>
      <GlassHero
        plan={data.plan}
        effectivePeriod={periodLabel(data.period.effective)}
        limited={data.period.limited}
        endDate={data.period.end}
      />

      <div style={{ display: "flex", gap: 8, overflowX: "auto", padding: "0 2px 10px" }}>
        {periodOptions.map((option) => (
          <GlassPill key={option.value} active={option.value === period} onClick={() => setPeriod(option.value)}>
            {option.label}
          </GlassPill>
        ))}
      </div>

      {data.period.limited ? (
        <GlassCard
          style={{
            border: "1px solid rgba(255,184,0,0.35)",
            background: "linear-gradient(135deg, rgba(255,184,0,0.12), rgba(255,184,0,0.04))"
          }}
        >
          <div style={{ fontWeight: 700, marginBottom: 4, color: "#b45309" }}>Доступно в Premium</div>
          <div style={{ color: "var(--muted)" }}>
            Для Pro доступен только период 7 дней. Обновите тариф, чтобы смотреть длинные периоды.
          </div>
        </GlassCard>
      ) : null}

      <div style={{ display: "grid", gap: 12, marginTop: 12 }}>
        <MetricsGrid metrics={metrics} refreshing={isFetching} />

        <GlassCard>
          <SectionHeader
            title="Визиты по дням"
            hint={periodLabel(data.period.effective)}
            badge={isFetching ? "Обновляем..." : undefined}
          />
          <LineChart data={timeline} />
        </GlassCard>

        <GlassCard>
          <SectionHeader title="Воронка" hint="Путь от визита до записи" />
          <Funnel
            views={metrics.views}
            cta={metrics.ctaClicks}
            bookings={metrics.bookings}
            conversion={metrics.conversion}
          />
        </GlassCard>

        <GlassCard>
          <SectionHeader title="Популярные услуги" hint="Просмотры и бронирования" />
          {data.topServices.length === 0 ? (
            <div style={{ color: "var(--muted)" }}>Недостаточно данных.</div>
          ) : (
            <div style={{ display: "grid", gap: 8 }}>
              {data.topServices.map((service) => (
                <div
                  key={service.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    padding: "10px 12px",
                    borderRadius: 12,
                    border: "1px solid var(--border)",
                    background: "linear-gradient(180deg, rgba(255,255,255,0.04), rgba(255,255,255,0))",
                    boxShadow: "0 10px 24px rgba(0,0,0,0.12)"
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700 }}>{service.title}</div>
                    <div style={{ color: "var(--muted)", fontSize: 12 }}>
                      Просмотры: {service.views} · Бронирования: {service.bookings}
                    </div>
                  </div>
                  <div style={{ fontWeight: 700 }}>{service.views + service.bookings}</div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>

        <GlassCard>
          <SectionHeader title="География" hint="Язык/локаль посетителей" />
          {data.geography.length === 0 ? (
            <div style={{ color: "var(--muted)" }}>Пока нет данных о языке посетителей.</div>
          ) : (
            <div style={{ display: "grid", gap: 8 }}>
              {data.geography.map((item) => (
                <div
                  key={item.locale}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    padding: "10px 12px",
                    borderRadius: 12,
                    border: "1px solid var(--border)",
                    background: "linear-gradient(180deg, rgba(255,255,255,0.04), rgba(255,255,255,0))"
                  }}
                >
                  <span style={{ fontWeight: 600 }}>{item.locale}</span>
                  <span style={{ color: "var(--muted)" }}>{item.count}</span>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>
    </SafeArea>
  );
}

function MetricsGrid({
  metrics,
  refreshing
}: {
  metrics?: Summary["metrics"];
  refreshing: boolean;
}): JSX.Element {
  const items = [
    { label: "Просмотры", value: metrics?.views ?? 0, accent: "linear-gradient(135deg, rgba(99,102,241,0.28), rgba(14,165,233,0.26))" },
    { label: "Уникальные", value: metrics?.uniqueVisitors ?? 0, accent: "linear-gradient(135deg, rgba(34,197,94,0.26), rgba(52,211,153,0.24))" },
    { label: "Клики по CTA", value: metrics?.ctaClicks ?? 0, accent: "linear-gradient(135deg, rgba(251,146,60,0.26), rgba(249,115,22,0.24))" },
    { label: "Записи", value: metrics?.bookings ?? 0, accent: "linear-gradient(135deg, rgba(56,189,248,0.26), rgba(59,130,246,0.24))" },
    {
      label: "Конверсия",
      value: metrics ? `${(metrics.conversion * 100).toFixed(1)}%` : "0%",
      accent: "linear-gradient(135deg, rgba(139,92,246,0.26), rgba(236,72,153,0.22))"
    }
  ];

  return (
    <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))" }}>
      {items.map((item) => (
        <GlassStat key={item.label} label={item.label} value={item.value} accent={item.accent} refreshing={refreshing} />
      ))}
    </div>
  );
}

function GlassStat({
  label,
  value,
  accent,
  refreshing
}: {
  label: string;
  value: number | string;
  accent: string;
  refreshing: boolean;
}): JSX.Element {
  return (
    <div
      style={{
        padding: 14,
        borderRadius: 14,
        background: accent,
        color: "#f8fafc",
        boxShadow: "0 16px 34px rgba(0,0,0,0.24)",
        border: "1px solid rgba(255,255,255,0.16)",
        backdropFilter: "blur(16px) saturate(140%)",
        WebkitBackdropFilter: "blur(16px) saturate(140%)",
        display: "grid",
        gap: 6
      }}
    >
      <div style={{ fontSize: 12, letterSpacing: ".06em", textTransform: "uppercase", opacity: 0.92 }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 800 }}>
        {refreshing ? <span style={{ opacity: 0.7 }}>Обновляем…</span> : value}
      </div>
    </div>
  );
}

function LineChart({ data }: { data: Summary["timeline"] }): JSX.Element {
  if (data.length === 0) {
    return <div style={{ color: "var(--muted)" }}>Данных пока нет.</div>;
  }

  const maxValue = Math.max(...data.map((d) => d.views), 1);
  const points = data.map((d, idx) => {
    const x = (idx / Math.max(data.length - 1, 1)) * 100;
    const y = 100 - (d.views / maxValue) * 100;
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  });

  const areaPoints = [`0,100`, ...points, `100,100`].join(" ");

  return (
    <div style={{ width: "100%", height: 190 }}>
      <svg width="100%" height="190" viewBox="0 0 100 110" preserveAspectRatio="none">
        <defs>
          <linearGradient id="lineGradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.35" />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polyline
          points={areaPoints}
          fill="url(#lineGradient)"
          stroke="none"
          opacity="0.8"
          transform="translate(0,5)"
        />
        <polyline
          points={points.join(" ")}
          fill="none"
          stroke="var(--primary)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          transform="translate(0,5)"
        />
      </svg>
      <div style={{ display: "flex", justifyContent: "space-between", color: "var(--muted)", fontSize: 11, marginTop: -6 }}>
        <span>{formatDateShort(data[0]?.date)}</span>
        <span>{formatDateShort(data[data.length - 1]?.date)}</span>
      </div>
    </div>
  );
}

function Funnel({
  views,
  cta,
  bookings,
  conversion
}: {
  views: number;
  cta: number;
  bookings: number;
  conversion: number;
}): JSX.Element {
  const steps = [
    { label: "Визиты", value: views },
    { label: "Клики по CTA", value: cta },
    { label: "Записи", value: bookings }
  ];

  return (
    <div style={{ display: "grid", gap: 10 }}>
      <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))" }}>
        {steps.map((step, idx) => (
          <div
            key={step.label}
            style={{
              padding: "12px 14px",
              borderRadius: 14,
              border: "1px solid rgba(255,255,255,0.12)",
              background: "linear-gradient(180deg, rgba(255,255,255,0.08), rgba(255,255,255,0.02))",
              boxShadow: "0 12px 28px rgba(0,0,0,0.16)",
              opacity: Math.max(0.35, 1 - idx * 0.1),
              backdropFilter: "blur(12px) saturate(130%)",
              WebkitBackdropFilter: "blur(12px) saturate(130%)"
            }}
          >
            <div style={{ color: "var(--muted)", fontSize: 12 }}>{step.label}</div>
            <div style={{ fontSize: 22, fontWeight: 800 }}>{step.value}</div>
          </div>
        ))}
      </div>
      <div style={{ color: "var(--muted)", fontWeight: 600 }}>
        Конверсия визит → запись: {(conversion * 100).toFixed(1)}%
      </div>
    </div>
  );
}

function GlassHero({
  plan,
  effectivePeriod,
  limited,
  endDate,
  loading = false
}: {
  plan?: Summary["plan"];
  effectivePeriod?: string;
  limited?: boolean;
  endDate?: string;
  loading?: boolean;
}): JSX.Element {
  return (
    <div
      style={{
        padding: 16,
        borderRadius: 18,
        background: "linear-gradient(135deg, #0b1224, #111827 55%, #1e293b)",
        color: "#e5e7eb",
        boxShadow: "0 18px 40px rgba(0,0,0,0.28)",
        position: "relative",
        overflow: "hidden",
        isolation: "isolate"
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: "-20% -20% auto auto",
          width: "60%",
          aspectRatio: "1 / 1",
          background: "radial-gradient(circle, rgba(99,102,241,0.22), transparent 55%)",
          filter: "blur(12px)"
        }}
      />
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start" }}>
        <div style={{ display: "grid", gap: 8 }}>
          <div style={{ color: "#a5b4fc", letterSpacing: ".08em", textTransform: "uppercase", fontSize: 12 }}>Аналитика</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: "#fff" }}>
            {loading ? "Загружаем…" : "Рост вашего лендинга"}
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <Tag tone="primary">{effectivePeriod ?? "—"}</Tag>
            <Tag tone="muted">{endDate ? `до ${formatDateShort(endDate)}` : "период активен"}</Tag>
            {limited ? <Tag tone="warning">7 дней • Pro</Tag> : <Tag tone="success">{plan ?? "—"} план</Tag>}
          </div>
        </div>
        <div
          style={{
            padding: "10px 12px",
            borderRadius: 14,
            background: "rgba(255,255,255,0.06)",
            border: "1px solid rgba(255,255,255,0.1)",
            minWidth: 120,
            textAlign: "right",
            color: "#cbd5e1"
          }}
        >
          <div style={{ fontSize: 12, textTransform: "uppercase", letterSpacing: ".08em", color: "#93c5fd" }}>План</div>
          <div style={{ fontWeight: 700, color: "#fff" }}>{plan ?? "—"}</div>
          <div style={{ fontSize: 13, opacity: 0.9 }}>{effectivePeriod ?? ""}</div>
        </div>
      </div>
    </div>
  );
}

function GlassCard({ children, style }: { children: React.ReactNode; style?: CSSProperties }): JSX.Element {
  return (
    <div
      style={{
        borderRadius: 16,
        padding: 14,
        background: "linear-gradient(145deg, rgba(255,255,255,0.08), rgba(255,255,255,0.02))",
        border: "1px solid rgba(255,255,255,0.12)",
        boxShadow: "0 14px 32px rgba(0,0,0,0.18)",
        backdropFilter: "blur(14px) saturate(140%)",
        WebkitBackdropFilter: "blur(14px) saturate(140%)",
        ...style
      }}
    >
      {children}
    </div>
  );
}

function SectionHeader({ title, hint, badge }: { title: string; hint?: string; badge?: string }): JSX.Element {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
      <div style={{ fontWeight: 800, fontSize: 16 }}>{title}</div>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        {hint ? <span style={{ color: "var(--muted)", fontSize: 12 }}>{hint}</span> : null}
        {badge ? <Tag tone="primary">{badge}</Tag> : null}
      </div>
    </div>
  );
}

function Tag({ children, tone }: { children: React.ReactNode; tone: "primary" | "muted" | "success" | "warning" }): JSX.Element {
  const palette =
    tone === "primary"
      ? { bg: "rgba(59,130,246,0.16)", color: "#93c5fd" }
      : tone === "success"
        ? { bg: "rgba(34,197,94,0.16)", color: "#bbf7d0" }
        : tone === "warning"
          ? { bg: "rgba(251,191,36,0.18)", color: "#fef3c7" }
          : { bg: "rgba(148,163,184,0.14)", color: "#cbd5e1" };

  return (
    <span
      style={{
        padding: "6px 10px",
        borderRadius: 999,
        background: palette.bg,
        color: palette.color,
        fontSize: 12,
        fontWeight: 700,
        border: "1px solid rgba(255,255,255,0.08)"
      }}
    >
      {children}
    </span>
  );
}

function GlassPill({ active, children, onClick }: { active: boolean; children: React.ReactNode; onClick: () => void }): JSX.Element {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        padding: "9px 13px",
        borderRadius: 999,
        border: active ? "1px solid rgba(93, 166, 255, 0.6)" : "1px solid rgba(255,255,255,0.14)",
        background: active
          ? "linear-gradient(135deg, rgba(59,130,246,0.22), rgba(14,165,233,0.18))"
          : "rgba(255,255,255,0.04)",
        color: "#e5e7eb",
        cursor: "pointer",
        minWidth: 90,
        fontWeight: active ? 800 : 600,
        boxShadow: active ? "0 10px 24px rgba(59,130,246,0.25)" : "0 6px 16px rgba(0,0,0,0.12)",
        backdropFilter: "blur(12px) saturate(140%)",
        WebkitBackdropFilter: "blur(12px) saturate(140%)"
      }}
    >
      {children}
    </button>
  );
}

function GlassMetricsSkeleton(): JSX.Element {
  return (
    <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))" }}>
      {Array.from({ length: 5 }).map((_, idx) => (
        <div
          key={idx}
          style={{
            height: 92,
            borderRadius: 14,
            background: "linear-gradient(90deg, rgba(255,255,255,0.06), rgba(255,255,255,0.12), rgba(255,255,255,0.06))",
            animation: "pulse 1.4s ease-in-out infinite",
            border: "1px solid rgba(255,255,255,0.08)"
          }}
        />
      ))}
    </div>
  );
}

function buttonStyle(): CSSProperties {
  return {
    marginTop: 10,
    padding: "10px 12px",
    borderRadius: 12,
    border: "1px solid var(--border)",
    background: "var(--card)",
    color: "var(--text)",
    cursor: "pointer"
  };
}

function periodLabel(period: Period): string {
  switch (period) {
    case "7d":
      return "7 дней";
    case "30d":
      return "30 дней";
    case "90d":
      return "90 дней";
    default:
      return "Всё время";
  }
}

function formatDateShort(date?: string): string {
  if (!date) return "";
  const [year, month, day] = date.split("-");
  return `${day}.${month}.${year.slice(2)}`;
}



