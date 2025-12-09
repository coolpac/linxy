"use client";

import { useEffect, useMemo, useState } from "react";
import type { TelegramWebApp, ThemeParams, WebAppInitData } from "@twa-dev/types";
import type { TelegramUser } from "../lib/server/telegram-auth";

type UseTelegramReturn = {
  tg: TelegramWebApp | undefined;
  user: TelegramUser | undefined;
  initData: string;
  initDataUnsafe: WebAppInitData | undefined;
  colorScheme: "light" | "dark";
  themeParams: ThemeParams | undefined;
  isExpanded: boolean;
  viewportHeight: number;
  viewportStableHeight: number;
  expand: () => void;
  close: () => void;
  openLink: (url: string) => void;
  openTelegramLink: (url: string) => void;
  showAlert: (message: string) => Promise<void>;
  showConfirm: (message: string) => Promise<boolean>;
  showPopup: (params: Parameters<TelegramWebApp["showPopup"]>[0]) => Promise<string>;
  hapticFeedback: (type: "light" | "medium" | "heavy" | "rigid" | "soft") => void;
  isReady: boolean;
};

function getWebApp(): TelegramWebApp | undefined {
  if (typeof window === "undefined") return undefined;
  return window.Telegram?.WebApp;
}

let hasWarnedNoWebApp = false;
let hasLoggedWebApp = false;

export function useTelegram(): UseTelegramReturn {
  const [tg, setTg] = useState<TelegramWebApp | undefined>(() => getWebApp());
  const [user, setUser] = useState<TelegramUser | undefined>(undefined);
  const [initData, setInitData] = useState<string>("");
  const [initDataUnsafe, setInitDataUnsafe] = useState<WebAppInitData | undefined>(undefined);
  const [colorScheme, setColorScheme] = useState<"light" | "dark">("light");
  const [themeParams, setThemeParams] = useState<ThemeParams | undefined>(undefined);
  const [isExpanded, setIsExpanded] = useState(false);
  const [viewportHeight, setViewportHeight] = useState(0);
  const [viewportStableHeight, setViewportStableHeight] = useState(0);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const webApp = getWebApp();
    if (!webApp) {
      if (!hasWarnedNoWebApp) {
        console.warn("[Telegram] WebApp not found on window");
        hasWarnedNoWebApp = true;
      }
      return;
    }

    if (!hasLoggedWebApp) {
      console.log("[Telegram] WebApp detected", {
        platform: webApp.platform,
        version: webApp.version
      });
      hasLoggedWebApp = true;
    }

    setTg(webApp);
    setInitData(webApp.initData ?? "");
    setInitDataUnsafe(webApp.initDataUnsafe);
    setUser(webApp.initDataUnsafe?.user as TelegramUser | undefined);
    setColorScheme((webApp.colorScheme as "light" | "dark") ?? "light");
    setThemeParams(webApp.themeParams);
    setIsExpanded(webApp.isExpanded ?? false);
    setViewportHeight(webApp.viewportHeight ?? 0);
    setViewportStableHeight(webApp.viewportStableHeight ?? 0);

    webApp.ready();

    // ВСЕГДА расширяем на полный экран (важно для правильного viewport)
    webApp.expand();

    // Отключаем вертикальные свайпы только на мобильных платформах
    // На desktop платформах это не нужно
    const platform = (webApp.platform as string) ?? "";
    const isMobilePlatform = !["macos", "tdesktop", "web", "weba", "webk"].includes(platform);
    if (isMobilePlatform && webApp.disableVerticalSwipes) {
      webApp.disableVerticalSwipes();
    }

    setIsReady(true);

    const onThemeChanged = (): void => {
      setColorScheme((webApp.colorScheme as "light" | "dark") ?? "light");
      setThemeParams({ ...webApp.themeParams });
    };
    const onViewportChanged = (): void => {
      setViewportHeight(webApp.viewportHeight ?? 0);
      setViewportStableHeight(webApp.viewportStableHeight ?? 0);
      setIsExpanded(webApp.isExpanded ?? false);
    };

    webApp.onEvent("themeChanged", onThemeChanged);
    webApp.onEvent("viewportChanged", onViewportChanged);

    return () => {
      webApp.offEvent("themeChanged", onThemeChanged);
      webApp.offEvent("viewportChanged", onViewportChanged);
    };
  }, []);

  const api = useMemo(
    () => ({
      expand: (): void => {
        tg?.expand();
      },
      close: (): void => {
        tg?.close();
      },
      openLink: (url: string): void => {
        tg?.openLink(url);
      },
      openTelegramLink: (url: string): void => {
        // openTelegramLink is preferred; openLink fallback
        if (tg?.openTelegramLink) {
          tg.openTelegramLink(url);
        } else {
          tg?.openLink(url);
        }
      },
      showAlert: async (message: string): Promise<void> => {
        if (!tg) return;
        return tg.showAlert(message);
      },
      showConfirm: async (message: string): Promise<boolean> => {
        if (!tg) return false;
        return tg.showConfirm(message);
      },
      showPopup: async (
        params: Parameters<TelegramWebApp["showPopup"]>[0]
      ): Promise<string> => {
        if (!tg) return "";
        return tg.showPopup(params);
      },
      hapticFeedback: (type: "light" | "medium" | "heavy" | "rigid" | "soft"): void => {
        tg?.HapticFeedback?.impactOccurred(type);
      }
    }),
    [tg]
  );

  return {
    tg,
    user,
    initData,
    initDataUnsafe,
    colorScheme,
    themeParams,
    isExpanded,
    viewportHeight,
    viewportStableHeight,
    expand: api.expand,
    close: api.close,
    openLink: api.openLink,
    openTelegramLink: api.openTelegramLink,
    showAlert: api.showAlert,
    showConfirm: api.showConfirm,
    showPopup: api.showPopup,
    hapticFeedback: api.hapticFeedback,
    isReady
  };
}



