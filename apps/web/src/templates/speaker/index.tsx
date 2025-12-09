"use client";

import type { CSSProperties, ReactNode } from "react";
import { ServiceCard } from "@/components/blocks/ServiceCard";
import { PartnersBlock } from "@/components/blocks/PartnersBlock";

type Block = { id: string; type: string; data?: Record<string, unknown> };

type Props = {
  title: string;
  description: string;
  hasVerificationBadge: boolean;
  themeVars: Record<string, unknown>;
  design?: DesignSettings;
  children: ReactNode;
};

type TemplateContext = {
  hasScheduleFeature?: boolean;
  onBookingClick?: (serviceId?: string) => void;
};

type ServiceItem = {
  id: string;
  title: string;
  description?: string;
  price?: number;
  currency?: string;
  imageUrl?: string;
  duration?: number;
  ctaEnabled?: boolean;
  ctaText?: string;
  ctaType?: "link" | "booking" | "telegram";
  ctaUrl?: string;
};

type ProductItem = {
  id: string;
  title: string;
  description?: string;
  image?: string;
  price?: number;
  oldPrice?: number;
  currency?: string;
  ctaText?: string;
  ctaUrl?: string;
  type?: "PHYSICAL" | "DIGITAL";
  digitalDelivery?: "LINK" | "MANUAL";
  digitalUrl?: string;
  digitalInstruction?: string;
};

type PartnerItem = { name: string; logo?: string; url?: string };

type ReviewItem = { name: string; text: string; avatar?: string };
type FaqItem = { question: string; answer: string };
type SocialLink = { label: string; url: string };
type ContactInfo = { phone?: string; email?: string; address?: string };
type Achievement = { label: string; value: string };
type ResultStat = { label: string; value: string };

type DesignSettings = {
  backgroundVariant?: string;
  accentFrom?: string;
  accentTo?: string;
  accentText?: string;
  text?: string;
  muted?: string;
  wallpaper?: string;
  buttonStyle?: "solid" | "outline" | "ghost";
  buttonSize?: "s" | "m" | "l";
  buttonRadius?: number;
  accentOverlay?: number;
};

type ResolvedDesign = {
  pageBg: string;
  headerBg: string;
  cardBg: string;
  cardBorder: string;
  accentFrom: string;
  accentTo: string;
  accentText: string;
  text: string;
  muted: string;
  wallpaper?: string;
  buttonStyle: "solid" | "outline" | "ghost";
  buttonSize: "s" | "m" | "l";
  buttonRadius: number;
  accentOverlay: number;
};

const DESIGN_DEFAULTS = {
  backgroundVariant: "speaker",
  accentFrom: "#a855f7",
  accentTo: "#6366f1",
  accentText: "#ffffff",
  text: "#e5e7eb",
  muted: "#cbd5e1",
  wallpaper: "",
  buttonStyle: "solid" as const,
  buttonSize: "m" as const,
  buttonRadius: 12,
  accentOverlay: 0
} as const;

function resolveAccentIcon(icon?: string): string {
  if (icon === "arrow") return "→";
  if (icon === "external") return "↗";
  if (icon === "telegram") return "✈️";
  if (icon === "spark") return "✦";
  return "•";
}

type LandingTemplateStatics = {
  renderBlock?: (block: Block, context?: TemplateContext) => ReactNode | null;
  renderBlockWithContext?: (block: Block, context?: TemplateContext) => ReactNode | null;
  isFilled?: (block: Block, context?: TemplateContext) => boolean;
};

type LandingTemplateType = ((props: Props) => JSX.Element) & LandingTemplateStatics;

function applyTheme(themeVars: Record<string, unknown>): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  Object.entries(themeVars).forEach(([key, value]) => {
    if (typeof value === "string") {
      root.style.setProperty(`--${key}`, value);
    }
  });
}

function hexToRgba(hex: string, alpha: number): string {
  const normalized = hex.replace("#", "");
  if (normalized.length !== 6) return `rgba(0,0,0,${alpha})`;
  const num = parseInt(normalized, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function resolveButtonVars(design: ResolvedDesign): Record<string, string> {
  const size = {
    s: { px: "12px", py: "10px", font: "13.5px" },
    m: { px: "14px", py: "12px", font: "14px" },
    l: { px: "18px", py: "14px", font: "15px" }
  }[design.buttonSize];

  const solid = {
    bg: `linear-gradient(135deg, ${design.accentFrom}, ${design.accentTo})`,
    border: "none",
    text: design.accentText,
    shadow: "0 16px 32px rgba(99,102,241,0.35)"
  };
  const outline = {
    bg: "transparent",
    border: `1px solid ${design.accentFrom}`,
    text: design.accentFrom,
    shadow: "none"
  };
  const ghost = {
    bg: "transparent",
    border: "1px solid transparent",
    text: design.accentFrom,
    shadow: "none"
  };

  const styles = design.buttonStyle === "outline" ? outline : design.buttonStyle === "ghost" ? ghost : solid;

  return {
    "--btn-bg": styles.bg,
    "--btn-border": styles.border,
    "--btn-text": styles.text,
    "--btn-shadow": styles.shadow,
    "--btn-padding-x": size.px,
    "--btn-padding-y": size.py,
    "--btn-font": size.font,
    "--btn-radius": `${design.buttonRadius}px`
  };
}

function buttonStyle(): CSSProperties {
  return {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "var(--btn-padding-y,12px) var(--btn-padding-x,14px)",
    borderRadius: "var(--btn-radius,12px)",
    background: "var(--btn-bg, linear-gradient(135deg,var(--accent-from,#a855f7),var(--accent-to,#6366f1)))",
    color: "var(--btn-text,var(--accent-text,#fff))",
    border: "var(--btn-border, none)",
    fontWeight: 800,
    fontSize: "var(--btn-font,14px)",
    textDecoration: "none",
    boxShadow: "var(--btn-shadow, 0 16px 32px rgba(99,102,241,0.35))"
  };
}

function secondaryButton(): CSSProperties {
  return {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    padding: "var(--btn-padding-y,12px) var(--btn-padding-x,14px)",
    borderRadius: "var(--btn-radius,12px)",
    background: "transparent",
    border: "1px solid var(--btn-text,var(--accent-from,#a855f7))",
    color: "var(--btn-text,var(--accent-from,#a855f7))",
    fontWeight: 750,
    fontSize: "var(--btn-font,14px)",
    textDecoration: "none"
  };
}

function resolveDesign(design?: DesignSettings): ResolvedDesign {
  const variant = design?.backgroundVariant ?? DESIGN_DEFAULTS.backgroundVariant;
  const accentFrom = design?.accentFrom ?? DESIGN_DEFAULTS.accentFrom;
  const accentTo = design?.accentTo ?? DESIGN_DEFAULTS.accentTo;
  const accentText = design?.accentText ?? DESIGN_DEFAULTS.accentText;
  const wallpaper = design?.wallpaper;
  const text = design?.text ?? DESIGN_DEFAULTS.text;
  const muted = design?.muted ?? DESIGN_DEFAULTS.muted;
  const buttonStyle = design?.buttonStyle ?? DESIGN_DEFAULTS.buttonStyle;
  const buttonSize = design?.buttonSize ?? DESIGN_DEFAULTS.buttonSize;
  const buttonRadius = typeof design?.buttonRadius === "number" ? design.buttonRadius : DESIGN_DEFAULTS.buttonRadius;
  const accentOverlay =
    typeof design?.accentOverlay === "number" && design.accentOverlay >= 0 && design.accentOverlay <= 1
      ? design.accentOverlay
      : DESIGN_DEFAULTS.accentOverlay;

  const variants = {
    speaker: {
      pageBg:
        "radial-gradient(120% 120% at 20% 20%, rgba(168,85,247,0.18), rgba(59,130,246,0.08)), linear-gradient(180deg,#0b1220 0%,#0f172a 60%, #0b1220 100%)",
      headerBg: "linear-gradient(135deg, rgba(15,23,42,0.85), rgba(59,130,246,0.25))",
      cardBg: "linear-gradient(135deg, rgba(255,255,255,0.08), rgba(255,255,255,0.03))",
      cardBorder: "rgba(255,255,255,0.12)",
      text,
      muted
    },
    aurora: {
      pageBg: "linear-gradient(180deg,#0b1220 0%,#0ea5e9 40%,#8b5cf6 100%)",
      headerBg: "linear-gradient(135deg,#0ea5e9 0%,#2563eb 50%,#8b5cf6 100%)",
      cardBg: "linear-gradient(135deg, rgba(255,255,255,0.09), rgba(255,255,255,0.05))",
      cardBorder: "rgba(255,255,255,0.14)",
      text,
      muted
    },
    graphite: {
      pageBg: "linear-gradient(180deg,#111827 0%,#0b1220 100%)",
      headerBg: "linear-gradient(135deg,#1f2937 0%,#111827 100%)",
      cardBg: "linear-gradient(135deg, rgba(255,255,255,0.07), rgba(255,255,255,0.03))",
      cardBorder: "rgba(255,255,255,0.1)",
      text,
      muted
    },
    sunrise: {
      pageBg: "linear-gradient(180deg,#0f172a 0%,#ff8a00 35%,#ff4d4d 100%)",
      headerBg: "linear-gradient(135deg,#1f2937 0%,#ff7a18 50%,#af002d 100%)",
      cardBg: "linear-gradient(135deg, rgba(255,255,255,0.10), rgba(255,255,255,0.06))",
      cardBorder: "rgba(255,255,255,0.16)",
      text: design?.text ?? "#0b1220",
      muted: design?.muted ?? "#1f2937"
    }
  } satisfies Record<string, { pageBg: string; headerBg: string; cardBg: string; cardBorder: string; text: string; muted: string }>;

  const picked: (typeof variants)[keyof typeof variants] =
    variants[variant as keyof typeof variants] ?? variants.speaker;

  return {
    pageBg: picked.pageBg,
    headerBg: picked.headerBg,
    cardBg: picked.cardBg,
    cardBorder: picked.cardBorder,
    accentFrom,
    accentTo,
    accentText,
    text: picked.text,
    muted: picked.muted,
    wallpaper,
    buttonStyle,
    buttonSize,
    buttonRadius,
    accentOverlay
  };
}

function LandingTemplateComponent(props: Props): JSX.Element {
  applyTheme(props.themeVars);
  const design = resolveDesign(props.design);
  const buttonVars = resolveButtonVars(design);
  const accentOverlayColor = hexToRgba(design.accentFrom, design.accentOverlay);

  const wallpaperBg =
    design.wallpaper && design.wallpaper.length > 0
      ? `linear-gradient(180deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0.6) 100%), url(${design.wallpaper}) center/cover fixed`
      : "var(--page-bg)";
  const pageBgStyle = {
    background:
      design.accentOverlay > 0 ? `linear-gradient(0deg, ${accentOverlayColor}, ${accentOverlayColor}), ${wallpaperBg}` : wallpaperBg
  };

  return (
    <div
      style={
        {
          ...pageBgStyle,
          minHeight: "100vh",
          color: "var(--text)",
          "--page-bg": design.pageBg,
          "--card-bg": design.cardBg,
          "--card-border": design.cardBorder,
          "--accent-from": design.accentFrom,
          "--accent-to": design.accentTo,
          "--accent-text": design.accentText,
          "--text": design.text,
          "--muted": design.muted,
          ...buttonVars
        } as CSSProperties
      }
    >
      <div
        style={{
          maxWidth: 860,
          margin: "0 auto",
          padding: "18px 14px 28px",
          display: "grid",
          gap: 14
        }}
      >
        <div
          style={{
          background: "var(--card-bg, linear-gradient(135deg, rgba(15,23,42,0.85), rgba(59,130,246,0.25)))",
            border: "1px solid var(--card-border, rgba(255,255,255,0.12))",
            borderRadius: 18,
            boxShadow: "0 26px 60px rgba(0,0,0,0.25)",
            padding: "18px 16px",
            display: "grid",
            gap: 8,
            backdropFilter: "blur(14px)",
            WebkitBackdropFilter: "blur(14px)",
          color: "var(--text,#fff)"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <h1 style={{ margin: 0, fontSize: 28, fontWeight: 850, letterSpacing: -0.3 }}>{props.title}</h1>
            {props.hasVerificationBadge ? (
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 22,
                  height: 22,
                  borderRadius: 6,
                background: "linear-gradient(135deg,var(--accent-from,#a855f7),var(--accent-to,#6366f1))",
                color: "var(--accent-text,#fff)",
                  fontSize: 14,
                  fontWeight: 700
                }}
              >
                ✓
              </span>
            ) : null}
          </div>
          {props.description ? (
            <p style={{ margin: 0, color: "rgba(255,255,255,0.82)", lineHeight: 1.55 }}>{props.description}</p>
          ) : null}
        </div>

        {props.children}
      </div>
    </div>
  );
}

const LandingTemplate = LandingTemplateComponent as LandingTemplateType;

LandingTemplate.renderBlock = function renderBlock(block: Block, context?: TemplateContext): ReactNode | null {
  return LandingTemplate.renderBlockWithContext?.(block, context) ?? null;
};

LandingTemplate.renderBlockWithContext = function renderBlockWithContext(
  block: Block,
  context?: TemplateContext
): ReactNode | null {
  if (block.type === "hero") return renderHero(block);
  if (block.type === "about") return renderAbout(block);
  if (block.type === "services") return renderServices(block, context);
  if (block.type === "products") return renderProducts(block);
  if (block.type === "achievements") return renderAchievements(block);
  if (block.type === "reviews") return renderReviews(block);
  if (block.type === "faq") return renderFaq(block);
  if (block.type === "social") return renderSocial(block);
  if (block.type === "contacts") return renderContacts(block);
  if (block.type === "partners") return renderPartners(block);
  if (block.type === "video") return renderVideo(block);
  if (block.type === "schedule") return renderSchedule(block, context);
  if (block.type === "footer") return renderFooter(block);
  return null;
};

LandingTemplate.isFilled = function isFilled(block: Block, context?: TemplateContext): boolean {
  if (block.type === "hero") {
    const data = (block.data ?? {}) as Record<string, unknown>;
    return Boolean(readString(data.title));
  }
  if (block.type === "about") {
    const data = (block.data ?? {}) as Record<string, unknown>;
    return Boolean(readString(data.text) || readString(data.title));
  }
  if (block.type === "services") {
    return extractServices(block).length > 0;
  }
  if (block.type === "products") {
    return extractProducts(block).length > 0;
  }
  if (block.type === "achievements") {
    return extractAchievements(block).length > 0;
  }
  if (block.type === "reviews") {
    return extractReviews(block).length > 0;
  }
  if (block.type === "faq") {
    return extractFaq(block).length > 0;
  }
  if (block.type === "social") {
    return extractSocial(block).length > 0;
  }
  if (block.type === "contacts") {
    const contacts = extractContacts(block);
    return Boolean(contacts.phone || contacts.email || contacts.address);
  }
  if (block.type === "partners") {
    return extractPartners(block).length > 0;
  }
  if (block.type === "video") {
    const data = (block.data ?? {}) as Record<string, unknown>;
    return Boolean(readString(data.url));
  }
  if (block.type === "schedule") {
    return context?.hasScheduleFeature !== false;
  }
  return true;
};

function glassCard(base?: CSSProperties): CSSProperties {
  return {
    background: "var(--card-bg, linear-gradient(135deg, rgba(255,255,255,0.12), rgba(255,255,255,0.06)))",
    border: "1px solid var(--card-border, rgba(255,255,255,0.16))",
    borderRadius: 16,
    boxShadow: "0 24px 50px rgba(0,0,0,0.18)",
    padding: "14px 12px",
    display: "grid",
    gap: 10,
    backdropFilter: "blur(14px) saturate(140%)",
    WebkitBackdropFilter: "blur(14px) saturate(140%)",
    color: "var(--text)",
    ...base
  };
}

function readString(value: unknown): string | undefined {
  if (typeof value === "string") {
    const t = value.trim();
    return t.length > 0 ? t : undefined;
  }
  return undefined;
}

function readNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  return undefined;
}

function formatPrice(price?: number, currency?: string): string | undefined {
  if (price === undefined) return undefined;
  const code = currency ?? "RUB";
  try {
    return new Intl.NumberFormat("ru-RU", { style: "currency", currency: code, maximumFractionDigits: 0 }).format(price);
  } catch {
    return `${price}`;
  }
}

function readBoolean(value: unknown): boolean | undefined {
  if (typeof value === "boolean") return value;
  return undefined;
}

function renderHero(block: Block): ReactNode | null {
  const data = (block.data ?? {}) as Record<string, unknown>;
  const title = readString(data.title);
  if (!title) return null;

  const subtitle = readString(data.subtitle);
  const photo = readString(data.photo);
  const coverUrl = readString(data.cover) ?? readString(data.coverUrl);
  const tagline = readString(data.tagline);
  const ctaText = readString(data.ctaText);
  const ctaUrl = readString(data.ctaUrl);
  const cta2Text = readString((data as Record<string, unknown>).cta2Text);
  const cta2Url = readString((data as Record<string, unknown>).cta2Url);
  const cta2Icon = readString((data as Record<string, unknown>).cta2Icon);
  const layout = (readString((data as Record<string, unknown>).layout) as "classic" | "avatar-right" | "cover-full") ?? "classic";
  const contactPhone = readString((data as Record<string, unknown>).contactPhone);
  const contactEmail = readString((data as Record<string, unknown>).contactEmail);
  const contactAddress = readString((data as Record<string, unknown>).contactAddress);
  const hasContacts = Boolean(contactPhone || contactEmail || contactAddress);

  if (layout === "cover-full") {
    return (
      <div
        style={{
          ...glassCard(),
          padding: 0,
          overflow: "hidden"
        }}
      >
        <div
          style={{
            position: "relative",
            minHeight: 260,
            background: coverUrl
              ? `linear-gradient(160deg, rgba(0,0,0,0.35), rgba(0,0,0,0.75)), url(${coverUrl}) center/cover no-repeat`
              : "linear-gradient(135deg, #0f172a, #111827)"
          }}
        >
          <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.25)" }} />
          <div style={{ position: "relative", display: "grid", gap: 10, padding: "18px 16px", maxWidth: 720 }}>
            <div style={{ fontSize: 26, fontWeight: 850, letterSpacing: -0.25, color: "#fff" }}>{title}</div>
            {tagline ? <div style={{ color: "#a855f7", fontWeight: 700 }}>{tagline}</div> : null}
            {subtitle ? <div style={{ color: "rgba(255,255,255,0.88)", lineHeight: 1.5 }}>{subtitle}</div> : null}
            {hasContacts ? (
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 8,
                  alignItems: "center",
                  color: "rgba(255,255,255,0.9)",
                  fontWeight: 700
                }}
              >
                {contactPhone ? <span>📞 {contactPhone}</span> : null}
                {contactEmail ? <span>✉️ {contactEmail}</span> : null}
                {contactAddress ? <span>📍 {contactAddress}</span> : null}
              </div>
            ) : null}
            {ctaText && ctaUrl ? (
              <a
                href={ctaUrl}
                target="_blank"
                rel="noreferrer"
                style={{ ...buttonStyle(), width: "100%", maxWidth: 360 }}
              >
                {ctaText}
              </a>
            ) : null}
            {cta2Text && cta2Url ? (
              <a href={cta2Url} target="_blank" rel="noreferrer" style={{ ...secondaryButton(), width: "100%", maxWidth: 360 }}>
                {resolveAccentIcon(cta2Icon) ? <span>{resolveAccentIcon(cta2Icon)}</span> : null}
                <span>{cta2Text}</span>
              </a>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  const showAvatar = layout === "avatar-right" && photo;

  return (
    <div
      style={{
        ...glassCard(),
        padding: "18px 16px",
        gridTemplateColumns: showAvatar ? "120px 1fr" : "1fr",
        alignItems: "center",
        gap: 14
      }}
    >
      {showAvatar ? (
        <div
          style={{
            width: 120,
            height: 120,
            borderRadius: 18,
            overflow: "hidden",
            border: "1px solid rgba(255,255,255,0.2)",
            boxShadow: "0 16px 40px rgba(0,0,0,0.2)"
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo} alt={title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </div>
      ) : null}
      <div style={{ display: "grid", gap: 8 }}>
        <div style={{ fontSize: 24, fontWeight: 850, letterSpacing: -0.2 }}>{title}</div>
        {tagline ? <div style={{ color: "#a855f7", fontWeight: 700 }}>{tagline}</div> : null}
        {subtitle ? <div style={{ color: "var(--muted)", lineHeight: 1.5 }}>{subtitle}</div> : null}
        {hasContacts ? (
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 8,
              alignItems: "center",
              color: "var(--text)",
              fontWeight: 700
            }}
          >
            {contactPhone ? <span>📞 {contactPhone}</span> : null}
            {contactEmail ? <span>✉️ {contactEmail}</span> : null}
            {contactAddress ? <span>📍 {contactAddress}</span> : null}
          </div>
        ) : null}
        {ctaText && ctaUrl ? (
          <a href={ctaUrl} target="_blank" rel="noreferrer" style={buttonStyle()}>
            {ctaText}
          </a>
        ) : null}
        {cta2Text && cta2Url ? (
          <a href={cta2Url} target="_blank" rel="noreferrer" style={secondaryButton()}>
            {resolveAccentIcon(cta2Icon) ? <span>{resolveAccentIcon(cta2Icon)}</span> : null}
            <span>{cta2Text}</span>
          </a>
        ) : null}
      </div>
    </div>
  );
}

function renderAbout(block: Block): ReactNode | null {
  const data = (block.data ?? {}) as Record<string, unknown>;
  const text = readString(data.text);
  const title = readString(data.title) ?? "Обо мне";
  if (!text) return null;

  return (
    <div style={glassCard()}>
      <div style={{ fontWeight: 820, fontSize: 16 }}>{title}</div>
      <div style={{ color: "var(--muted)", lineHeight: 1.55 }}>{text}</div>
    </div>
  );
}

function extractServices(block: Block): ServiceItem[] {
  const data = (block.data ?? {}) as Record<string, unknown>;
  if (!Array.isArray(data.services)) return [];
  return data.services.reduce<ServiceItem[]>((acc, item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return acc;
    const record = item as Record<string, unknown>;
    const title = readString(record.title);
    if (!title) return acc;
    const id = readString(record.id) ?? title;
    acc.push({
      id,
      title,
      description: readString(record.description),
      price: readNumber(record.price),
      currency: readString(record.currency),
      imageUrl: readString(record.imageUrl),
      duration: readNumber(record.duration),
      ctaEnabled: readBoolean(record.ctaEnabled) ?? true,
      ctaText: readString(record.ctaText),
      ctaType: (readString(record.ctaType) as ServiceItem["ctaType"]) ?? "link",
      ctaUrl: readString(record.ctaUrl)
    });
    return acc;
  }, []);
}

function renderServices(block: Block, context?: TemplateContext): ReactNode | null {
  const data = (block.data ?? {}) as Record<string, unknown>;
  const services = extractServices(block);
  if (services.length === 0) return null;

  const density = readString(data.layoutDensity) === "compact" ? "compact" : "comfortable";
  const cardStyleVariant = (readString(data.cardStyle) as "shadow" | "shadowless" | "bordered" | "glass") ?? "shadow";
  const gap = density === "compact" ? 8 : 10;
  const cardWrap =
    cardStyleVariant === "shadow"
      ? undefined
      : {
          padding: 8,
          borderRadius: 12,
          background:
            cardStyleVariant === "glass"
              ? "var(--card-bg, linear-gradient(135deg, rgba(255,255,255,0.12), rgba(255,255,255,0.06)))"
              : "var(--card-bg, rgba(255,255,255,0.04))",
          border:
            cardStyleVariant === "bordered" || cardStyleVariant === "glass"
              ? "1px solid var(--card-border, rgba(255,255,255,0.16))"
              : "1px solid transparent",
          boxShadow: cardStyleVariant === "shadowless" ? "none" : undefined
        };

  return (
    <div style={{ ...glassCard(), gap }}>
      <div style={{ fontWeight: 820, fontSize: 16 }}>Услуги</div>
      <div style={{ display: "grid", gap }}>
        {services.map((service) => (
          <div key={service.id} style={cardWrap}>
            <ServiceCard
              service={{
                id: service.id,
                title: service.title,
                description: service.description,
                price: service.price,
                currency: service.currency,
                image: service.imageUrl,
                duration: service.duration,
                ctaEnabled: Boolean(service.ctaEnabled),
                ctaText: service.ctaText,
                ctaType: (service.ctaType as "link" | "booking" | "telegram") ?? "link",
                ctaUrl: service.ctaUrl
              }}
              hasScheduleFeature={context?.hasScheduleFeature !== false}
              onBookingClick={(id) => context?.onBookingClick?.(id)}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function extractProducts(block: Block): ProductItem[] {
  const data = (block.data ?? {}) as Record<string, unknown>;
  if (!Array.isArray(data.products)) return [];
  return data.products.reduce<ProductItem[]>((acc, item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return acc;
    const record = item as Record<string, unknown>;
    const title = readString(record.title);
    if (!title) return acc;
    const id = readString(record.id) ?? title;
    acc.push({
      id,
      title,
      description: readString(record.description),
      image: readString(record.imageUrl) ?? readString(record.image),
      price: readNumber(record.price),
      oldPrice: readNumber(record.oldPrice),
      currency: readString(record.currency),
      ctaText: readString(record.ctaText) ?? "Купить",
      ctaUrl: readString(record.ctaUrl) ?? readString(record.digitalUrl),
      type: record.type === "DIGITAL" || record.type === "PHYSICAL" ? (record.type as "DIGITAL" | "PHYSICAL") : undefined,
      digitalDelivery: record.digitalDelivery === "LINK" || record.digitalDelivery === "MANUAL" ? (record.digitalDelivery as "LINK" | "MANUAL") : undefined,
      digitalUrl: readString(record.digitalUrl),
      digitalInstruction: readString(record.digitalInstruction)
    });
    return acc;
  }, []);
}

function renderProducts(block: Block): ReactNode | null {
  const data = (block.data ?? {}) as Record<string, unknown>;
  const products = extractProducts(block);
  if (products.length === 0) return null;

  const title = readString(data.title) ?? "Продукты";
  const density = readString(data.layoutDensity) === "compact" ? "compact" : "comfortable";
  const cardStyleVariant = (readString(data.cardStyle) as "shadow" | "shadowless" | "bordered" | "glass") ?? "shadow";
  const gap = density === "compact" ? 8 : 10;

  return (
    <div style={{ ...glassCard(), gap }}>
      <div style={{ fontWeight: 820, fontSize: 16 }}>{title}</div>
      <div style={{ display: "grid", gap }}>
        {products.map((product) => {
          const priceLabel = formatPrice(product.price, product.currency);
          const oldPriceLabel = formatPrice(product.oldPrice, product.currency);
          return (
            <div
              key={product.id}
              style={{
                display: "grid",
                gap: density === "compact" ? 8 : 10,
                padding: "12px 12px",
                borderRadius: 14,
                background:
                  cardStyleVariant === "shadow"
                    ? "var(--card-bg, linear-gradient(135deg, rgba(99,102,241,0.14), rgba(168,85,247,0.12)))"
                    : cardStyleVariant === "glass"
                      ? "linear-gradient(135deg, rgba(255,255,255,0.12), rgba(255,255,255,0.06))"
                      : "var(--card-bg, rgba(255,255,255,0.04))",
                border:
                  cardStyleVariant === "shadow"
                    ? "1px solid var(--card-border, rgba(255,255,255,0.16))"
                    : cardStyleVariant === "bordered" || cardStyleVariant === "glass"
                      ? "1px solid var(--card-border, rgba(255,255,255,0.16))"
                      : "1px solid transparent",
                boxShadow: cardStyleVariant === "shadow" ? "0 20px 40px rgba(99,102,241,0.22)" : cardStyleVariant === "shadowless" ? "none" : undefined
              }}
            >
              {product.image ? (
                <div
                  style={{
                    width: "100%",
                    height: 180,
                    borderRadius: 12,
                    overflow: "hidden",
                    border: "1px solid rgba(255,255,255,0.16)",
                    background: "rgba(12,15,25,0.6)"
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={product.image}
                    alt={product.title}
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                </div>
              ) : null}
              <div style={{ fontWeight: 820, fontSize: 17 }}>{product.title}</div>
              {product.description ? (
                <div style={{ color: "var(--muted)", lineHeight: 1.5 }}>{product.description}</div>
              ) : null}
              {priceLabel ? (
                <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
                  <div style={{ fontWeight: 850, fontSize: 18, color: "#a855f7" }}>{priceLabel}</div>
                  {oldPriceLabel ? (
                    <div style={{ color: "var(--muted)", textDecoration: "line-through", fontWeight: 700 }}>
                      {oldPriceLabel}
                    </div>
                  ) : null}
                </div>
              ) : null}
              {product.ctaUrl ? (
                <a
                  href={product.ctaUrl}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    display: "inline-flex",
                    justifyContent: "center",
                    alignItems: "center",
                    padding: "11px 12px",
                    borderRadius: 12,
                    textDecoration: "none",
                    fontWeight: 820,
                    color: "#fff",
                    background: "linear-gradient(135deg,#a855f7,#6366f1)",
                    boxShadow: "0 14px 28px rgba(99,102,241,0.28)"
                  }}
                >
                  {product.ctaText ?? "Купить"}
                </a>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// CTA rendering is handled by ServiceCard

function extractAchievements(block: Block): Achievement[] {
  const data = (block.data ?? {}) as Record<string, unknown>;
  if (!Array.isArray(data.items)) return [];
  return data.items.reduce<Achievement[]>((acc, item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return acc;
    const record = item as Record<string, unknown>;
    const label = readString(record.label);
    const value = readString(record.value);
    if (!label || !value) return acc;
    acc.push({ label, value });
    return acc;
  }, []);
}

function renderAchievements(block: Block): ReactNode | null {
  const items = extractAchievements(block);
  if (items.length === 0) return null;

  return (
    <div style={{ ...glassCard(), gap: 10 }}>
      <div style={{ fontWeight: 820, fontSize: 16 }}>Достижения</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 10 }}>
        {items.map((item) => (
          <div
            key={`${item.label}-${item.value}`}
            style={{
              padding: "12px 12px",
              borderRadius: 12,
              background: "linear-gradient(135deg, rgba(255,255,255,0.1), rgba(255,255,255,0.04))",
              border: "1px solid rgba(255,255,255,0.12)",
              textAlign: "center"
            }}
          >
            <div style={{ color: "#a855f7", fontWeight: 850, fontSize: 20 }}>{item.value}</div>
            <div style={{ color: "var(--muted)", fontSize: 13 }}>{item.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function extractReviews(block: Block): ReviewItem[] {
  const data = (block.data ?? {}) as Record<string, unknown>;
  if (!Array.isArray(data.items)) return [];
  return data.items.reduce<ReviewItem[]>((acc, item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return acc;
    const record = item as Record<string, unknown>;
    const name = readString(record.name);
    const text = readString(record.text);
    if (!name || !text) return acc;
    acc.push({ name, text, avatar: readString(record.avatar) });
    return acc;
  }, []);
}

function renderReviews(block: Block): ReactNode | null {
  const items = extractReviews(block);
  if (items.length === 0) return null;

  return (
    <div style={{ ...glassCard(), gap: 10 }}>
      <div style={{ fontWeight: 820, fontSize: 16 }}>Отзывы</div>
      <div style={{ display: "grid", gap: 10 }}>
        {items.map((item) => (
          <div
            key={item.name + item.text}
            style={{
              display: "grid",
              gridTemplateColumns: "48px 1fr",
              gap: 10,
              alignItems: "center",
              padding: "10px 12px",
              borderRadius: 12,
              border: "1px solid rgba(255,255,255,0.12)",
              background: "linear-gradient(135deg, rgba(255,255,255,0.08), rgba(255,255,255,0.03))"
            }}
          >
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: "50%",
                overflow: "hidden",
                background: "rgba(255,255,255,0.1)",
                border: "1px solid rgba(255,255,255,0.16)"
              }}
            >
              {item.avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.avatar} alt={item.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              ) : (
                <div
                  style={{
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#a855f7",
                    fontWeight: 800
                  }}
                >
                  {item.name.slice(0, 1).toUpperCase()}
                </div>
              )}
            </div>
            <div style={{ display: "grid", gap: 4 }}>
              <div style={{ fontWeight: 750 }}>{item.name}</div>
              <div style={{ color: "var(--muted)", lineHeight: 1.45 }}>{item.text}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function extractFaq(block: Block): FaqItem[] {
  const data = (block.data ?? {}) as Record<string, unknown>;
  if (!Array.isArray(data.items)) return [];
  return data.items.reduce<FaqItem[]>((acc, item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return acc;
    const record = item as Record<string, unknown>;
    const question = readString(record.question);
    const answer = readString(record.answer);
    if (!question || !answer) return acc;
    acc.push({ question, answer });
    return acc;
  }, []);
}

function renderFaq(block: Block): ReactNode | null {
  const data = (block.data ?? {}) as Record<string, unknown>;
  const items = extractFaq(block);
  if (items.length === 0) return null;

  const layout = readString(data.layoutVariant) === "tiles" ? "tiles" : "accordion";
  const accentIcon = resolveAccentIcon(readString(data.accentIcon));

  return (
    <div style={{ ...glassCard(), gap: 10 }}>
      <div style={{ fontWeight: 820, fontSize: 16 }}>FAQ</div>
      {layout === "accordion" ? (
        <div style={{ display: "grid", gap: 8 }}>
          {items.map((item) => (
            <details
              key={item.question}
              style={{
                border: "1px solid rgba(255,255,255,0.14)",
                borderRadius: 12,
                padding: "10px 12px",
                background: "linear-gradient(135deg, rgba(255,255,255,0.08), rgba(255,255,255,0.03))",
                backdropFilter: "blur(8px)"
              }}
            >
              <summary style={{ fontWeight: 760, cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                <span>{accentIcon}</span>
                <span>{item.question}</span>
              </summary>
              <div style={{ color: "var(--muted)", marginTop: 6, lineHeight: 1.45 }}>{item.answer}</div>
            </details>
          ))}
        </div>
      ) : (
        <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))" }}>
          {items.map((item) => (
            <div
              key={item.question}
              style={{
                border: "1px solid rgba(255,255,255,0.14)",
                borderRadius: 12,
                padding: "10px 12px",
                background: "linear-gradient(135deg, rgba(255,255,255,0.08), rgba(255,255,255,0.03))",
                backdropFilter: "blur(8px)",
                display: "grid",
                gap: 6
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 760 }}>
                <span>{accentIcon}</span>
                <span>{item.question}</span>
              </div>
              <div style={{ color: "var(--muted)", lineHeight: 1.45 }}>{item.answer}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function extractSocial(block: Block): SocialLink[] {
  const data = (block.data ?? {}) as Record<string, unknown>;
  if (!Array.isArray(data.links)) return [];
  return data.links.reduce<SocialLink[]>((acc, item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return acc;
    const record = item as Record<string, unknown>;
    const label = readString(record.label) ?? readString(record.type);
    const url = readString(record.url);
    if (!label || !url) return acc;
    acc.push({ label, url });
    return acc;
  }, []);
}

function renderSocial(block: Block): ReactNode | null {
  const links = extractSocial(block);
  if (links.length === 0) return null;

  return (
    <div style={{ ...glassCard(), gap: 10 }}>
      <div style={{ fontWeight: 820, fontSize: 16 }}>Соцсети</div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        {links.map((link) => (
          <a
            key={link.url}
            href={link.url}
            target="_blank"
            rel="noreferrer"
            style={{
              padding: "10px 12px",
              borderRadius: 12,
              background: "linear-gradient(135deg, rgba(255,255,255,0.1), rgba(255,255,255,0.04))",
              border: "1px solid rgba(255,255,255,0.14)",
              textDecoration: "none",
              color: "var(--text)",
              fontWeight: 750,
              backdropFilter: "blur(8px)"
            }}
          >
            {link.label}
          </a>
        ))}
      </div>
    </div>
  );
}

function extractContacts(block: Block): ContactInfo {
  const data = (block.data ?? {}) as Record<string, unknown>;
  return {
    phone: readString(data.phone),
    email: readString(data.email),
    address: readString(data.address)
  };
}

function renderContacts(block: Block): ReactNode | null {
  const contacts = extractContacts(block);
  if (!contacts.phone && !contacts.email && !contacts.address) return null;

  return (
    <div style={{ ...glassCard(), gap: 10 }}>
      <div style={{ fontWeight: 820, fontSize: 16 }}>Контакты</div>
      {contacts.phone ? (
        <a href={`tel:${contacts.phone}`} style={contactLink()}>
          📞 {contacts.phone}
        </a>
      ) : null}
      {contacts.email ? (
        <a href={`mailto:${contacts.email}`} style={contactLink()}>
          ✉️ {contacts.email}
        </a>
      ) : null}
      {contacts.address ? <div style={{ color: "var(--muted)" }}>📍 {contacts.address}</div> : null}
    </div>
  );
}

function contactLink(): CSSProperties {
  return { textDecoration: "none", color: "var(--text)", fontWeight: 750 };
}

function extractPartners(block: Block): PartnerItem[] {
  const data = (block.data ?? {}) as Record<string, unknown>;
  if (!Array.isArray(data.partners)) return [];
  return data.partners.reduce<PartnerItem[]>((acc, item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return acc;
    const record = item as Record<string, unknown>;
    const name = readString(record.name);
    if (!name) return acc;
    acc.push({
      name,
      logo: readString(record.logo) ?? readString(record.logoUrl),
      url: readString(record.url) ?? readString(record.websiteUrl)
    });
    return acc;
  }, []);
}

function renderPartners(block: Block): ReactNode | null {
  const partners = extractPartners(block);
  if (partners.length === 0) return null;

  const data = (block.data ?? {}) as Record<string, unknown>;
  const title = readString(data.title) ?? "Партнёры";
  const layoutRaw = readString(data.layout);
  const layout: "grid" | "carousel" | "list" =
    layoutRaw === "carousel" || layoutRaw === "list" ? layoutRaw : "grid";
  const logoRadius = readNumber((data as Record<string, unknown>).logoRadius) ?? 12;
  const logoOverlay = readBoolean((data as Record<string, unknown>).logoOverlay) ?? false;

  return (
    <div style={{ ...glassCard(), gap: 10 }}>
      <PartnersBlock title={title} partners={partners} layout={layout} logoRadius={logoRadius} logoOverlay={logoOverlay} />
    </div>
  );
}

function renderVideo(block: Block): ReactNode | null {
  const data = (block.data ?? {}) as Record<string, unknown>;
  const url = readString(data.url);
  const title = readString(data.title) ?? "Видео";
  if (!url) return null;

  return (
    <div style={{ ...glassCard(), gap: 10 }}>
      <div style={{ fontWeight: 820, fontSize: 16 }}>{title}</div>
      <div style={{ position: "relative", paddingBottom: "56.25%", borderRadius: 14, overflow: "hidden" }}>
        <iframe
          src={url}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            border: "none",
            background: "#0b1220"
          }}
        />
      </div>
    </div>
  );
}

function renderSchedule(block: Block, context?: TemplateContext): ReactNode | null {
  if (context?.hasScheduleFeature === false) {
    return (
      <div style={{ ...glassCard(), borderStyle: "dashed", color: "var(--muted)" }}>
        Расписание доступно на тарифе Premium.
      </div>
    );
  }

  const data = (block.data ?? {}) as Record<string, unknown>;
  const title = readString(data.title) ?? "Записаться";
  const subtitle = readString(data.subtitle) ?? "Выберите удобное время";

  return (
    <div style={{ ...glassCard(), gap: 10 }}>
      <div style={{ fontWeight: 820, fontSize: 16 }}>{title}</div>
      <div style={{ color: "var(--muted)" }}>{subtitle}</div>
      <button
        type="button"
        onClick={() => context?.onBookingClick?.()}
        style={{
          padding: "12px 14px",
          borderRadius: 12,
          border: "none",
          background: "linear-gradient(135deg,#a855f7,#6366f1)",
          color: "#fff",
          fontWeight: 820,
          boxShadow: "0 16px 32px rgba(99,102,241,0.35)"
        }}
      >
        Записаться
      </button>
    </div>
  );
}

function renderFooter(block: Block): ReactNode | null {
  const data = (block.data ?? {}) as Record<string, unknown>;
  const text = readString(data.text) ?? "Спасибо, что заглянули.";
  const links = Array.isArray(data.links)
    ? data.links.reduce<SocialLink[]>((acc, item) => {
        if (!item || typeof item !== "object" || Array.isArray(item)) return acc;
        const record = item as Record<string, unknown>;
        const label = readString(record.label);
        const url = readString(record.url);
        if (!label || !url) return acc;
        acc.push({ label, url });
        return acc;
      }, [])
    : [];

  return (
    <div style={{ textAlign: "center", color: "var(--muted)", display: "grid", gap: 6 }}>
      <div>{text}</div>
      {links.length > 0 ? (
        <div style={{ display: "flex", justifyContent: "center", gap: 10, flexWrap: "wrap" }}>
          {links.map((link) => (
            <a key={link.url} href={link.url} target="_blank" rel="noreferrer" style={contactLink()}>
              {link.label}
            </a>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export { LandingTemplate };

