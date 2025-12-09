"use client";

import React, { useEffect, useState } from "react";
import { SectionTitle } from "@linxy/ui";

type StatCardProps = {
  title: string;
  value: string;
  muted?: string;
  icon?: React.ReactNode;
  accent?: string;
};

export function StatCard({ title, value, muted, icon, accent }: StatCardProps): JSX.Element {
  const gradient = accent ?? "linear-gradient(135deg, rgba(99,102,241,0.35), rgba(14,165,233,0.3))";
  const [isDark, setIsDark] = useState<boolean | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const detect = (): boolean => {
      const attr = document.documentElement.getAttribute("data-theme");
      if (attr) return attr === "dark";
      return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
    };
    setIsDark(detect());
    const observer = new MutationObserver(() => setIsDark(detect()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);

  const lightCard = {
    background: "linear-gradient(180deg, rgba(255,255,255,0.98), rgba(245,247,250,0.95))",
    border: "1px solid rgba(15,17,21,0.06)",
    textColor: "#0f1115",
    muted: "#6b7280",
    iconBg: "rgba(0,0,0,0.04)"
  };
  const darkCard = {
    background: "var(--card)",
    border: "1px solid var(--border)",
    textColor: "#f8fafc",
    muted: "var(--muted)",
    iconBg: "rgba(255,255,255,0.18)"
  };

  const palette = isDark ? darkCard : lightCard;

  return (
    <div
      style={{
        position: "relative",
        overflow: "hidden",
        isolation: "isolate",
        color: palette.textColor,
        borderRadius: "var(--radius)",
        padding: 16,
        background: palette.background,
        border: palette.border,
        boxShadow: isDark ? "var(--shadow)" : "0 14px 28px rgba(15,17,21,0.08)",
        display: "flex",
        alignItems: "center",
        gap: 12,
        minHeight: 96
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: 6,
          background: gradient,
          opacity: 0.8,
          zIndex: 1
        }}
      />
      <div
        style={{
          position: "absolute",
          left: -24,
          top: -12,
          width: 140,
          height: 140,
          background: gradient,
          filter: "blur(24px)",
          opacity: isDark ? 0.3 : 0.22,
          zIndex: 0
        }}
      />
      {icon ? (
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 14,
            background: palette.iconBg,
            display: "grid",
            placeItems: "center",
            fontSize: 20,
            boxShadow: "inset 0 1px 0 rgba(255,255,255,0.2)",
            zIndex: 1
          }}
        >
          {icon}
        </div>
      ) : null}
      <div style={{ display: "grid", gap: 6, zIndex: 1 }}>
        <div style={{ fontSize: 12, letterSpacing: ".08em", textTransform: "uppercase", color: palette.muted }}>
          {title}
        </div>
        <div style={{ fontSize: 28, fontWeight: 800, color: palette.textColor }}>{value}</div>
        {muted ? <div style={{ fontSize: 13, color: palette.muted }}>{muted}</div> : null}
      </div>
    </div>
  );
}

export function SectionCard({
  title,
  children,
  action
}: {
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}): JSX.Element {
  return (
    <div
      style={{
        display: "grid",
        gap: 8,
        background: "rgba(255,255,255,0.06)",
        borderRadius: "var(--radius)",
        border: "1px solid rgba(255,255,255,0.12)",
        boxShadow: "0 12px 28px rgba(0,0,0,0.18)",
        padding: 14,
        backdropFilter: "blur(16px) saturate(150%)",
        WebkitBackdropFilter: "blur(16px) saturate(150%)"
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <SectionTitle>{title}</SectionTitle>
        {action ? <div style={{ fontSize: 13, color: "var(--muted)" }}>{action}</div> : null}
      </div>
      <div
        style={{
          borderRadius: "calc(var(--radius) - 4px)",
          padding: 6,
          background: "linear-gradient(145deg, rgba(255,255,255,0.08), rgba(255,255,255,0.02))",
          border: "1px solid rgba(255,255,255,0.06)"
        }}
      >
        {children}
      </div>
    </div>
  );
}



