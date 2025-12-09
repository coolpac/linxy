"use client";

import React, { useEffect, useMemo, useState } from "react";

type TgMainButton = {
  show: () => void;
  hide: () => void;
  onClick: (cb: () => void) => void;
  offClick: (cb: () => void) => void;
  setText: (text: string) => void;
  setParams?: (params: { color?: string; text_color?: string }) => void;
  showProgress?: () => void;
  hideProgress?: () => void;
  disable?: () => void;
  enable?: () => void;
};

type BigCTAProps = {
  children: React.ReactNode;
  disabled?: boolean;
  loading?: boolean;
  onClick?: () => void;
};

function isTextChild(children: React.ReactNode): children is string {
  return typeof children === "string";
}

export function BigCTA({ children, disabled = false, loading = false, onClick }: BigCTAProps): JSX.Element {
  const [mainButton, setMainButton] = useState<TgMainButton | null>(null);
  const [colorScheme, setColorScheme] = useState<"light" | "dark">("light");
  const [checked, setChecked] = useState(false);

  const label = useMemo(() => (isTextChild(children) ? children : ""), [children]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const tg = window.Telegram?.WebApp;
    if (tg) {
      setMainButton(tg.MainButton as TgMainButton);
      setColorScheme((tg.colorScheme as "light" | "dark") ?? "light");
    }
    setChecked(true);
  }, []);

  useEffect(() => {
    if (!mainButton || !label) return;

    const tg = window.Telegram?.WebApp;
    const buttonColor = tg?.themeParams?.button_color ?? (colorScheme === "dark" ? "#2481e8" : "#1c8adb");
    const buttonTextColor = tg?.themeParams?.button_text_color ?? "#ffffff";

    const handler = (): void => {
      if (!disabled) onClick?.();
    };

    mainButton.setText(label);
    mainButton.setParams?.({ color: buttonColor, text_color: buttonTextColor });
    mainButton.show();

    if (disabled) {
      mainButton.disable?.();
    } else {
      mainButton.enable?.();
    }

    if (loading) {
      mainButton.showProgress?.();
    } else {
      mainButton.hideProgress?.();
    }

    mainButton.onClick(handler);
    return () => {
      mainButton.offClick(handler);
      mainButton.hideProgress?.();
      mainButton.hide();
    };
  }, [mainButton, label, disabled, loading, onClick, colorScheme]);

  if (mainButton) return null;
  if (!checked) return <></>;

  const isDark = colorScheme === "dark";
  const fallbackBg = isDark ? "rgba(22,24,31,0.9)" : "rgba(255,255,255,0.92)";
  const fallbackText = isDark ? "#f8fafc" : "#0f1115";
  const primary = isDark ? "#2481e8" : "#1c8adb";

  return (
    <div
      style={{
        position: "fixed",
        left: 0,
        right: 0,
        bottom: 0,
        background: fallbackBg,
        backdropFilter: "saturate(140%) blur(10px)",
        boxShadow: "0 -1px 0 var(--border), 0 -8px 24px rgba(0,0,0,.12)"
      }}
    >
      <div style={{ padding: 12, maxWidth: 420, margin: "0 auto" }}>
        <button
          type="button"
          onClick={onClick}
          disabled={disabled}
          style={{
            width: "100%",
            height: 56,
            borderRadius: "var(--radius)",
            background: disabled ? "rgba(226,232,240,0.9)" : primary,
            color: disabled ? "#A0A6B1" : fallbackText,
            fontSize: 17,
            fontWeight: 600,
            border: "none",
            cursor: disabled ? "not-allowed" : "pointer"
          }}
        >
          {children}
        </button>
      </div>
    </div>
  );
}



