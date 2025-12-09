"use client";

import type React from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Card } from "@linxy/ui/components/Card";
import { SafeArea } from "@linxy/ui/components/SafeArea";
import { SectionTitle } from "@linxy/ui/components/SectionTitle";
import { Switch } from "@linxy/ui/components/Switch";
import { BigCTA } from "@linxy/ui/components/BigCTA";
import { BlockRenderer } from "@/templates/shared/BlockRenderer";
import { ImageUploader } from "@/components/media/ImageUploader";
import { LandingTemplate as TelegramTemplate } from "@/templates/telegram";
import { LandingTemplate as BusinessTemplate } from "@/templates/business";
import { LandingTemplate as SpeakerTemplate } from "@/templates/speaker";
import { LandingTemplate as CreativeTemplate } from "@/templates/creative";
import { LandingTemplate as InfluencerTemplate } from "@/templates/influencer";
import { useTelegram } from "@/hooks/useTelegram";

type Block = {
  id: string;
  type: string;
  enabled?: boolean;
  data?: Record<string, unknown>;
};

type LandingResponse = {
  ok: true;
  landing: {
    id: string;
    slug: string;
    title: string;
    description: string | null;
    status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
    templateId: string | null;
    hasVerificationBadge: boolean;
    hasBrandRemoved: boolean;
    hasScheduleFeature: boolean;
    blocks: Block[];
    template?: { slug: string | null; themeVars: Record<string, unknown> };
  };
};

// Contacts moved up so phone/email are visible earlier on mobile
const DEFAULT_ORDER = [
  "design",
  "hero",
  "about",
  "contacts",
  "services",
  "products",
  "gallery",
  "partners",
  "faq",
  "social",
  "schedule",
  "footer"
];

const DESIGN_DEFAULTS = {
  backgroundVariant: "midnight",
  accentFrom: "#2563eb",
  accentTo: "#60a5fa",
  accentText: "#ffffff",
  text: "#e5e7eb",
  muted: "#cbd5e1",
  wallpaper: "",
  buttonStyle: "solid" as const,
  buttonSize: "m" as const,
  buttonRadius: 12,
  accentOverlay: 0
} as const;

const DESIGN_BG_OPTIONS = [
  { value: "midnight", name: "Midnight", preview: "linear-gradient(135deg,#0f172a,#1f2937)" },
  { value: "sunrise", name: "Sunrise", preview: "linear-gradient(135deg,#ff8a00,#ff4d4d)" },
  { value: "aurora", name: "Aurora", preview: "linear-gradient(135deg,#0ea5e9,#8b5cf6)" },
  { value: "graphite", name: "Graphite", preview: "linear-gradient(135deg,#1f2937,#111827)" },
  { value: "sand", name: "Sand", preview: "linear-gradient(135deg,#f9d976,#f39f86)" }
];

const BUTTON_STYLE_OPTIONS = [
  { value: "solid", label: "Solid (градиент)" },
  { value: "outline", label: "Outline" },
  { value: "ghost", label: "Ghost" }
] as const;

const BUTTON_SIZE_OPTIONS = [
  { value: "s", label: "S" },
  { value: "m", label: "M" },
  { value: "l", label: "L" }
] as const;

const CTA_ICON_OPTIONS = [
  { value: "", label: "Без иконки" },
  { value: "arrow", label: "Стрелка" },
  { value: "external", label: "Внешняя ссылка" },
  { value: "telegram", label: "Telegram" },
  { value: "spark", label: "Акцент" }
] as const;

const TEMPLATE_MAP = {
  telegram: TelegramTemplate,
  business: BusinessTemplate,
  speaker: SpeakerTemplate,
  creative: CreativeTemplate,
  influencer: InfluencerTemplate
};

const TEMPLATE_OPTIONS = [
  { slug: "telegram", name: "Telegram", badge: "FREE" as const, description: "Минималистичный и быстрый" },
  { slug: "business", name: "Business", badge: "PREMIUM" as const, description: "Строгий и сдержанный" },
  { slug: "speaker", name: "Speaker", badge: "PREMIUM" as const, description: "Акцент на эксперте" },
  { slug: "creative", name: "Creative", badge: "PAID" as const, description: "Яркий и визуальный" },
  { slug: "influencer", name: "Influencer", badge: "PREMIUM" as const, description: "Для курсов и продуктов" }
] as const;

function normalizeBlocks(rawBlocks: Block[] | undefined): Block[] {
  const incoming = Array.isArray(rawBlocks) ? [...rawBlocks] : [];
  const pickByType = (type: string): Block | undefined => incoming.find((b) => b.type === type);

  const ensure = (type: string, defaults: Record<string, unknown> = {}): Block => {
    const existing = pickByType(type);
    if (existing) return existing;
    return { id: `${type}-block`, type, enabled: true, data: defaults };
  };

  const normalized: Block[] = [];

  DEFAULT_ORDER.forEach((type) => {
    if (type === "design") {
      normalized.push(
        ensure(type, {
          backgroundVariant: DESIGN_DEFAULTS.backgroundVariant,
          accentFrom: DESIGN_DEFAULTS.accentFrom,
          accentTo: DESIGN_DEFAULTS.accentTo,
          accentText: DESIGN_DEFAULTS.accentText,
          text: DESIGN_DEFAULTS.text,
          muted: DESIGN_DEFAULTS.muted,
          wallpaper: DESIGN_DEFAULTS.wallpaper
        })
      );
    } else if (type === "hero")
      normalized.push(ensure(type, { title: "", subtitle: "", layout: "classic" as const }));
    else if (type === "about") normalized.push(ensure(type, { title: "О себе", text: "" }));
    else if (type === "services") normalized.push(ensure(type, { services: [] }));
    else if (type === "products") normalized.push(ensure(type, { products: [] }));
    else if (type === "gallery") normalized.push(ensure(type, { images: [] }));
    else if (type === "partners") normalized.push(ensure(type, { title: "Партнёры", partners: [], layout: "grid" }));
    else if (type === "faq") normalized.push(ensure(type, { items: [] }));
    else if (type === "social") normalized.push(ensure(type, { links: [] }));
    else if (type === "contacts") normalized.push(ensure(type, { phone: "", email: "", address: "" }));
    else if (type === "schedule") normalized.push(ensure(type, { title: "Расписание", subtitle: "Выберите удобное время" }));
    else if (type === "footer") normalized.push(ensure(type, { text: "Спасибо, что заглянули!", links: [] }));
  });

  // append any other custom blocks to the end preserving order
  incoming.forEach((b) => {
    if (!normalized.find((n) => n.id === b.id)) {
      normalized.push(b);
    }
  });

  return normalized;
}

function getTemplateComponent(slug?: string | null) {
  if (!slug) return TEMPLATE_MAP.telegram;
  const key = slug as keyof typeof TEMPLATE_MAP;
  return TEMPLATE_MAP[key] ?? TEMPLATE_MAP.telegram;
}

type DesignSettings = {
  backgroundVariant: string;
  accentFrom: string;
  accentTo: string;
  accentText: string;
  text: string;
  muted: string;
  wallpaper: string;
  buttonStyle: "solid" | "outline" | "ghost";
  buttonSize: "s" | "m" | "l";
  buttonRadius: number;
  accentOverlay: number;
};

function getDesign(blocks: Block[]): { block: Block; value: DesignSettings } {
  const designBlock = blocks.find((b) => b.type === "design");
  const data = (designBlock?.data ?? {}) as Record<string, unknown>;
  const value: DesignSettings = {
    backgroundVariant: typeof data.backgroundVariant === "string" ? data.backgroundVariant : DESIGN_DEFAULTS.backgroundVariant,
    accentFrom: typeof data.accentFrom === "string" ? data.accentFrom : DESIGN_DEFAULTS.accentFrom,
    accentTo: typeof data.accentTo === "string" ? data.accentTo : DESIGN_DEFAULTS.accentTo,
    accentText: typeof data.accentText === "string" ? data.accentText : DESIGN_DEFAULTS.accentText,
    text: typeof data.text === "string" ? data.text : DESIGN_DEFAULTS.text,
    muted: typeof data.muted === "string" ? data.muted : DESIGN_DEFAULTS.muted,
    wallpaper: typeof data.wallpaper === "string" ? data.wallpaper : DESIGN_DEFAULTS.wallpaper,
    buttonStyle: data.buttonStyle === "outline" || data.buttonStyle === "ghost" ? data.buttonStyle : DESIGN_DEFAULTS.buttonStyle,
    buttonSize: data.buttonSize === "s" || data.buttonSize === "l" ? data.buttonSize : DESIGN_DEFAULTS.buttonSize,
    buttonRadius:
      typeof data.buttonRadius === "number" && Number.isFinite(data.buttonRadius) ? data.buttonRadius : DESIGN_DEFAULTS.buttonRadius,
    accentOverlay:
      typeof data.accentOverlay === "number" && data.accentOverlay >= 0 && data.accentOverlay <= 1
        ? data.accentOverlay
        : DESIGN_DEFAULTS.accentOverlay
  };
  return { block: designBlock ?? { id: "design-block", type: "design", enabled: true, data: value }, value };
}

export default function LandingEditorPage(): JSX.Element {
  const { initData } = useTelegram();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED" | "ARCHIVED">("DRAFT");
  const [templateSlug, setTemplateSlug] = useState<string>("telegram");
  const [previewTemplateSlug, setPreviewTemplateSlug] = useState<string>("telegram");
  const [hasScheduleFeature, setHasScheduleFeature] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  const [tab, setTab] = useState<"content" | "design" | "settings">("content");

  const { data, isLoading, isError, refetch } = useQuery<LandingResponse>({
    queryKey: ["landing-content"],
    queryFn: async () => {
      const res = await fetch("/api/landing/content", {
        headers: { "x-telegram-init-data": initData }
      });
      if (!res.ok) throw new Error("load failed");
      return res.json();
    },
    enabled: Boolean(initData)
  });

  useEffect(() => {
    if (!data?.landing) return;
    setTitle(data.landing.title ?? "");
    setDescription(data.landing.description ?? "");
    setBlocks(normalizeBlocks(data.landing.blocks));
    setStatus(data.landing.status);
    setTemplateSlug(data.landing.template?.slug ?? "telegram");
    setPreviewTemplateSlug(data.landing.template?.slug ?? "telegram");
    setHasScheduleFeature(data.landing.hasScheduleFeature);
    setDirty(false);
    setInfo(null);
  }, [data]);

  const updateBlock = useCallback((type: string, updater: (current: Record<string, unknown>) => Record<string, unknown>) => {
    setBlocks((prev) => {
      const copy = normalizeBlocks(prev);
      return copy.map((block) => {
        if (block.type !== type) return block;
        const nextData = updater((block.data ?? {}) as Record<string, unknown>);
        return { ...block, data: nextData };
      });
    });
    setDirty(true);
  }, []);

  const toggleBlock = useCallback((type: string, enabled: boolean) => {
    setBlocks((prev) =>
      prev.map((block) => (block.type === type ? { ...block, enabled } : block))
    );
    setDirty(true);
  }, []);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!initData) throw new Error("Нет initData");
      const res = await fetch("/api/landing/content", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-telegram-init-data": initData
        },
        body: JSON.stringify({
          title,
          description,
          blocks
        })
      });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload?.message ?? "Не удалось сохранить");
      }
      return res.json();
    },
    onSuccess: () => {
      setDirty(false);
      setInfo("Черновик сохранён");
    },
    onError: (err) => {
      setInfo(err instanceof Error ? err.message : "Ошибка сохранения");
    }
  });

  const publishMutation = useMutation({
    mutationFn: async () => {
      if (!initData) throw new Error("Нет initData");
      // ensure latest changes saved
      if (dirty) {
        await saveMutation.mutateAsync();
      }
      const res = await fetch("/api/landing/publish", {
        method: "POST",
        headers: { "x-telegram-init-data": initData }
      });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload?.message ?? "Не удалось опубликовать");
      }
      return res.json();
    },
    onSuccess: () => {
      setStatus("PUBLISHED");
      setInfo("Лендинг опубликован");
      void refetch();
    },
    onError: (err) => {
      setInfo(err instanceof Error ? err.message : "Ошибка публикации");
    }
  });

  useEffect(() => {
    const timer = setInterval(() => {
      if (dirty && !saveMutation.isPending) {
        void saveMutation.mutateAsync();
      }
    }, 30000);
    return () => clearInterval(timer);
  }, [dirty, saveMutation]);

  const TemplateComponent = useMemo(() => getTemplateComponent(previewTemplateSlug), [previewTemplateSlug]);

  const hero = useMemo(() => blocks.find((b) => b.type === "hero"), [blocks]);
  const about = useMemo(() => blocks.find((b) => b.type === "about"), [blocks]);
  const services = useMemo(() => blocks.find((b) => b.type === "services"), [blocks]);
  const productsBlock = useMemo(() => blocks.find((b) => b.type === "products"), [blocks]);
  const gallery = useMemo(() => blocks.find((b) => b.type === "gallery"), [blocks]);
  const partners = useMemo(() => blocks.find((b) => b.type === "partners"), [blocks]);
  const faq = useMemo(() => blocks.find((b) => b.type === "faq"), [blocks]);
  const social = useMemo(() => blocks.find((b) => b.type === "social"), [blocks]);
  const contacts = useMemo(() => blocks.find((b) => b.type === "contacts"), [blocks]);
  const schedule = useMemo(() => blocks.find((b) => b.type === "schedule"), [blocks]);
  const footer = useMemo(() => blocks.find((b) => b.type === "footer"), [blocks]);

  const renderStatus = (): JSX.Element => {
    const color = status === "PUBLISHED" ? "var(--success)" : status === "ARCHIVED" ? "var(--muted)" : "var(--primary)";
    const label = status === "PUBLISHED" ? "Опубликовано" : status === "ARCHIVED" ? "Архив" : "Черновик";
    return (
      <span style={{ color, fontWeight: 700, fontSize: 13, padding: "4px 8px", borderRadius: 8, border: `1px solid ${color}` }}>
        {label}
      </span>
    );
  };

  if (isLoading || !initData) {
    return (
      <SafeArea>
        <div style={{ padding: 16, color: "var(--muted)" }}>Загружаем данные...</div>
      </SafeArea>
    );
  }

  if (isError || !data) {
    return (
      <SafeArea>
        <div style={{ padding: 16, color: "var(--danger)" }}>Не удалось загрузить лендинг</div>
      </SafeArea>
    );
  }

  return (
    <SafeArea>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 22 }}>Редактор лендинга</h1>
          <div style={{ color: "var(--muted)", fontSize: 13 }}>Шаблон: {templateSlug}</div>
        </div>
        {renderStatus()}
      </div>

      <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
        <TabButton active={tab === "content"} onClick={() => setTab("content")}>
          Контент
        </TabButton>
        <TabButton active={tab === "design"} onClick={() => setTab("design")}>
          Дизайн
        </TabButton>
        <TabButton active={tab === "settings"} onClick={() => setTab("settings")}>
          Настройки
        </TabButton>
      </div>

      <div style={{ display: "grid", gap: 16, marginTop: 12 }}>
        <Card padded>
          <div style={{ display: "grid", gap: 10 }}>
            <label style={{ display: "grid", gap: 6 }}>
              <span style={{ fontWeight: 600 }}>Название</span>
              <input
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setDirty(true);
                }}
                maxLength={80}
                style={inputStyle()}
              />
            </label>
            <label style={{ display: "grid", gap: 6 }}>
              <span style={{ fontWeight: 600 }}>Описание</span>
              <textarea
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  setDirty(true);
                }}
                maxLength={200}
                rows={3}
                style={textareaStyle()}
              />
            </label>
          </div>
        </Card>

        {tab === "content" ? (
          <>
            <SectionTitle>Контент</SectionTitle>

            <ContentCard
              title="Hero"
              enabled={hero?.enabled !== false}
              onToggle={(v) => toggleBlock("hero", v)}
              body={
                <HeroForm
                  data={(hero?.data ?? {}) as Record<string, unknown>}
                  onChange={(next) => updateBlock("hero", () => next)}
                  landingId={data?.landing.id}
                />
              }
            />

            <ContentCard
              title="About"
              enabled={about?.enabled !== false}
              onToggle={(v) => toggleBlock("about", v)}
              body={
                <AboutForm
                  data={(about?.data ?? {}) as Record<string, unknown>}
                  onChange={(next) => updateBlock("about", () => next)}
                />
              }
            />

            <ContentCard
              title="Услуги"
              enabled={services?.enabled !== false}
              onToggle={(v) => toggleBlock("services", v)}
              body={
                <ServicesForm
                  data={(services?.data ?? {}) as Record<string, unknown>}
                  onChange={(next) => updateBlock("services", () => next)}
                  landingId={data?.landing.id}
                />
              }
            />

            <ContentCard
              title="Продукты"
              enabled={productsBlock?.enabled !== false}
              onToggle={(v) => toggleBlock("products", v)}
              body={
                <ProductsForm
                  data={(productsBlock?.data ?? {}) as Record<string, unknown>}
                  onChange={(next) => updateBlock("products", () => next)}
                  landingId={data?.landing.id}
                />
              }
            />

            <ContentCard
              title="Галерея"
              enabled={gallery?.enabled !== false}
              onToggle={(v) => toggleBlock("gallery", v)}
              body={
                <GalleryForm
                  data={(gallery?.data ?? {}) as Record<string, unknown>}
                  onChange={(next) => updateBlock("gallery", () => next)}
                  landingId={data?.landing.id}
                />
              }
            />

            <ContentCard
              title="Партнёры"
              enabled={partners?.enabled !== false}
              onToggle={(v) => toggleBlock("partners", v)}
              body={
                <PartnersForm
                  data={(partners?.data ?? {}) as Record<string, unknown>}
                  onChange={(next) => updateBlock("partners", () => next)}
                  landingId={data?.landing.id}
                />
              }
            />

            <ContentCard
              title="FAQ"
              enabled={faq?.enabled !== false}
              onToggle={(v) => toggleBlock("faq", v)}
              body={
                <FaqForm
                  data={(faq?.data ?? {}) as Record<string, unknown>}
                  onChange={(next) => updateBlock("faq", () => next)}
                />
              }
            />

            <ContentCard
              title="Соцсети"
              enabled={social?.enabled !== false}
              onToggle={(v) => toggleBlock("social", v)}
              body={
                <SocialForm
                  data={(social?.data ?? {}) as Record<string, unknown>}
                  onChange={(next) => updateBlock("social", () => next)}
                />
              }
            />

            <ContentCard
              title="Контакты"
              enabled={contacts?.enabled !== false}
              onToggle={(v) => toggleBlock("contacts", v)}
              body={
                <ContactsForm
                  data={(contacts?.data ?? {}) as Record<string, unknown>}
                  onChange={(next) => updateBlock("contacts", () => next)}
                />
              }
            />

            <ContentCard
              title="Расписание"
              enabled={schedule?.enabled !== false}
              onToggle={(v) => toggleBlock("schedule", v)}
              body={
                <ScheduleForm
                  data={(schedule?.data ?? {}) as Record<string, unknown>}
                  onChange={(next) => updateBlock("schedule", () => next)}
                  hasScheduleFeature={hasScheduleFeature}
                />
              }
            />

            <ContentCard
              title="Footer"
              enabled={footer?.enabled !== false}
              onToggle={(v) => toggleBlock("footer", v)}
              body={
                <FooterForm
                  data={(footer?.data ?? {}) as Record<string, unknown>}
                  onChange={(next) => updateBlock("footer", () => next)}
                />
              }
            />
          </>
        ) : null}

        {tab === "design" ? (
          <>
            <Card padded>
              <div style={{ display: "grid", gap: 12 }}>
                <div style={{ fontWeight: 700 }}>Предпросмотр шаблонов</div>
                <div style={{ color: "var(--muted)" }}>
                  Выберите шаблон для предпросмотра. Сохранение выбранного шаблона не подключено к API — сейчас это только
                  визуальный просмотр с вашими данными.
                </div>
                <div style={{ display: "grid", gap: 8 }}>
                  {TEMPLATE_OPTIONS.filter((tpl) => TEMPLATE_MAP[tpl.slug as keyof typeof TEMPLATE_MAP]).map((tpl) => {
                    const active = previewTemplateSlug === tpl.slug;
                    const isCurrent = templateSlug === tpl.slug;
                    return (
                      <button
                        key={tpl.slug}
                        type="button"
                        onClick={() => setPreviewTemplateSlug(tpl.slug)}
                        style={{
                          textAlign: "left",
                          padding: "12px 12px",
                          borderRadius: 12,
                          border: `1px solid ${active ? "var(--primary)" : "var(--border)"}`,
                          background: active ? "rgba(59,130,246,0.08)" : "var(--card)",
                          cursor: "pointer",
                          display: "grid",
                          gap: 4
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 8, justifyContent: "space-between" }}>
                          <span style={{ fontWeight: 700 }}>{tpl.name}</span>
                          <span
                            style={{
                              fontSize: 12,
                              padding: "2px 8px",
                              borderRadius: 999,
                              border: "1px solid var(--border)",
                              color: "var(--muted)"
                            }}
                          >
                            {tpl.badge}
                          </span>
                        </div>
                        <div style={{ color: "var(--muted)", fontSize: 13 }}>{tpl.description}</div>
                        {isCurrent ? (
                          <div style={{ color: "var(--success)", fontSize: 12, fontWeight: 600 }}>Текущий шаблон лендинга</div>
                        ) : null}
                        {active && !isCurrent ? (
                          <div style={{ color: "var(--primary)", fontSize: 12, fontWeight: 600 }}>Предпросмотр включён</div>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            </Card>

            <Card padded>
              {(() => {
                const { value: design } = getDesign(blocks);
                const updateDesign = (partial: Partial<DesignSettings>): void => {
                  const current = getDesign(blocks);
                  updateBlock("design", () => ({ ...(current.block.data ?? {}), ...partial }));
                  setDirty(true);
                };
                return (
                  <div style={{ display: "grid", gap: 12 }}>
                    <div style={{ fontWeight: 700 }}>Цвета и фон</div>
                    <div style={{ color: "var(--muted)" }}>
                      Выберите фон и цвета кнопок. Эти настройки сохраняются вместе с лендингом и не влияют на другие шаблоны.
                    </div>

                    <div style={{ display: "grid", gap: 8 }}>
                      <div style={{ fontWeight: 600 }}>Фон</div>
                      <div style={{ display: "grid", gap: 8 }}>
                        {DESIGN_BG_OPTIONS.map((opt) => {
                          const active = design.backgroundVariant === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => updateDesign({ backgroundVariant: opt.value })}
                              style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                padding: "10px 12px",
                                borderRadius: 12,
                                border: `1px solid ${active ? "var(--primary)" : "var(--border)"}`,
                                background: active ? "rgba(59,130,246,0.06)" : "var(--card)",
                                cursor: "pointer",
                                gap: 10
                              }}
                            >
                              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                <div
                                  style={{
                                    width: 42,
                                    height: 28,
                                    borderRadius: 10,
                                    background: opt.preview,
                                    border: "1px solid var(--border)"
                                  }}
                                />
                                <span style={{ fontWeight: 600 }}>{opt.name}</span>
                              </div>
                              {active ? <span style={{ color: "var(--primary)", fontWeight: 700 }}>✓</span> : null}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div style={{ display: "grid", gap: 10 }}>
                      <div style={{ fontWeight: 600 }}>Кнопки</div>
                      <div style={{ display: "grid", gap: 8 }}>
                        <label style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <span style={{ minWidth: 120 }}>Градиент слева</span>
                          <input
                            type="color"
                            value={design.accentFrom}
                            onChange={(e) => updateDesign({ accentFrom: e.target.value })}
                            style={{ width: 56, height: 32, borderRadius: 8, border: "1px solid var(--border)" }}
                          />
                        </label>
                        <label style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <span style={{ minWidth: 120 }}>Градиент справа</span>
                          <input
                            type="color"
                            value={design.accentTo}
                            onChange={(e) => updateDesign({ accentTo: e.target.value })}
                            style={{ width: 56, height: 32, borderRadius: 8, border: "1px solid var(--border)" }}
                          />
                        </label>
                        <label style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <span style={{ minWidth: 120 }}>Цвет текста</span>
                          <input
                            type="color"
                            value={design.accentText}
                            onChange={(e) => updateDesign({ accentText: e.target.value })}
                            style={{ width: 56, height: 32, borderRadius: 8, border: "1px solid var(--border)" }}
                          />
                        </label>
                      </div>

                      <div style={{ display: "grid", gap: 8 }}>
                        <label style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <span style={{ minWidth: 120 }}>Стиль</span>
                          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                            {BUTTON_STYLE_OPTIONS.map((opt) => {
                              const active = design.buttonStyle === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  onClick={() => updateDesign({ buttonStyle: opt.value })}
                                  style={{
                                    padding: "8px 12px",
                                    borderRadius: 10,
                                    border: `1px solid ${active ? "var(--primary)" : "var(--border)"}`,
                                    background: active ? "rgba(59,130,246,0.06)" : "var(--card)",
                                    cursor: "pointer",
                                    fontWeight: 600
                                  }}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                        </label>

                        <label style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <span style={{ minWidth: 120 }}>Размер</span>
                          <div style={{ display: "flex", gap: 8 }}>
                            {BUTTON_SIZE_OPTIONS.map((opt) => {
                              const active = design.buttonSize === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  onClick={() => updateDesign({ buttonSize: opt.value })}
                                  style={{
                                    width: 44,
                                    padding: "8px 0",
                                    borderRadius: 10,
                                    border: `1px solid ${active ? "var(--primary)" : "var(--border)"}`,
                                    background: active ? "rgba(59,130,246,0.06)" : "var(--card)",
                                    cursor: "pointer",
                                    fontWeight: 700
                                  }}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                        </label>

                        <label style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <span style={{ minWidth: 120 }}>Скругление</span>
                          <input
                            type="range"
                            min={6}
                            max={20}
                            step={1}
                            value={design.buttonRadius}
                            onChange={(e) => updateDesign({ buttonRadius: Number(e.target.value) })}
                            style={{ flex: 1 }}
                          />
                          <span style={{ minWidth: 38, textAlign: "right", color: "var(--muted)", fontVariantNumeric: "tabular-nums" }}>
                            {design.buttonRadius}px
                          </span>
                        </label>
                      </div>

                      <div style={{ fontWeight: 600, marginTop: 4 }}>Текст</div>
                      <div style={{ display: "grid", gap: 8 }}>
                        <label style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <span style={{ minWidth: 120 }}>Основной текст</span>
                          <input
                            type="color"
                            value={design.text}
                            onChange={(e) => updateDesign({ text: e.target.value })}
                            style={{ width: 56, height: 32, borderRadius: 8, border: "1px solid var(--border)" }}
                          />
                        </label>
                        <label style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <span style={{ minWidth: 120 }}>Подписи/Muted</span>
                          <input
                            type="color"
                            value={design.muted}
                            onChange={(e) => updateDesign({ muted: e.target.value })}
                            style={{ width: 56, height: 32, borderRadius: 8, border: "1px solid var(--border)" }}
                          />
                        </label>
                      </div>

                      <div style={{ fontWeight: 600, marginTop: 4 }}>Акцентная подложка</div>
                      <div style={{ display: "grid", gap: 6 }}>
                        <div style={{ color: "var(--muted)" }}>Прозрачный слой поверх фона для читабельности.</div>
                        <label style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <span style={{ minWidth: 120 }}>Интенсивность</span>
                          <input
                            type="range"
                            min={0}
                            max={0.6}
                            step={0.02}
                            value={design.accentOverlay}
                            onChange={(e) => updateDesign({ accentOverlay: Number(e.target.value) })}
                            style={{ flex: 1 }}
                          />
                          <span style={{ minWidth: 48, textAlign: "right", color: "var(--muted)", fontVariantNumeric: "tabular-nums" }}>
                            {(design.accentOverlay * 100).toFixed(0)}%
                          </span>
                        </label>
                      </div>

                      <div style={{ fontWeight: 600, marginTop: 4 }}>Обои</div>
                      <div style={{ display: "grid", gap: 8 }}>
                        <div style={{ color: "var(--muted)" }}>
                          Загрузите фон, который будет поверх градиента. Большие картинки могут замедлять загрузку — используйте
                          оптимизированные JPEG/WebP до 2–3MB.
                        </div>
                        <div style={{ display: "grid", gap: 6 }}>
                          <ImageUploader
                            landingId={data?.landing.id ?? ""}
                            type="wallpaper"
                            value={design.wallpaper}
                            onChange={(url) => updateDesign({ wallpaper: url })}
                            maxSize={3 * 1024 * 1024}
                          />
                          {design.wallpaper ? (
                            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                              <div
                                style={{
                                  width: 80,
                                  height: 48,
                                  borderRadius: 8,
                                  overflow: "hidden",
                                  border: "1px solid var(--border)",
                                  background: `url(${design.wallpaper}) center/cover`
                                }}
                              />
                              <button
                                type="button"
                                onClick={() => updateDesign({ wallpaper: "" })}
                                style={textButtonStyle()}
                              >
                                Очистить
                              </button>
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </Card>
          </>
        ) : null}

        {tab === "settings" ? (
          <Card padded>
            <div style={{ display: "grid", gap: 8 }}>
              <div>
                <div style={{ fontWeight: 700 }}>Slug</div>
                <div style={{ color: "var(--muted)" }}>{data.landing.slug}</div>
              </div>
              <div>
                <div style={{ fontWeight: 700 }}>Статус</div>
                <div style={{ color: "var(--muted)" }}>{status}</div>
              </div>
              <div>
                <div style={{ fontWeight: 700 }}>Фичи</div>
                <div style={{ color: "var(--muted)" }}>
                  Верификация: {data.landing.hasVerificationBadge ? "да" : "нет"} · Брендинг:{" "}
                  {data.landing.hasBrandRemoved ? "убран" : "включён"} · Запись: {hasScheduleFeature ? "доступна" : "нет"}
                </div>
              </div>
            </div>
          </Card>
        ) : null}

        <SectionTitle>Превью</SectionTitle>
        <Card padded>
          <TemplateComponent
            title={title || "Лендинг"}
            description={description}
            hasVerificationBadge={data.landing.hasVerificationBadge}
            themeVars={data.landing.template?.themeVars ?? {}}
          >
            <BlockRenderer
              blocks={blocks}
              template={{
                renderBlock: (block, context) => TemplateComponent.renderBlock?.(block, context),
                isFilled: TemplateComponent.isFilled
              }}
              context={{ hasScheduleFeature }}
            />
          </TemplateComponent>
        </Card>

        {info ? <div style={{ color: "var(--muted)" }}>{info}</div> : null}

        <div style={{ display: "flex", gap: 12 }}>
          <button
            type="button"
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending}
            style={ghostButton()}
          >
            {saveMutation.isPending ? "Сохраняем..." : dirty ? "Сохранить черновик" : "Черновик сохранён"}
          </button>
          <BigCTA onClick={() => publishMutation.mutate()} disabled={publishMutation.isPending || status === "PUBLISHED"}>
            {publishMutation.isPending ? "Публикуем..." : status === "PUBLISHED" ? "Опубликовано" : "Опубликовать"}
          </BigCTA>
        </div>
      </div>
    </SafeArea>
  );
}

function ContentCard({
  title,
  enabled,
  onToggle,
  body
}: {
  title: string;
  enabled: boolean;
  onToggle: (v: boolean) => void;
  body: React.ReactNode;
}): JSX.Element {
  return (
    <Card padded>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <div style={{ fontWeight: 700 }}>{title}</div>
        <Switch checked={enabled} onChange={onToggle} />
      </div>
      {enabled ? body : <div style={{ color: "var(--muted)" }}>Блок скрыт</div>}
    </Card>
  );
}

function TabButton({ active, children, onClick }: { active: boolean; children: React.ReactNode; onClick: () => void }): JSX.Element {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        padding: "10px 12px",
        borderRadius: 10,
        border: active ? "none" : `1px solid var(--border)`,
        background: active ? "var(--primary)" : "var(--card)",
        color: active ? "#fff" : "var(--text)",
        cursor: "pointer",
        fontWeight: 700
      }}
    >
      {children}
    </button>
  );
}

function HeroForm({
  data,
  onChange,
  landingId
}: {
  data: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
  landingId?: string;
}): JSX.Element {
  const layout = readString(data.layout) ?? "classic";

  return (
    <div style={{ display: "grid", gap: 8 }}>
      <InputField label="Заголовок" value={readString(data.title)} onChange={(v) => onChange({ ...data, title: v })} />
      <InputField label="Подзаголовок" value={readString(data.subtitle)} onChange={(v) => onChange({ ...data, subtitle: v })} />
      <label style={{ display: "grid", gap: 6 }}>
        <span style={{ fontWeight: 600 }}>Вариант шапки</span>
        <select
          value={layout}
          onChange={(e) => onChange({ ...data, layout: e.target.value })}
          style={inputStyle()}
        >
          <option value="classic">Классический</option>
          <option value="avatar-right">С аватаром справа</option>
          <option value="cover-full">Полноэкранная обложка</option>
        </select>
      </label>
      <div style={{ display: "grid", gap: 8 }}>
        <div style={{ fontWeight: 700 }}>Аватар</div>
        <ImageUploader
          landingId={landingId ?? ""}
          type="avatar"
          value={readString(data.avatarUrl) ?? ""}
          onChange={(url) => onChange({ ...data, avatarUrl: url })}
        />
      </div>
      <div style={{ display: "grid", gap: 8 }}>
        <div style={{ fontWeight: 700 }}>Обложка</div>
        <ImageUploader
          landingId={landingId ?? ""}
          type="cover"
          value={readString(data.coverUrl) ?? ""}
          onChange={(url) => onChange({ ...data, coverUrl: url })}
        />
      </div>
      <InputField label="CTA текст" value={readString(data.ctaText)} onChange={(v) => onChange({ ...data, ctaText: v })} />
      <InputField label="CTA ссылка" value={readString(data.ctaUrl)} onChange={(v) => onChange({ ...data, ctaUrl: v })} />
      <div style={{ display: "grid", gap: 6 }}>
        <div style={{ fontWeight: 700 }}>Второй CTA (link/ghost)</div>
        <InputField label="Текст" value={readString((data as Record<string, unknown>).cta2Text)} onChange={(v) => onChange({ ...data, cta2Text: v })} />
        <InputField label="Ссылка" value={readString((data as Record<string, unknown>).cta2Url)} onChange={(v) => onChange({ ...data, cta2Url: v })} />
        <label style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ minWidth: 120 }}>Иконка</span>
          <select
            value={readString((data as Record<string, unknown>).cta2Icon) ?? ""}
            onChange={(e) => onChange({ ...data, cta2Icon: e.target.value })}
            style={inputStyle()}
          >
            {CTA_ICON_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div style={{ display: "grid", gap: 6 }}>
        <div style={{ fontWeight: 700 }}>Контакты (опционально)</div>
        <InputField
          label="Телефон"
          value={readString((data as Record<string, unknown>).contactPhone)}
          onChange={(v) => onChange({ ...data, contactPhone: v })}
        />
        <InputField
          label="Email"
          value={readString((data as Record<string, unknown>).contactEmail)}
          onChange={(v) => onChange({ ...data, contactEmail: v })}
        />
        <InputField
          label="Адрес"
          value={readString((data as Record<string, unknown>).contactAddress)}
          onChange={(v) => onChange({ ...data, contactAddress: v })}
        />
      </div>
    </div>
  );
}

function AboutForm({
  data,
  onChange
}: {
  data: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
}): JSX.Element {
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <InputField label="Заголовок" value={readString(data.title) ?? "О себе"} onChange={(v) => onChange({ ...data, title: v })} />
      <TextareaField label="Текст" value={readString(data.text)} onChange={(v) => onChange({ ...data, text: v })} />
    </div>
  );
}

function ServicesForm({
  data,
  onChange,
  landingId
}: {
  data: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
  landingId?: string;
}): JSX.Element {
  const services = Array.isArray(data.services) ? [...data.services] : [];
  const layoutDensity = readString(data.layoutDensity) === "compact" ? "compact" : "comfortable";
  const cardStyle = (readString(data.cardStyle) as "shadow" | "shadowless" | "bordered" | "glass") ?? "shadow";

  const updateItem = (idx: number, next: Record<string, unknown>) => {
    const copy = [...services];
    copy[idx] = next;
    onChange({ ...data, services: copy });
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= services.length) return;
    const copy = [...services];
    const [item] = copy.splice(from, 1);
    copy.splice(to, 0, item);
    onChange({ ...data, services: copy });
  };

  const add = () => {
    onChange({
      ...data,
      services: [
        ...services,
        { id: `service-${services.length + 1}`, title: "Новая услуга", description: "", price: 0, currency: "RUB" }
      ]
    });
  };

  const remove = (idx: number) => {
    const copy = services.filter((_, i) => i !== idx);
    onChange({ ...data, services: copy });
  };

  return (
    <div style={{ display: "grid", gap: 10 }}>
      <label style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span style={{ minWidth: 120 }}>Плотность</span>
        <select value={layoutDensity} onChange={(e) => onChange({ ...data, layoutDensity: e.target.value })} style={inputStyle()}>
          <option value="comfortable">Просторно</option>
          <option value="compact">Плотно</option>
        </select>
      </label>
      <label style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span style={{ minWidth: 120 }}>Стиль карточек</span>
        <select value={cardStyle} onChange={(e) => onChange({ ...data, cardStyle: e.target.value })} style={inputStyle()}>
          <option value="shadow">С тенью</option>
          <option value="shadowless">Без тени</option>
          <option value="bordered">Бордер</option>
          <option value="glass">Glass</option>
        </select>
      </label>
      {services.map((item, idx) => {
        const record = (item ?? {}) as Record<string, unknown>;
        return (
          <Card key={idx} padded>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ fontWeight: 600, display: "flex", gap: 8, alignItems: "center" }}>
                <span>Услуга #{idx + 1}</span>
                <div style={{ display: "flex", gap: 6 }}>
                  <button type="button" onClick={() => move(idx, idx - 1)} style={textButtonStyle()}>
                    ↑
                  </button>
                  <button type="button" onClick={() => move(idx, idx + 1)} style={textButtonStyle()}>
                    ↓
                  </button>
                </div>
              </div>
              <button type="button" onClick={() => remove(idx)} style={textButtonStyle()}>
                Удалить
              </button>
            </div>
            <div style={{ display: "grid", gap: 8, marginTop: 8 }}>
              <InputField
                label="Название"
                value={readString(record.title)}
                onChange={(v) => updateItem(idx, { ...record, title: v })}
              />
              <TextareaField
                label="Описание"
                value={readString(record.description)}
                onChange={(v) => updateItem(idx, { ...record, description: v })}
              />
              <div style={{ display: "grid", gap: 6 }}>
                <div style={{ fontWeight: 700 }}>Изображение</div>
                <ImageUploader
                  landingId={landingId ?? ""}
                  type="service"
                  value={readString(record.imageUrl) ?? ""}
                  onChange={(url) => updateItem(idx, { ...record, imageUrl: url })}
                />
              </div>
              <InputField
                label="Цена (в копейках)"
                type="number"
                value={String(readNumber(record.price) ?? "")}
                onChange={(v) => updateItem(idx, { ...record, price: Number(v) || 0 })}
              />
              <InputField
                label="Валюта"
                value={readString(record.currency) ?? "RUB"}
                onChange={(v) => updateItem(idx, { ...record, currency: v || "RUB" })}
              />
              <InputField
                label="CTA текст"
                value={readString(record.ctaText)}
                onChange={(v) => updateItem(idx, { ...record, ctaText: v })}
              />
              <InputField
                label="CTA ссылка"
                value={readString(record.ctaUrl)}
                onChange={(v) => updateItem(idx, { ...record, ctaUrl: v })}
              />
            </div>
          </Card>
        );
      })}
      <button type="button" onClick={add} style={ghostButton()}>
        Добавить услугу
      </button>
    </div>
  );
}

function ProductsForm({
  data,
  onChange,
  landingId: _landingId
}: {
  data: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
  landingId?: string;
}): JSX.Element {
  const layoutDensity = readString(data.layoutDensity) === "compact" ? "compact" : "comfortable";
  const cardStyle = (readString(data.cardStyle) as "shadow" | "shadowless" | "bordered" | "glass") ?? "shadow";

  return (
    <div style={{ display: "grid", gap: 10 }}>
      <div style={{ color: "var(--muted)", fontSize: 13 }}>
        Список товаров теперь управляется в разделе «Продукты». Здесь настраиваем только внешний вид карточек на лендинге.
      </div>
      <button type="button" onClick={() => (window.location.href = "/admin/products")} style={ghostButton()}>
        Открыть раздел продуктов
      </button>
      <label style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span style={{ minWidth: 120 }}>Плотность</span>
        <select value={layoutDensity} onChange={(e) => onChange({ ...data, layoutDensity: e.target.value })} style={inputStyle()}>
          <option value="comfortable">Просторно</option>
          <option value="compact">Плотно</option>
        </select>
      </label>
      <label style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span style={{ minWidth: 120 }}>Стиль карточек</span>
        <select value={cardStyle} onChange={(e) => onChange({ ...data, cardStyle: e.target.value })} style={inputStyle()}>
          <option value="shadow">С тенью</option>
          <option value="shadowless">Без тени</option>
          <option value="bordered">Бордер</option>
          <option value="glass">Glass</option>
        </select>
      </label>
    </div>
  );
}

function GalleryForm({
  data,
  onChange,
  landingId
}: {
  data: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
  landingId?: string;
}): JSX.Element {
  const images = Array.isArray(data.images) ? [...data.images] : [];
  const layout = readString(data.layout) === "carousel" ? "carousel" : "grid";

  const update = (idx: number, value: string) => {
    const copy = [...images];
    copy[idx] = value;
    onChange({ ...data, images: copy });
  };

  const add = () => onChange({ ...data, images: [...images, ""] });
  const remove = (idx: number) => onChange({ ...data, images: images.filter((_, i) => i !== idx) });
  const move = (from: number, to: number) => {
    if (to < 0 || to >= images.length) return;
    const copy = [...images];
    const [item] = copy.splice(from, 1);
    copy.splice(to, 0, item);
    onChange({ ...data, images: copy });
  };

  return (
    <div style={{ display: "grid", gap: 8 }}>
      <label style={{ display: "grid", gap: 6 }}>
        <span style={{ fontWeight: 600 }}>Схема</span>
        <select value={layout} onChange={(e) => onChange({ ...data, layout: e.target.value })} style={inputStyle()}>
          <option value="grid">Grid</option>
          <option value="carousel">Carousel</option>
        </select>
      </label>
      {images.map((img, idx) => (
        <Card key={idx} padded>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <div style={{ fontWeight: 700, display: "flex", gap: 8, alignItems: "center" }}>
              <span>Изображение #{idx + 1}</span>
              <div style={{ display: "flex", gap: 6 }}>
                <button type="button" onClick={() => move(idx, idx - 1)} style={textButtonStyle()}>
                  ↑
                </button>
                <button type="button" onClick={() => move(idx, idx + 1)} style={textButtonStyle()}>
                  ↓
                </button>
              </div>
            </div>
            <button type="button" onClick={() => remove(idx)} style={textButtonStyle()}>
              Удалить
            </button>
          </div>
          <ImageUploader
            landingId={landingId ?? ""}
            type="gallery"
            value={String(img ?? "")}
            onChange={(url) => update(idx, url)}
          />
        </Card>
      ))}
      <button type="button" onClick={add} style={ghostButton()}>
        Добавить изображение
      </button>
    </div>
  );
}

function PartnersForm({
  data,
  onChange,
  landingId
}: {
  data: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
  landingId?: string;
}): JSX.Element {
  const partners = Array.isArray(data.partners) ? [...data.partners] : [];
  const rawLogoOverlay = (data as Record<string, unknown>).logoOverlay;
  const rawLogoRadius = (data as Record<string, unknown>).logoRadius;
  const logoRadius: number = Number.isFinite(rawLogoRadius) ? Number(rawLogoRadius) : 12;
  const logoOverlay: boolean = typeof rawLogoOverlay === "boolean" ? rawLogoOverlay : false;
  const update = (idx: number, next: Record<string, unknown>) => {
    const copy = [...partners];
    copy[idx] = next;
    onChange({ ...data, partners: copy });
  };
  const add = () => onChange({ ...data, partners: [...partners, { name: "Партнёр", logo: "", url: "" }] });
  const remove = (idx: number) => onChange({ ...data, partners: partners.filter((_, i) => i !== idx) });
  const partnerUploadType = "partner" as unknown as Parameters<typeof ImageUploader>[0]["type"];
  const move = (from: number, to: number) => {
    if (to < 0 || to >= partners.length) return;
    const copy = [...partners];
    const [item] = copy.splice(from, 1);
    copy.splice(to, 0, item);
    onChange({ ...data, partners: copy });
  };

  return (
    <div style={{ display: "grid", gap: 8 }}>
      <InputField label="Заголовок" value={readString(data.title) ?? "Партнёры"} onChange={(v) => onChange({ ...data, title: v })} />
      <label style={{ display: "grid", gap: 6 }}>
        <span style={{ fontWeight: 600 }}>Схема</span>
        <select
          value={readString(data.layout) ?? "grid"}
          onChange={(e) => onChange({ ...data, layout: e.target.value })}
          style={inputStyle()}
        >
          <option value="grid">Grid</option>
          <option value="carousel">Carousel</option>
          <option value="list">List</option>
        </select>
      </label>
      <label style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span style={{ minWidth: 140 }}>Скругление логотипов</span>
        <select
          value={logoRadius}
          onChange={(e) => onChange({ ...data, logoRadius: Number(e.target.value) })}
          style={inputStyle()}
        >
          {[8, 12, 16, 20].map((r) => (
            <option key={r} value={r}>
              {r}px
            </option>
          ))}
        </select>
      </label>
      <label style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span style={{ minWidth: 140 }}>Градиент подложки</span>
        <input
          type="checkbox"
          checked={logoOverlay}
          onChange={(e) => onChange({ ...data, logoOverlay: e.target.checked })}
          style={{ width: 18, height: 18 }}
        />
      </label>
      {partners.map((p, idx) => {
        const record = (p ?? {}) as Record<string, unknown>;
        return (
          <Card key={idx} padded>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ fontWeight: 600, display: "flex", gap: 8, alignItems: "center" }}>
                <span>Партнёр #{idx + 1}</span>
                <div style={{ display: "flex", gap: 6 }}>
                  <button type="button" onClick={() => move(idx, idx - 1)} style={textButtonStyle()}>
                    ↑
                  </button>
                  <button type="button" onClick={() => move(idx, idx + 1)} style={textButtonStyle()}>
                    ↓
                  </button>
                </div>
              </div>
              <button type="button" onClick={() => remove(idx)} style={textButtonStyle()}>
                Удалить
              </button>
            </div>
            <div style={{ display: "grid", gap: 8, marginTop: 8 }}>
              <InputField label="Название" value={readString(record.name)} onChange={(v) => update(idx, { ...record, name: v })} />
              <div style={{ display: "grid", gap: 6 }}>
                <div style={{ fontWeight: 700 }}>Логотип</div>
                <ImageUploader
                  landingId={landingId ?? ""}
                  type={partnerUploadType}
                  value={readString(record.logo) ?? ""}
                  onChange={(url) => update(idx, { ...record, logo: url })}
                  maxSize={3 * 1024 * 1024}
                />
              </div>
              <InputField label="Ссылка" value={readString(record.url)} onChange={(v) => update(idx, { ...record, url: v })} />
            </div>
          </Card>
        );
      })}
      <button type="button" onClick={add} style={ghostButton()}>
        Добавить партнёра
      </button>
    </div>
  );
}

function FaqForm({
  data,
  onChange
}: {
  data: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
}): JSX.Element {
  const items = Array.isArray(data.items) ? [...data.items] : [];
  const layoutVariant = readString(data.layoutVariant) === "tiles" ? "tiles" : "accordion";
  const accentIcon = readString(data.accentIcon) ?? "";
  const update = (idx: number, next: Record<string, unknown>) => {
    const copy = [...items];
    copy[idx] = next;
    onChange({ ...data, items: copy });
  };
  const add = () => onChange({ ...data, items: [...items, { question: "Вопрос", answer: "Ответ" }] });
  const remove = (idx: number) => onChange({ ...data, items: items.filter((_, i) => i !== idx) });

  return (
    <div style={{ display: "grid", gap: 8 }}>
      <label style={{ display: "grid", gap: 6 }}>
        <span style={{ fontWeight: 600 }}>Вариант</span>
        <select value={layoutVariant} onChange={(e) => onChange({ ...data, layoutVariant: e.target.value })} style={inputStyle()}>
          <option value="accordion">Аккордеон</option>
          <option value="tiles">Плитки</option>
        </select>
      </label>
      <label style={{ display: "grid", gap: 6 }}>
        <span style={{ fontWeight: 600 }}>Иконка акцента</span>
        <select value={accentIcon} onChange={(e) => onChange({ ...data, accentIcon: e.target.value })} style={inputStyle()}>
          {CTA_ICON_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </label>
      {items.map((item, idx) => {
        const record = (item ?? {}) as Record<string, unknown>;
        return (
          <Card key={idx} padded>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ fontWeight: 600 }}>FAQ #{idx + 1}</div>
              <button type="button" onClick={() => remove(idx)} style={textButtonStyle()}>
                Удалить
              </button>
            </div>
            <div style={{ display: "grid", gap: 8, marginTop: 8 }}>
              <InputField
                label="Вопрос"
                value={readString(record.question)}
                onChange={(v) => update(idx, { ...record, question: v })}
              />
              <TextareaField
                label="Ответ"
                value={readString(record.answer)}
                onChange={(v) => update(idx, { ...record, answer: v })}
              />
            </div>
          </Card>
        );
      })}
      <button type="button" onClick={add} style={ghostButton()}>
        Добавить вопрос
      </button>
    </div>
  );
}

function SocialForm({
  data,
  onChange
}: {
  data: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
}): JSX.Element {
  const links = Array.isArray(data.links) ? [...data.links] : [];
  const update = (idx: number, next: Record<string, unknown>) => {
    const copy = [...links];
    copy[idx] = next;
    onChange({ ...data, links: copy });
  };
  const add = () => onChange({ ...data, links: [...links, { label: "Telegram", url: "" }] });
  const remove = (idx: number) => onChange({ ...data, links: links.filter((_, i) => i !== idx) });

  return (
    <div style={{ display: "grid", gap: 8 }}>
      {links.map((item, idx) => {
        const record = (item ?? {}) as Record<string, unknown>;
        return (
          <div key={idx} style={{ display: "grid", gap: 6 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ fontWeight: 600 }}>Ссылка #{idx + 1}</div>
              <button type="button" onClick={() => remove(idx)} style={textButtonStyle()}>
                Удалить
              </button>
            </div>
            <InputField label="Текст" value={readString(record.label)} onChange={(v) => update(idx, { ...record, label: v })} />
            <InputField label="URL" value={readString(record.url)} onChange={(v) => update(idx, { ...record, url: v })} />
          </div>
        );
      })}
      <button type="button" onClick={add} style={ghostButton()}>
        Добавить ссылку
      </button>
    </div>
  );
}

function ContactsForm({
  data,
  onChange
}: {
  data: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
}): JSX.Element {
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <InputField label="Телефон" value={readString(data.phone)} onChange={(v) => onChange({ ...data, phone: v })} />
      <InputField label="Email" value={readString(data.email)} onChange={(v) => onChange({ ...data, email: v })} />
      <TextareaField label="Адрес" value={readString(data.address)} onChange={(v) => onChange({ ...data, address: v })} />
    </div>
  );
}

function ScheduleForm({
  data,
  onChange,
  hasScheduleFeature
}: {
  data: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
  hasScheduleFeature: boolean;
}): JSX.Element {
  return (
    <div style={{ display: "grid", gap: 8 }}>
      {!hasScheduleFeature ? (
        <div style={{ color: "var(--danger)", fontSize: 13 }}>Функция записи доступна в Premium или с аддоном.</div>
      ) : null}
      <InputField label="Заголовок" value={readString(data.title) ?? "Расписание"} onChange={(v) => onChange({ ...data, title: v })} />
      <TextareaField
        label="Описание"
        value={readString(data.subtitle) ?? "Выберите удобное время"}
        onChange={(v) => onChange({ ...data, subtitle: v })}
      />
    </div>
  );
}

function FooterForm({
  data,
  onChange
}: {
  data: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
}): JSX.Element {
  const links = Array.isArray(data.links) ? [...data.links] : [];
  const update = (idx: number, next: Record<string, unknown>) => {
    const copy = [...links];
    copy[idx] = next;
    onChange({ ...data, links: copy });
  };
  const add = () => onChange({ ...data, links: [...links, { label: "Telegram", url: "" }] });
  const remove = (idx: number) => onChange({ ...data, links: links.filter((_, i) => i !== idx) });

  return (
    <div style={{ display: "grid", gap: 8 }}>
      <TextareaField label="Текст" value={readString(data.text)} onChange={(v) => onChange({ ...data, text: v })} />
      {links.map((item, idx) => {
        const record = (item ?? {}) as Record<string, unknown>;
        return (
          <div key={idx} style={{ display: "grid", gap: 6 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ fontWeight: 600 }}>Ссылка #{idx + 1}</div>
              <button type="button" onClick={() => remove(idx)} style={textButtonStyle()}>
                Удалить
              </button>
            </div>
            <InputField label="Текст" value={readString(record.label)} onChange={(v) => update(idx, { ...record, label: v })} />
            <InputField label="URL" value={readString(record.url)} onChange={(v) => update(idx, { ...record, url: v })} />
          </div>
        );
      })}
      <button type="button" onClick={add} style={ghostButton()}>
        Добавить ссылку
      </button>
    </div>
  );
}

function InputField({
  label,
  value,
  onChange,
  type = "text"
}: {
  label: string;
  value?: string;
  type?: string;
  onChange: (value: string) => void;
}): JSX.Element {
  return (
    <label style={{ display: "grid", gap: 6 }}>
      <span style={{ fontWeight: 600 }}>{label}</span>
      <input value={value ?? ""} onChange={(e) => onChange(e.target.value)} type={type} style={inputStyle()} />
    </label>
  );
}

function TextareaField({
  label,
  value,
  onChange
}: {
  label: string;
  value?: string;
  onChange: (value: string) => void;
}): JSX.Element {
  return (
    <label style={{ display: "grid", gap: 6 }}>
      <span style={{ fontWeight: 600 }}>{label}</span>
      <textarea value={value ?? ""} onChange={(e) => onChange(e.target.value)} rows={3} style={textareaStyle()} />
    </label>
  );
}

function inputStyle(): React.CSSProperties {
  return {
    width: "100%",
    borderRadius: 10,
    border: "1px solid var(--border)",
    padding: "10px 12px",
    background: "var(--card)",
    color: "var(--text)"
  };
}

function textareaStyle(): React.CSSProperties {
  return {
    width: "100%",
    borderRadius: 10,
    border: "1px solid var(--border)",
    padding: "10px 12px",
    background: "var(--card)",
    color: "var(--text)",
    minHeight: 80
  };
}

function textButtonStyle(): React.CSSProperties {
  return {
    background: "transparent",
    border: "none",
    color: "var(--danger)",
    cursor: "pointer"
  };
}

function ghostButton(): React.CSSProperties {
  return {
    padding: "10px 14px",
    borderRadius: 12,
    border: `1px solid var(--border)`,
    background: "var(--card)",
    color: "var(--text)",
    cursor: "pointer",
    fontWeight: 700
  };
}

function readString(value: unknown): string | undefined {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }
  return undefined;
}

function readNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const num = Number(value);
    if (Number.isFinite(num)) return num;
  }
  return undefined;
}
