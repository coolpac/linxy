"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Card, Field, SafeArea, SectionTitle } from "@linxy/ui";
import { ProgressDots } from "@/components/ProgressDots";
import { useMainButton } from "@/hooks/useMainButton";
import { useOnboardingStore } from "@/store/onboarding";
import { useBackButton } from "@/hooks/useBackButton";

const categories = [
  "Бизнес",
  "Спикер",
  "Мастер",
  "Спортсмен",
  "Художник",
  "Организация",
  "Другое"
];

export default function LandingInfoPage(): JSX.Element {
  const router = useRouter();
  const { landingInfo, setLandingInfo } = useOnboardingStore();

  const [name, setName] = useState(landingInfo?.name ?? "");
  const [description, setDescription] = useState(landingInfo?.description ?? "");
  const [category, setCategory] = useState(landingInfo?.category ?? categories[0]);

  const canContinue = name.trim().length > 0 && name.trim().length <= 50 && description.length <= 200;

  useMainButton({
    text: "Продолжить",
    disabled: !canContinue,
    onClick: () => {
      if (!canContinue) return;
      setLandingInfo({ name: name.trim(), description: description.trim(), category });
      router.push("/onboarding/template");
    }
  });

  useBackButton(() => {
    router.push("/onboarding/bot-token");
  });

  useEffect(() => {
    if (!landingInfo?.name) return;
    setName(landingInfo.name);
    setDescription(landingInfo.description ?? "");
    setCategory(landingInfo.category ?? categories[0]);
  }, [landingInfo]);

  return (
    <SafeArea>
      <SectionTitle>Шаг 3 из 5</SectionTitle>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 10,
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
          Информация о лендинге
        </div>
        <h1 style={{ fontSize: 24, margin: 0, lineHeight: "30px" }}>Расскажите о проекте</h1>
        <p style={{ color: "var(--muted)", margin: 0, lineHeight: "22px" }}>
          Название увидят клиенты. Краткое описание помогает понять, чем вы занимаетесь.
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
          <div style={{ display: "grid", gap: 8 }}>
            <Field
              value={name}
              placeholder="Например: Yoga Flow Studio"
              onChange={setName}
              hint={`До 50 символов • ${name.length}/50`}
            />
            <Field
              as="textarea"
              value={description}
              placeholder="Чем вы помогаете клиентам? (опционально, до 200 символов)"
              onChange={setDescription}
              hint={`${description.length}/200`}
              style={{ minHeight: 90 }}
            />
          </div>

          <div style={{ display: "grid", gap: 8 }}>
            <div style={{ fontWeight: 700, color: "var(--text)" }}>Категория</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {categories.map((c) => {
                const active = c === category;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCategory(c)}
                    style={{
                      padding: "10px 12px",
                      borderRadius: 12,
                      border: `1px solid ${active ? "var(--primary)" : "var(--border)"}`,
                      background: active ? "var(--primary)" : "#fff",
                      color: active ? "#fff" : "var(--text)",
                      cursor: "pointer",
                      fontWeight: 600
                    }}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
            <div style={{ color: "var(--muted)", fontSize: 13 }}>
              Категория влияет на подбор шаблонов и контента.
            </div>
          </div>

          <div
            style={{
              color: "var(--muted)",
              fontSize: 13,
              lineHeight: "19px",
              background: "#fff",
              borderRadius: 12,
              padding: 12,
              border: "1px dashed var(--border)"
            }}
          >
            <div style={{ fontWeight: 700, color: "var(--text)", marginBottom: 6 }}>Подсказки</div>
            <ul style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 4 }}>
              <li>Короткое и ясное имя лучше запоминается</li>
              <li>Описание — 1–2 предложения о пользе для клиента</li>
              <li>Можно изменить позже на этапе редактирования</li>
            </ul>
          </div>
        </div>
      </Card>

      <div style={{ marginTop: 24, display: "flex", justifyContent: "center" }}>
        <ProgressDots current={3} />
      </div>
    </SafeArea>
  );
}



