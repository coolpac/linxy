"use client";

import { useEffect } from "react";
import { useTelegram } from "./useTelegram";

export type UseMainButtonProps = {
  text: string;
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
  color?: string;
};

/**
 * Controls the Telegram WebApp MainButton lifecycle.
 */
export function useMainButton({
  text,
  onClick,
  disabled = false,
  loading = false,
  color
}: UseMainButtonProps): void {
  const { tg, isReady } = useTelegram();

  useEffect(() => {
    if (!tg || !isReady) return;

    const btn = tg.MainButton;
    btn.setText(text);
    // Always show the button; we can disable it visually but keep it visible.
    btn.show();
    if (color) {
      btn.setParams({ color });
    }

    if (disabled) {
      btn.disable();
    } else {
      btn.enable();
    }

    if (loading) {
      btn.showProgress();
    } else {
      btn.hideProgress();
    }

    const handleClick = (): void => {
      if (!disabled) onClick();
    };

    btn.onClick(handleClick);

    return () => {
      btn.hideProgress();
      btn.offClick(handleClick);
      btn.hide();
    };
  }, [tg, isReady, text, color, disabled, loading, onClick]);
}



