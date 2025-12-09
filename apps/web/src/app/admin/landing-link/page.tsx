"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import QRCode from "qrcode";
import { Card, SafeArea, SectionTitle } from "@linxy/ui";
import { useTelegram } from "@/hooks/useTelegram";

type LinkStats = {
  slug: string;
  botUsername: string;
  links: { https: string; telegram: string };
  stats: {
    viewsTotal: number;
    views7d: number;
    uniqueTotal: number;
    unique7d: number;
    bookingsTotal: number;
    bookings7d: number;
    conversion: number;
  };
};

function copy(text: string): void {
  if (typeof navigator !== "undefined" && navigator.clipboard) {
    navigator.clipboard.writeText(text).catch(() => {});
  }
}

export default function LandingLinkPage(): JSX.Element {
  const { initData, isReady } = useTelegram();
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const { data, isLoading, isError } = useQuery<{ ok: true } & LinkStats>({
    queryKey: ["landing-link"],
    queryFn: async () => {
      const res = await fetch("/api/landing/link-stats", {
        headers: { "x-telegram-init-data": initData }
      });
      if (!res.ok) {
        throw new Error("failed");
      }
      return res.json();
    },
    enabled: isReady && Boolean(initData)
  });

  useEffect(() => {
    if (!data?.links.https) return;
    QRCode.toDataURL(data.links.https, { margin: 1, width: 240 })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(null));
  }, [data]);

  const stats = useMemo(
    () => ({
      viewsTotal: data?.stats.viewsTotal ?? 0,
      views7d: data?.stats.views7d ?? 0,
      uniqueTotal: data?.stats.uniqueTotal ?? 0,
      unique7d: data?.stats.unique7d ?? 0,
      bookingsTotal: data?.stats.bookingsTotal ?? 0,
      bookings7d: data?.stats.bookings7d ?? 0,
      conversion: data?.stats.conversion ?? 0
    }),
    [data]
  );

  if (!isReady || isLoading) {
    return (
      <SafeArea>
        <Card padded>
          <div style={{ color: "var(--muted)" }}>Загружаем ссылки...</div>
        </Card>
      </SafeArea>
    );
  }

  if (isError || !data) {
    return (
      <SafeArea>
        <Card padded>
          <div style={{ color: "var(--danger)" }}>Не удалось загрузить данные. Попробуйте позже.</div>
        </Card>
      </SafeArea>
    );
  }

  return (
    <SafeArea>
      <Hero title="Ссылка на ваш лендинг" subtitle={`@${data.botUsername}`} slug={data.slug} />

      <GlassCard>
        <SectionTitle>Ссылки</SectionTitle>
        <div style={{ display: "grid", gap: 10 }}>
          <LinkRow label="HTTPS" value={data.links.https} onCopy={() => handleCopy(data.links.https)} />
          <LinkRow label="Telegram" value={data.links.telegram} onCopy={() => handleCopy(data.links.telegram)} />
          {copied ? <span style={{ color: "var(--success)", fontSize: 12 }}>Скопировано: {copied}</span> : null}
        </div>
      </GlassCard>

      <GlassCard>
        <SectionTitle>Статистика</SectionTitle>
        <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))" }}>
          <Stat label="Всего переходов" value={stats.viewsTotal} />
          <Stat label="За 7 дней" value={stats.views7d} />
          <Stat label="Уникальные" value={stats.uniqueTotal} />
          <Stat label="Уникальные 7д" value={stats.unique7d} />
          <Stat label="Бронирования" value={stats.bookingsTotal} />
          <Stat label="Бронь 7д" value={stats.bookings7d} />
          <Stat label="Конверсия" value={`${(stats.conversion * 100).toFixed(1)}%`} />
        </div>
      </GlassCard>

      <GlassCard>
        <SectionTitle>QR-код</SectionTitle>
        {qrDataUrl ? (
          <div style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qrDataUrl}
              alt="QR code"
              width={160}
              height={160}
              style={{ borderRadius: 12, border: "1px solid var(--border)", background: "#fff" }}
            />
            <div style={{ display: "grid", gap: 10 }}>
              <div style={{ color: "var(--muted)" }}>Сканируйте камерой, чтобы открыть лендинг.</div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button type="button" onClick={() => handleCopy(data.links.https)} style={ghostButton()}>
                  Копировать ссылку
                </button>
                <a href={qrDataUrl} download={`linxy-${data.slug}-qr.png`} style={{ ...ghostButton(), display: "inline-block" }}>
                  Скачать QR
                </a>
              </div>
            </div>
          </div>
        ) : (
          <div style={{ color: "var(--muted)" }}>Не удалось сгенерировать QR.</div>
        )}
      </GlassCard>
    </SafeArea>
  );
}

function LinkRow({ label, value, onCopy }: { label: string; value: string; onCopy: () => void }): JSX.Element {
  return (
    <div
      style={{
        display: "flex",
        gap: 10,
        alignItems: "center",
        padding: 12,
        borderRadius: 12,
        border: "1px solid var(--border)",
        background: "linear-gradient(145deg, rgba(255,255,255,0.08), rgba(255,255,255,0.02))",
        boxShadow: "0 10px 22px rgba(0,0,0,0.12)",
        flexWrap: "nowrap",
        minWidth: 0
      }}
    >
      <div style={{ minWidth: 80, color: "var(--muted)", fontSize: 12, letterSpacing: ".04em", textTransform: "uppercase" }}>{label}</div>
      <div
        style={{
          flex: 1,
          minWidth: 0,
          fontWeight: 700,
          lineHeight: 1.3,
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
          color: "var(--text)",
          fontFamily: "SFMono-Regular, ui-monospace, Menlo, Monaco, Consolas, 'Courier New', monospace"
        }}
        title={value}
      >
        {value}
      </div>
      <button type="button" onClick={onCopy} style={{ ...ghostButton(), whiteSpace: "nowrap", flexShrink: 0 }}>
        Копировать
      </button>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }): JSX.Element {
  return (
    <div
      style={{
        padding: 12,
        borderRadius: 12,
        border: "1px solid var(--border)",
        background: "linear-gradient(145deg, rgba(255,255,255,0.04), rgba(255,255,255,0.01))",
        boxShadow: "0 10px 24px rgba(0,0,0,0.12)",
        minWidth: 0
      }}
    >
      <div
        style={{
          color: "var(--muted)",
          fontSize: 12,
          letterSpacing: ".04em",
          textTransform: "uppercase",
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis"
        }}
        title={label}
      >
        {label}
      </div>
      <div style={{ fontWeight: 800, fontSize: 20, marginTop: 4, overflowWrap: "anywhere" }}>{value}</div>
    </div>
  );
}

function Hero({ title, subtitle, slug }: { title: string; subtitle: string; slug: string }): JSX.Element {
  return (
    <div
      style={{
        padding: 16,
        borderRadius: 18,
        background: "linear-gradient(145deg, #0b1224, #0f172a 55%, #111827)",
        color: "#e5e7eb",
        boxShadow: "0 18px 40px rgba(0,0,0,0.24)",
        border: "1px solid rgba(255,255,255,0.08)",
        marginBottom: 14,
        overflow: "hidden"
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
        <div style={{ display: "grid", gap: 6 }}>
          <div style={{ color: "#a5b4fc", letterSpacing: ".08em", textTransform: "uppercase", fontSize: 12 }}>Лендинг</div>
          <div
            style={{
              fontSize: 24,
              fontWeight: 800,
              color: "#fff",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              maxWidth: "100%"
            }}
            title={title}
          >
            {title}
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <Tag tone="muted">@{slug}</Tag>
            <Tag tone="primary">{subtitle}</Tag>
          </div>
        </div>
      </div>
    </div>
  );
}

function Tag({ children, tone }: { children: React.ReactNode; tone: "primary" | "muted" }): JSX.Element {
  const palette =
    tone === "primary"
      ? { bg: "rgba(59,130,246,0.16)", color: "#c7d2fe" }
      : { bg: "rgba(148,163,184,0.14)", color: "#e5e7eb" };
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

function GlassCard({ children }: { children: React.ReactNode }): JSX.Element {
  return (
    <Card padded style={{ marginTop: 12, border: "1px solid var(--border)", boxShadow: "0 12px 28px rgba(0,0,0,0.16)" }}>
      {children}
    </Card>
  );
}

function ghostButton(): React.CSSProperties {
  return {
    height: 36,
    padding: "0 12px",
    borderRadius: 10,
    border: `1px solid var(--border)`,
    background: "var(--card)",
    cursor: "pointer",
    color: "var(--text)",
    fontWeight: 600
  };
}

function handleCopy(text: string): void {
  copy(text);
}



