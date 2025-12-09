"use client";

import { BarChart3, Bell, Calendar, CreditCard, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, SafeArea, SectionTitle } from "@linxy/ui";
import { ProgressDots } from "@/components/ProgressDots";
import { useMainButton } from "@/hooks/useMainButton";
import { useOnboardingStore } from "@/store/onboarding";
import { useBackButton } from "@/hooks/useBackButton";

type TemplateItem = {
  id: string;
  name: string;
  slug: string;
  badge: "FREE" | "PREMIUM" | "PAID";
  price?: number;
  previewUrl?: string;
};

export default function TemplatePage(): JSX.Element {
  const router = useRouter();
  const { templateId, setTemplate } = useOnboardingStore();
  const [templates, setTemplates] = useState<TemplateItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const load = async (): Promise<void> => {
      setLoading(true);
      try {
        const res = await fetch("/api/templates");
        const data = (await res.json()) as { templates: TemplateItem[] };
        setTemplates(data.templates);
      } catch {
        setTemplates([
          { id: "telegram", name: "Telegram", slug: "telegram", badge: "FREE" },
          { id: "business", name: "Business", slug: "business", badge: "PREMIUM" }
        ]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  useEffect(() => {
    if (!templateId && templates.length > 0) {
      setTemplate(templates[0].id);
    }
  }, [templateId, templates, setTemplate]);

  useMainButton({
    text: "Продолжить",
    disabled: !templateId,
    onClick: () => {
      if (!templateId) return;
      router.push("/onboarding/plan");
    }
  });

  useBackButton(() => {
    router.push("/onboarding/landing-info");
  });

  return (
    <SafeArea>
      <SectionTitle>Шаг 4 из 5</SectionTitle>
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
          Что входит
        </div>
        <h1 style={{ fontSize: 24, margin: 0, lineHeight: "30px" }}>Возможности вашего лендинга</h1>
        <p style={{ color: "var(--muted)", margin: 0, lineHeight: "22px" }}>
          Применим базовый шаблон. В админке можно будет добавить блоки, цвета и контент под себя.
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
          <div
            style={{
              display: "grid",
              gap: 10,
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))"
            }}
          >
            {[
              {
                icon: Calendar,
                title: "Запись и расписание",
                desc: "Слоты, напоминания и брони прямо в Telegram."
              },
              {
                icon: Bell,
                title: "Рассылки и база",
                desc: "Сегменты, кнопки и follow-up сообщения."
              },
              {
                icon: CreditCard,
                title: "Платежи и продажи",
                desc: "Приём оплат, продажа услуг и товаров."
              },
              {
                icon: BarChart3,
                title: "Аналитика",
                desc: "Просмотры, клики и брони за 7/30 дней."
              },
              {
                icon: ShieldCheck,
                title: "Брендинг",
                desc: "Можно убрать «Powered by Linxy» и добавить расширенные блоки."
              }
            ].map((item) => (
              <Card
                key={item.title}
                padded
                style={{
                  border: "1px solid var(--border)",
                  background: "#fff",
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                  minHeight: 140
                }}
              >
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 12,
                    background: "rgba(46, 119, 255, 0.1)",
                    color: "var(--primary)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center"
                  }}
                >
                  <item.icon size={18} />
                </div>
                <div style={{ fontWeight: 700 }}>{item.title}</div>
                <div style={{ color: "var(--muted)", lineHeight: "20px", fontSize: 14 }}>{item.desc}</div>
              </Card>
            ))}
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
            <div style={{ fontWeight: 700, color: "var(--text)", marginBottom: 6 }}>Что дальше</div>
            <ul style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 4 }}>
              <li>После запуска можно включить премиум и сменить шаблон</li>
              <li>Все блоки редактируются в админке</li>
              <li>Шаблон не влияет на ваши данные и рассылки</li>
            </ul>
          </div>
        </div>
      </Card>

      <div style={{ marginTop: 24, display: "flex", justifyContent: "center" }}>
        <ProgressDots current={4} />
      </div>
    </SafeArea>
  );
}


