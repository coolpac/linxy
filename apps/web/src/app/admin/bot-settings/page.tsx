"use client";

"use client";

import Link from "next/link";
import { Card, SafeArea, SectionTitle } from "@linxy/ui";

type Option = {
  title: string;
  description: string;
  href: string;
  badge?: string;
};

const OPTIONS: Option[] = [
  {
    title: "Приветствие",
    description: "Настройте первое сообщение для новых пользователей.",
    href: "/admin/bot-settings/greeting"
  },
  {
    title: "Требование подписки",
    description: "Попросите подписаться на канал перед использованием.",
    href: "/admin/bot-settings/channel",
    badge: "Антиспам"
  },
  {
    title: "Уведомления",
    description: "Настройте пуши и сообщения о заявках.",
    href: "/admin/bot-settings/notifications"
  }
];

export default function BotSettingsPage(): JSX.Element {
  return (
    <SafeArea>
      <Hero />

      <div style={{ display: "grid", gap: 12 }}>
        {OPTIONS.map((opt) => (
          <Link key={opt.href} href={opt.href} style={{ textDecoration: "none", color: "inherit" }}>
            <Card
              padded
              style={{
                cursor: "pointer",
                border: "1px solid var(--border)",
                minHeight: 88,
                display: "flex",
                alignItems: "center",
                padding: 14
              }}
            >
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr auto",
                  alignItems: "center",
                  gap: 12,
                  width: "100%"
                }}
              >
                <div style={{ display: "grid", gap: 6, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 16, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {opt.title}
                  </div>
                  <div
                    style={{
                      color: "var(--muted)",
                      fontSize: 13,
                      lineHeight: 1.35,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      display: "-webkit-box",
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: "vertical",
                      minHeight: 36
                    }}
                  >
                    {opt.description}
                  </div>
                  {opt.badge ? <Badge>{opt.badge}</Badge> : null}
                </div>
                <div
                  aria-hidden
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 14,
                    background: "linear-gradient(135deg, var(--primary), #5ac8fa)",
                    display: "grid",
                    placeItems: "center",
                    color: "#fff",
                    fontWeight: 700,
                    fontSize: 18,
                    flexShrink: 0,
                    boxShadow: "0 8px 18px rgba(0,0,0,0.18)"
                  }}
                >
                  →
                </div>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </SafeArea>
  );
}

function Hero(): JSX.Element {
  return (
    <div
      style={{
        padding: 16,
        borderRadius: 18,
        background: "linear-gradient(145deg, #0b1224, #0f172a 55%, #111827)",
        color: "#e5e7eb",
        boxShadow: "0 18px 40px rgba(0,0,0,0.24)",
        border: "1px solid rgba(255,255,255,0.08)",
        marginBottom: 14
      }}
    >
      <SectionTitle>Настройки бота</SectionTitle>
      <div style={{ fontSize: 24, fontWeight: 800, marginTop: 4 }}>Управление ботом</div>
      <div style={{ color: "#cbd5e1", fontSize: 13, marginTop: 6 }}>
        Контролируйте приветствия, подписки и уведомления, чтобы клиентский путь был плавным.
      </div>
    </div>
  );
}

function Badge({ children }: { children: React.ReactNode }): JSX.Element {
  return (
    <span
      style={{
        alignSelf: "start",
        padding: "4px 8px",
        borderRadius: 999,
        background: "rgba(59,130,246,0.16)",
        color: "#93c5fd",
        fontSize: 12,
        fontWeight: 700,
        border: "1px solid rgba(59,130,246,0.25)"
      }}
    >
      {children}
    </span>
  );
}



