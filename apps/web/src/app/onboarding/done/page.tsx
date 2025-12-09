"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { BigCTA, Card, SafeArea, SectionTitle } from "@linxy/ui";
import { useMainButton } from "@/hooks/useMainButton";
import { useOnboardingStore } from "@/store/onboarding";

export default function DonePage(): JSX.Element {
  const router = useRouter();
  const params = useSearchParams();
  const botUsername = params?.get("bot") ?? "";
  const reset = useOnboardingStore((s) => s.reset);

  useEffect(() => {
    reset();
  }, [reset]);

  useMainButton({
    text: "Перейти к редактору",
    onClick: () => router.push("/admin/dashboard")
  });

  return (
    <SafeArea>
      <SectionTitle>Онбординг завершён</SectionTitle>
      <Card padded>
        <div style={{ textAlign: "center", display: "grid", gap: 12 }}>
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: "50%",
              background: "rgba(34,197,94,0.15)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto",
              fontSize: 32
            }}
          >
            ✅
          </div>
          <h1 style={{ margin: 0 }}>Ваш лендинг готов!</h1>
          <p style={{ color: "var(--muted)" }}>Теперь заполните информацию и опубликуйте.</p>
          {botUsername ? (
            <div style={{ fontWeight: 600 }}>t.me/{botUsername}</div>
          ) : null}
        </div>
      </Card>
      <BigCTA>Перейти к редактору</BigCTA>
    </SafeArea>
  );
}



