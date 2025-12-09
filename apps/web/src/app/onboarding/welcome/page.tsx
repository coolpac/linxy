"use client";

import { Layout, Star, Users, Zap } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Card } from "@linxy/ui/components/Card";
import { SafeArea } from "@linxy/ui/components/SafeArea";
import { SectionTitle } from "@linxy/ui/components/SectionTitle";
import { ProgressDots } from "@/components/ProgressDots";
import { useMainButton } from "@/hooks/useMainButton";
import { useTelegram } from "@/hooks/useTelegram";
import { useOnboardingStore } from "@/store/onboarding";
import { useBackButton } from "@/hooks/useBackButton";

const bullets = [
  { icon: Zap, text: "Создайте лендинг за 2 минуты" },
  { icon: Layout, text: "Красивые шаблоны для любой ниши" },
  { icon: Users, text: "Запись клиентов и аналитика" },
  { icon: Star, text: "Рассылки и уведомления" }
];

export default function WelcomePage(): JSX.Element {
  const router = useRouter();
  const { initData } = useTelegram();
  const setInitData = useOnboardingStore((s) => s.setInitData);
  const [lang, setLang] = useState<"ru" | "en">("ru");

  const goNext = (): void => {
    if (initData) {
      setInitData(initData);
    }
    router.push("/onboarding/bot-token");
  };

  useBackButton(undefined, false); // скрыть системную кнопку «Назад» на первом шаге

  useMainButton({
    text: lang === "ru" ? "Продолжить" : "Continue",
    onClick: goNext
  });

  return (
    <SafeArea>
      <SectionTitle>Шаг 1 из 5</SectionTitle>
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
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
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
            Telegram Mini App
          </div>
          <button
            type="button"
            onClick={() => setLang(lang === "ru" ? "en" : "ru")}
            style={{
              border: `1px solid var(--border)`,
              borderRadius: 12,
              padding: "8px 12px",
              background: "var(--card)",
              color: "var(--text)",
              cursor: "pointer",
              fontWeight: 600,
              fontSize: 13
            }}
          >
            {lang === "ru" ? "RU / EN" : "EN / RU"}
          </button>
        </div>
        <h1
          style={{
            fontSize: 26,
            lineHeight: "32px",
            margin: 0,
            color: "var(--text)"
          }}
        >
          {lang === "ru" ? "Добро пожаловать в Linxy" : "Welcome to Linxy"}
        </h1>
        <p style={{ color: "var(--muted)", margin: 0, lineHeight: "22px" }}>
          {lang === "ru"
            ? "Запустите лендинг и записи в Telegram. Без кода и сложных настроек."
            : "Launch landing and bookings in Telegram. No code, no hassle."}
        </p>
      </div>

      <Card padded style={{ background: "linear-gradient(145deg, #f8fbff, #f5f1ff)" }}>
        <div style={{ display: "grid", gap: 14 }}>
          {bullets.map((item, idx) => (
            <div
              key={idx}
              style={{
                display: "flex",
                gap: 12,
                alignItems: "center",
                opacity: 1 - idx * 0.05
              }}
            >
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  background: "#fff",
                  boxShadow: "0 10px 30px rgba(0,0,0,0.06)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "var(--primary)"
                }}
              >
                <item.icon size={20} />
              </div>
              <div style={{ color: "var(--text)", fontSize: 16, lineHeight: "22px" }}>
                {item.text}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <div
        style={{
          marginTop: 24,
          display: "flex",
          justifyContent: "center"
        }}
      >
        <div style={{ display: "flex", justifyContent: "center" }}>
          <ProgressDots current={1} />
        </div>
      </div>
    </SafeArea>
  );
}



