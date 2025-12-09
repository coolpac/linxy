"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { SafeArea } from "@linxy/ui/components/SafeArea";
import { useTelegram } from "@/hooks/useTelegram";
import { useBackButton } from "@/hooks/useBackButton";
import AppLoading from "../loading";

type LandingOption = { id: string; slug: string; botUsername: string | null };

export default function AdminLayout({ children }: { children: React.ReactNode }): JSX.Element {
  const router = useRouter();
  const { initData, isReady } = useTelegram();
  const [checking, setChecking] = useState(true);
  const [landings, setLandings] = useState<LandingOption[]>([]);
  const [activeLandingId, setActiveLandingId] = useState<string | null>(null);
  const [switching, setSwitching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async (): Promise<void> => {
      if (!isReady) return;
      if (!initData) {
        router.replace("/");
        return;
      }
      try {
        const res = await fetch("/api/dashboard", {
          headers: { "x-telegram-init-data": initData }
        });
        if (!res.ok) {
          if (res.status === 401) {
            router.replace("/");
            return;
          }
          if (res.status === 404) {
            router.replace("/onboarding/welcome");
            return;
          }
        }

        const landingsRes = await fetch("/api/owner/landings", {
          headers: { "x-telegram-init-data": initData }
        });
        if (!landingsRes.ok) {
          if (landingsRes.status === 404) {
            router.replace("/onboarding/welcome");
            return;
          }
          if (landingsRes.status === 401) {
            router.replace("/");
            return;
          }
          throw new Error("Не удалось загрузить список ботов");
        }
        const data = (await landingsRes.json()) as {
          activeLandingId: string | null;
          landings: { id: string; slug: string; botUsername: string | null }[];
        };
        if (cancelled) return;
        setLandings(data.landings);
        setActiveLandingId(data.activeLandingId ?? data.landings[0]?.id ?? null);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Ошибка загрузки данных");
        }
      } finally {
        if (!cancelled) setChecking(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [isReady, initData, router]);

  useBackButton(
    () => {
      // Возврат по стеку или на корень.
      if (window.history.length > 1) {
        router.back();
      } else {
        router.replace("/");
      }
    },
    true
  );

  const handleSwitch = async (landingId: string): Promise<void> => {
    if (!initData || landingId === activeLandingId) return;
    setSwitching(true);
    setError(null);
    try {
      const res = await fetch("/api/owner/active-landing", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-telegram-init-data": initData
        },
        body: JSON.stringify({ landingId })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.message ?? "Не удалось переключить бота");
      }
      setActiveLandingId(landingId);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не удалось переключить бота");
    } finally {
      setSwitching(false);
    }
  };

  if (!isReady || checking) {
    return <AppLoading />;
  }

  return <SafeArea>{children}</SafeArea>;
}

