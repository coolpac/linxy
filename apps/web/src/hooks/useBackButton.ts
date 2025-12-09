"use client";

import { useLayoutEffect, useRef } from "react";
import { useTelegram } from "./useTelegram";

/**
 * Надёжный контроллер Telegram BackButton:
 * - показывает кнопку при монтировании, скрывает при размонтировании;
 * - использует актуальный callback через ref;
 * - лёгкий хаптик по нажатию.
 */
export function useBackButton(callback?: () => void, enabled = true): void {
  const { tg, isReady } = useTelegram();
  const savedCallback = useRef(callback);
  const missingTgLoggedRef = useRef(false);
  const notReadyLoggedRef = useRef(false);
  const missingBackButtonLoggedRef = useRef(false);

  // держим актуальный callback без пересоздания обработчика
  useLayoutEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useLayoutEffect(() => {
    if (!tg) {
      if (!missingTgLoggedRef.current) {
        console.log("[BackButton] skip: telegram web app unavailable");
        missingTgLoggedRef.current = true;
      }
      return;
    }
    if (!isReady) {
      if (!notReadyLoggedRef.current) {
        console.log("[BackButton] skip: telegram web app not ready yet");
        notReadyLoggedRef.current = true;
      }
      return;
    }
    const backButton = tg.BackButton;
    if (!backButton) {
      if (!missingBackButtonLoggedRef.current) {
        console.warn("[BackButton] not available on this platform");
        missingBackButtonLoggedRef.current = true;
      }
      return;
    }

    if (!enabled || !savedCallback.current) {
      backButton.hide();
      console.log("[BackButton] hidden (disabled or no callback)");
      return;
    }

    const handleBackClick = (): void => {
      try {
        tg.HapticFeedback?.impactOccurred?.("light");
      } catch {
        /* ignore */
      }
      console.log("[BackButton] click");
      savedCallback.current?.();
    };

    console.log("[BackButton] show and attach");
    backButton.show();
    backButton.onClick(handleBackClick);

    return () => {
      try {
        backButton.offClick(handleBackClick);
        backButton.hide();
        console.log("[BackButton] detached and hidden");
      } catch {
        /* ignore */
      }
    };
  }, [tg, isReady, enabled]);
}
