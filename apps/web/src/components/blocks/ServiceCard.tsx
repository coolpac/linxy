"use client";

import type { CSSProperties } from "react";

type Service = {
  id: string;
  title: string;
  description?: string;
  price?: number;
  currency?: string;
  image?: string;
  duration?: number;
  ctaEnabled: boolean;
  ctaText?: string;
  ctaType: "link" | "booking" | "telegram";
  ctaUrl?: string;
};

type Props = {
  service: Service;
  hasScheduleFeature: boolean;
  onBookingClick?: (serviceId: string) => void;
};

const cardStyle: CSSProperties = {
  borderRadius: 16,
  padding: "12px 12px",
  border: "1px solid rgba(255,255,255,0.10)",
  background: "linear-gradient(135deg, rgba(255,255,255,0.07), rgba(255,255,255,0.03))",
  boxShadow: "0 18px 42px rgba(0,0,0,0.18)",
  backdropFilter: "blur(12px) saturate(150%)",
  WebkitBackdropFilter: "blur(12px) saturate(150%)",
  display: "grid",
  gap: 10
};

const ctaStyle: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: "100%",
  padding: "11px 12px",
  borderRadius: 12,
  border: "none",
  fontWeight: 800,
  cursor: "pointer",
  textDecoration: "none",
  background: "linear-gradient(135deg,#a855f7,#6366f1)",
  color: "#fff",
  boxShadow: "0 16px 32px rgba(99,102,241,0.28)"
};

export function ServiceCard({ service, hasScheduleFeature, onBookingClick }: Props): JSX.Element {
  const price = formatPrice(service.price, service.currency);

  return (
    <div style={cardStyle}>
      {service.image ? (
        <div
          style={{
            width: "100%",
            borderRadius: 12,
            overflow: "hidden",
            border: "1px solid rgba(255,255,255,0.10)",
            boxShadow: "0 14px 28px rgba(0,0,0,0.18)"
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={service.image} alt={service.title} style={{ width: "100%", display: "block" }} />
        </div>
      ) : null}

      <div style={{ display: "flex", alignItems: "center", gap: 8, justifyContent: "space-between" }}>
        <div style={{ fontWeight: 850, fontSize: 16 }}>{service.title}</div>
        {price ? <div style={{ color: "#a855f7", fontWeight: 800 }}>{price}</div> : null}
      </div>

      {service.description ? (
        <div style={{ color: "var(--muted)", fontSize: 13.5, lineHeight: 1.5 }}>{service.description}</div>
      ) : null}

      <div style={{ display: "flex", gap: 8, alignItems: "center", color: "var(--muted)", fontSize: 12 }}>
        {service.duration ? <span>{service.duration} мин</span> : null}
      </div>

      {renderCta(service, hasScheduleFeature, onBookingClick)}
    </div>
  );
}

function renderCta(
  service: Service,
  hasScheduleFeature: boolean,
  onBookingClick?: (serviceId: string) => void
): JSX.Element | null {
  if (!service.ctaEnabled || !service.ctaText) return null;

  if (service.ctaType === "booking") {
    const canBook = hasScheduleFeature;
    return (
      <button
        type="button"
        disabled={!canBook}
        onClick={canBook ? () => onBookingClick?.(service.id) : undefined}
        style={{
          ...ctaStyle,
          background: canBook ? ctaStyle.background : "var(--border)",
          color: canBook ? "#fff" : "var(--muted)",
          cursor: canBook ? "pointer" : "not-allowed"
        }}
      >
        {canBook ? service.ctaText : "Доступно в Premium"}
      </button>
    );
  }

  if (service.ctaType === "telegram" && service.ctaUrl) {
    const username = service.ctaUrl.startsWith("@") ? service.ctaUrl.slice(1) : service.ctaUrl;
    const tgUrl = service.ctaUrl.startsWith("tg://") ? service.ctaUrl : `tg://resolve?domain=${username}`;
    return (
      <a href={tgUrl} style={ctaStyle}>
        {service.ctaText}
      </a>
    );
  }

  if (service.ctaType === "link" && service.ctaUrl) {
    return (
      <a href={service.ctaUrl} target="_blank" rel="noreferrer" style={ctaStyle}>
        {service.ctaText}
      </a>
    );
  }

  return null;
}

function formatPrice(price?: number, currency?: string): string | null {
  if (typeof price !== "number") return null;
  const amount = price / 100;
  const cur = currency && currency.length === 3 ? currency.toUpperCase() : "RUB";
  try {
    return new Intl.NumberFormat("ru-RU", { style: "currency", currency: cur }).format(amount);
  } catch {
    return `${amount} ${cur}`;
  }
}


