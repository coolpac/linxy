"use client";

import { useRouter, useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BigCTA, Card, Field, SafeArea, SectionTitle, Switch } from "@linxy/ui";
import { useTelegram } from "@/hooks/useTelegram";

const durations = [30, 45, 60, 90, 120];

type ServicePayload = {
  id?: string;
  title: string;
  description?: string | null;
  category?: string | null;
  price?: number | null;
  duration?: number | null;
  imageUrl?: string | null;
  ctaEnabled: boolean;
  ctaText?: string | null;
  ctaType?: "link" | "booking" | "telegram" | null;
  ctaUrl?: string | null;
  isActive: boolean;
};

export default function ServiceEditPage(): JSX.Element {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const isNew = params.id === "new";
  const { initData } = useTelegram();
  const queryClient = useQueryClient();

  const { data: existing, isLoading } = useQuery<{ service: ServicePayload }>({
    queryKey: ["service", params.id],
    queryFn: async () => {
      const res = await fetch(`/api/services/${params.id}`, {
        headers: { "x-telegram-init-data": initData }
      });
      if (!res.ok) throw new Error("Не удалось загрузить услугу");
      return res.json();
    },
    enabled: !isNew && Boolean(initData)
  });

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [duration, setDuration] = useState<number | undefined>();
  const [price, setPrice] = useState<string>("");
  const [imageUrl, setImageUrl] = useState("");
  const [ctaEnabled, setCtaEnabled] = useState(false);
  const [ctaText, setCtaText] = useState("Связаться");
  const [ctaType, setCtaType] = useState<ServicePayload["ctaType"]>("link");
  const [ctaUrl, setCtaUrl] = useState("");
  const [isActive, setIsActive] = useState(true);

  const isLoadingExisting = useMemo(() => !isNew && isLoading, [isNew, isLoading]);

  useEffect(() => {
    if (!isNew && existing?.service) {
      const svc = existing.service;
      setTitle(svc.title);
      setDescription(svc.description ?? "");
      setCategory(svc.category ?? "");
      setDuration(svc.duration ?? undefined);
      setPrice(svc.price ? String(svc.price) : "");
      setImageUrl(svc.imageUrl ?? "");
      setCtaEnabled(svc.ctaEnabled);
      setCtaText(svc.ctaText ?? "Связаться");
      setCtaType(svc.ctaType ?? "link");
      setCtaUrl(svc.ctaUrl ?? "");
      setIsActive(svc.isActive);
    }
  }, [existing, isNew]);

  const canSave = title.trim().length > 0 && (!ctaEnabled || (ctaType !== "link" || ctaUrl.length > 0));

  const mutation = useMutation({
    mutationFn: async () => {
      const payload: ServicePayload = {
        title: title.trim(),
        description: description.trim() || undefined,
        category: category.trim() || undefined,
        price: price ? Number(price) : undefined,
        duration,
        imageUrl: imageUrl.trim() || undefined,
        ctaEnabled,
        ctaText: ctaEnabled ? ctaText : undefined,
        ctaType: ctaEnabled ? ctaType : undefined,
        ctaUrl: ctaEnabled ? ctaUrl : undefined,
        isActive
      };

      const url = isNew ? "/api/services" : `/api/services/${params.id}`;
      const method = isNew ? "POST" : "PUT";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          "x-telegram-init-data": initData
        },
        body: JSON.stringify(payload)
      });
      if (!res.ok) {
        throw new Error("Не удалось сохранить услугу");
      }
      return res.json();
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["services"] }),
        queryClient.invalidateQueries({ queryKey: ["service", params.id] })
      ]);
      router.push("/admin/services");
    }
  });

  return (
    <SafeArea>
      <Hero isNew={isNew} title={title} loading={isLoadingExisting} />

      <div style={{ display: "grid", gap: 12, marginTop: 8 }}>
        <GlassCard>
          <SectionHeader title="Основное" hint="Название, описание и карточка" />
          <div style={{ display: "grid", gap: 12 }}>
            <Field value={title} onChange={setTitle} placeholder="Название услуги" hint="Обязательно" />
            <Field
              as="textarea"
              value={description}
              onChange={setDescription}
              placeholder="Описание"
              hint="До 500 символов (опционально)"
            />
            <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
              <Field value={category} onChange={setCategory} placeholder="Категория" />
              <Field value={imageUrl} onChange={setImageUrl} placeholder="URL изображения" />
            </div>
          </div>
        </GlassCard>

        <GlassCard>
          <SectionHeader title="Цена и длительность" hint="Покажем клиентам" />
          <div style={{ display: "grid", gap: 10 }}>
            <Field value={price} onChange={setPrice} placeholder="Цена в ₽" />
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {durations.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDuration(d)}
                  style={chip(duration === d)}
                >
                  {d} мин
                </button>
              ))}
              <button type="button" onClick={() => setDuration(undefined)} style={chip(duration === undefined)}>
                Без длительности
              </button>
            </div>
          </div>
        </GlassCard>

        <GlassCard>
          <SectionHeader title="CTA кнопка" hint="Направьте клиента в действие" />
          <div style={{ display: "grid", gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontWeight: 700 }}>Показать кнопку</div>
                <div style={{ color: "var(--muted)", fontSize: 13 }}>В карточке услуги</div>
              </div>
              <Switch checked={ctaEnabled} onChange={setCtaEnabled} />
            </div>
            {ctaEnabled ? (
              <div style={{ display: "grid", gap: 10 }}>
                <Field value={ctaText} onChange={setCtaText} placeholder="Текст кнопки" />
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {(["link", "booking", "telegram"] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setCtaType(type)}
                      style={chip(ctaType === type)}
                    >
                      {type === "link" ? "Ссылка" : type === "booking" ? "Запись" : "Telegram"}
                    </button>
                  ))}
                </div>
                {ctaType === "link" ? (
                  <Field value={ctaUrl} onChange={setCtaUrl} placeholder="https://..." hint="Ссылка обязательна" />
                ) : null}
              </div>
            ) : null}
          </div>
        </GlassCard>

        <GlassCard>
          <SectionHeader title="Статус" hint="Показывать в лендинге" />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ fontWeight: 700 }}>Активность</div>
              <div style={{ color: "var(--muted)", fontSize: 13 }}>
                {isActive ? "Отображается клиентам" : "Скрыто из лендинга"}
              </div>
            </div>
            <Switch checked={isActive} onChange={setIsActive} />
          </div>
        </GlassCard>
      </div>

      <div style={{ height: 16 }} />
      <BigCTA disabled={!canSave || mutation.isPending} onClick={() => mutation.mutate()}>
        {mutation.isPending ? "Сохраняем..." : "Сохранить"}
      </BigCTA>
    </SafeArea>
  );
}

function chip(active: boolean): React.CSSProperties {
  return {
    padding: "10px 12px",
    borderRadius: 12,
    border: `1px solid ${active ? "var(--primary)" : "var(--border)"}`,
    background: active ? "linear-gradient(135deg, var(--primary), #5ac8fa)" : "var(--card)",
    color: active ? "#fff" : "var(--text)",
    cursor: "pointer"
  };
}

function SectionHeader({ title, hint }: { title: string; hint?: string }): JSX.Element {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
      <div style={{ fontWeight: 800 }}>{title}</div>
      {hint ? <div style={{ color: "var(--muted)", fontSize: 12 }}>{hint}</div> : null}
    </div>
  );
}

function GlassCard({ children }: { children: React.ReactNode }): JSX.Element {
  return (
    <Card padded>
      <div style={{ display: "grid", gap: 8 }}>{children}</div>
    </Card>
  );
}

function Hero({ isNew, title, loading }: { isNew: boolean; title: string; loading: boolean }): JSX.Element {
  return (
    <div
      style={{
        padding: 16,
        borderRadius: 18,
        background: "linear-gradient(145deg, #0b1224, #0f172a 55%, #111827)",
        color: "#e5e7eb",
        boxShadow: "0 16px 38px rgba(0,0,0,0.22)",
        marginBottom: 12,
        border: "1px solid rgba(255,255,255,0.08)"
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
        <div style={{ display: "grid", gap: 6 }}>
          <div style={{ color: "#a5b4fc", letterSpacing: ".08em", textTransform: "uppercase", fontSize: 12 }}>
            {isNew ? "Новая услуга" : "Редактирование"}
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, color: "#fff" }}>
            {loading ? "Загрузка..." : title || "Без названия"}
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <StatusPill tone={isNew ? "warning" : "success"}>{isNew ? "Черновик" : "Сохраняйте изменения"}</StatusPill>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusPill({ children, tone }: { children: React.ReactNode; tone: "success" | "warning" }): JSX.Element {
  const palette =
    tone === "success"
      ? { bg: "rgba(34,197,94,0.16)", color: "#bbf7d0" }
      : { bg: "rgba(251,191,36,0.18)", color: "#fef3c7" };

  return (
    <span
      style={{
        padding: "6px 10px",
        borderRadius: 999,
        background: palette.bg,
        color: palette.color,
        fontSize: 12,
        fontWeight: 700,
        border: "1px solid rgba(255,255,255,0.08)"
      }}
    >
      {children}
    </span>
  );
}



