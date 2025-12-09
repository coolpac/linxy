"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Card, Field, Hint, SafeArea, SectionTitle } from "@linxy/ui";
import { ProgressDots } from "@/components/ProgressDots";
import { useMainButton } from "@/hooks/useMainButton";
import { useTelegram } from "@/hooks/useTelegram";
import { useOnboardingStore } from "@/store/onboarding";
import { useBackButton } from "@/hooks/useBackButton";

// Bot tokens are digits, colon, then 35+ chars; allow up to 64 to avoid false negatives.
const TOKEN_REGEX = /^(\d+):[A-Za-z0-9_-]{35,64}$/;

type BotCheck = {
  id: number;
  username: string;
  firstName?: string;
};

export default function BotTokenPage(): JSX.Element {
  const router = useRouter();
  const { initData } = useTelegram();
  const { setBot, botInfo, botToken, setInitData } = useOnboardingStore();
  const [token, setToken] = useState(botToken ?? "");
  const [status, setStatus] = useState<"idle" | "checking" | "ok" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [bot, setBotState] = useState<BotCheck | null>(botInfo ?? null);

  useEffect(() => {
    if (initData) setInitData(initData);
  }, [initData, setInitData]);

  const isValidFormat = useMemo(() => TOKEN_REGEX.test(token.trim()), [token]);

  const verifyBot = async (): Promise<boolean> => {
    if (!isValidFormat) {
      setError("Введите корректный токен бота");
      return false;
    }
    if (!initData) {
      setError("Не удалось получить initData из Telegram. Откройте мини-приложение через Telegram заново.");
      return false;
    }
    console.log("[BotToken] verifying", {
      tokenPrefix: token.trim().slice(0, 6),
      initDataLength: initData.length
    });
    setStatus("checking");
    setError(null);
    try {
      const res = await fetch("/api/onboarding/verify-bot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: token.trim(), initData })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.message ?? "Не удалось проверить бота");
      }
      const data = (await res.json()) as { bot: BotCheck };
      setBotState(data.bot);
      setBot(token.trim(), data.bot);
      setStatus("ok");
      return true;
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Ошибка проверки");
      return false;
    }
  };

  const handleMain = async (): Promise<void> => {
    if (status === "checking") return;
    if (!isValidFormat) {
      setError("Введите корректный токен бота");
      return;
    }
    if (!initData) {
      setError("Не удалось получить initData из Telegram. Откройте мини-приложение через Telegram заново.");
      return;
    }
    if (status === "ok") {
      router.push("/onboarding/landing-info");
      return;
    }
    const ok = await verifyBot();
    if (ok) {
      router.push("/onboarding/landing-info");
    }
  };

  useMainButton({
    text: status === "ok" ? "Продолжить" : status === "checking" ? "Проверяем..." : "Проверить токен",
    onClick: handleMain,
    disabled: status === "checking" || !isValidFormat,
    loading: status === "checking"
  });

  useBackButton(() => {
    router.push("/onboarding/welcome");
  });

  return (
    <SafeArea>
      <SectionTitle>Шаг 2 из 5</SectionTitle>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 12,
          background: "var(--card)",
          borderRadius: 16,
          padding: 14,
          border: "1px solid var(--border)",
          marginBottom: 16
        }}
      >
        <div
          style={{
            alignSelf: "flex-start",
            padding: "6px 10px",
            borderRadius: 999,
            background: "rgba(46, 119, 255, 0.08)",
            color: "var(--primary)",
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: 0.2
          }}
        >
          Подключение бота
        </div>
        <h1 style={{ fontSize: 24, margin: 0, lineHeight: "30px" }}>Добавьте токен бота</h1>
        <p style={{ color: "var(--muted)", margin: 0, lineHeight: "22px" }}>
          Создайте бота в @BotFather или используйте существующего. Токен нужен один раз, дальше всё
          работает автоматически.
        </p>
      </div>

      <Card
        padded
        style={{
          background: "linear-gradient(145deg, #f8fbff, #f5f1ff)",
          border: "1px solid var(--border)"
        }}
      >
        <div style={{ display: "grid", gap: 14 }}>
          <button
            type="button"
            onClick={() => window.Telegram?.WebApp?.openTelegramLink?.("https://t.me/BotFather")}
            style={{
              height: 44,
              borderRadius: 12,
              border: "1px solid var(--border)",
              background: "#fff",
              color: "var(--text)",
              cursor: "pointer",
              fontWeight: 600
            }}
          >
            Открыть BotFather
          </button>

          <div style={{ display: "grid", gap: 8 }}>
            <Field
              value={token}
              placeholder="123456:ABCDEF..."
              onChange={(v) => {
                setToken(v);
                setStatus("idle");
                setError(null);
              }}
              hint="Формат токена: <числа>:<35-64 символов>"
            />
            {!isValidFormat && token.length > 0 ? (
              <Hint>Проверьте формат токена.</Hint>
            ) : null}
            {status === "ok" && bot ? (
              <div
                style={{
                  padding: "10px 12px",
                  borderRadius: 12,
                  background: "rgba(34, 197, 94, 0.12)",
                  color: "var(--success)",
                  fontWeight: 600
                }}
              >
                ✅ Найден бот @{bot.username} ({bot.firstName ?? "Bot"})
              </div>
            ) : null}
            {error ? (
              <Hint className="text-red-500" style={{ marginTop: 2 }}>
                {error}
              </Hint>
            ) : null}
          </div>

          <div style={{ color: "var(--muted)", fontSize: 13, lineHeight: "19px" }}>
            <div style={{ fontWeight: 700, color: "var(--text)", marginBottom: 6 }}>Как получить токен</div>
            <ul style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 4 }}>
              <li>/newbot в BotFather и следуйте шагам</li>
              <li>Скопируйте токен и вставьте сюда</li>
              <li>Если уже есть бот — берите существующий токен</li>
            </ul>
            <div style={{ marginTop: 8 }}>
              Токен хранится зашифровано, вы можете заменить его позже.
            </div>
          </div>
        </div>
      </Card>

      <div style={{ marginTop: 24, display: "flex", justifyContent: "center" }}>
        <ProgressDots current={2} />
      </div>
    </SafeArea>
  );
}



