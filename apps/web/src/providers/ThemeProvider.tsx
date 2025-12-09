"use client";

import React, { useEffect } from "react";
import { useTelegram } from "../hooks/useTelegram";

const lightFallback = {
  bg: "#f4f5f7",
  card: "#ffffff",
  text: "#0f1115",
  muted: "#6b7280",
  border: "rgba(15,17,21,0.08)",
  primary: "#1c8adb",
  danger: "#ef4444",
  success: "#16a34a"
};

const darkFallback = {
  bg: "#0f1115",
  card: "#161920",
  text: "#e5e7eb",
  muted: "#9ca3af",
  border: "rgba(255,255,255,0.08)",
  primary: "#4db3ff",
  danger: "#f87171",
  success: "#22c55e"
};

type ThemeProviderProps = {
  children: React.ReactNode;
};

/**
 * Applies Telegram WebApp theme parameters to CSS variables.
 * Also toggles data-theme="dark|light" on body for styling hooks.
 */
export function ThemeProvider({ children }: ThemeProviderProps): JSX.Element {
  const { colorScheme, themeParams } = useTelegram();

  useEffect(() => {
    if (typeof document === "undefined") return;
    const target = document.body;
    const isDark = colorScheme === "dark";
    target.setAttribute("data-theme", isDark ? "dark" : "light");

    const palette = isDark ? darkFallback : lightFallback;

    const map: Record<string, string | undefined> = {
      "--bg": themeParams?.bg_color ?? palette.bg,
      "--card": themeParams?.secondary_bg_color ?? palette.card,
      "--text": themeParams?.text_color ?? palette.text,
      "--muted": themeParams?.hint_color ?? palette.muted,
      "--border": themeParams?.section_separator_color ?? palette.border,
      "--primary": themeParams?.button_color ?? palette.primary,
      "--danger": palette.danger,
      "--success": palette.success,
      "--shadow": isDark ? "0 8px 32px rgba(0,0,0,0.35)" : "0 8px 24px rgba(0,0,0,0.08)",
      "--radius": "16px"
    };

    Object.entries(map).forEach(([key, value]) => {
      if (value) target.style.setProperty(key, value);
    });
  }, [colorScheme, themeParams]);

  return <>{children}</>;
}



