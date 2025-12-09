"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTelegram } from "@/hooks/useTelegram";
import AppLoading from "./loading";

export default function HomePage(): JSX.Element {
  const router = useRouter();
  const { initData, isReady, tg } = useTelegram();
  const [checking, setChecking] = useState(false);
  const [redirected, setRedirected] = useState(false);

  useEffect(() => {
    let cancelled = false;
    // Даем Telegram чуть больше времени, чтобы initData подтянулся
    const fallback = setTimeout(() => {
      if (!cancelled && !redirected && isReady && !initData) {
        setRedirected(true);
        router.replace("/onboarding/welcome");
      }
    }, 1500);

    // Если Telegram готов и initData нет — в онбординг
    if (isReady && !initData) {
      if (!redirected) {
        setRedirected(true);
        router.replace("/onboarding/welcome");
      }
      return () => clearTimeout(fallback);
    }

    // Если Telegram ещё не готов — подождём, но не больше fallback
    const shouldCheck = isReady || tg === undefined || tg === null;
    if (!shouldCheck) return () => clearTimeout(fallback);

    const run = async (): Promise<void> => {
      setChecking(true);
      try {
        const res = await fetch("/api/dashboard", {
          headers: { "x-telegram-init-data": initData }
        });
        if (cancelled) return;
        if (res.ok) {
          setRedirected(true);
          router.replace("/admin/dashboard");
        } else {
          setRedirected(true);
          router.replace("/onboarding/welcome");
        }
      } catch {
        if (!cancelled && !redirected) {
          setRedirected(true);
          router.replace("/onboarding/welcome");
        }
      } finally {
        if (!cancelled) setChecking(false);
      }
    };
    run();

    return () => {
      cancelled = true;
      clearTimeout(fallback);
    };
  }, [initData, isReady, router, tg, redirected]);

  return <AppLoading />;
}
