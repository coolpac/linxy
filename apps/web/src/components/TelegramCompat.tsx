"use client";

import { useEffect } from "react";

/**
 * Telegram client compatibility shim.
 * Some Telegram shells (desktop / game mode) expect receiveEvent handlers to exist.
 * Define safe no-ops to prevent crashes like "TelegramGameProxy.receiveEvent is undefined".
 */
export function TelegramCompat(): null {
  useEffect(() => {
    const receiveEvent = (..._args: unknown[]): void => {
      // no-op handler for compatibility
    };

    const w = window as unknown as Record<string, any>;

    // WebView path (iOS/Android mini apps)
    w.Telegram = w.Telegram || {};
    w.Telegram.WebView = w.Telegram.WebView || {};
    if (typeof w.Telegram.WebView.receiveEvent !== "function") {
      w.Telegram.WebView.receiveEvent = receiveEvent;
    }

    // Desktop / game proxy path
    w.TelegramGameProxy = w.TelegramGameProxy || {};
    if (typeof w.TelegramGameProxy.receiveEvent !== "function") {
      w.TelegramGameProxy.receiveEvent = receiveEvent;
    }

    // Legacy Windows Phone path
    if (typeof w.TelegramGameProxy_receiveEvent !== "function") {
      w.TelegramGameProxy_receiveEvent = receiveEvent;
    }
  }, []);

  return null;
}
