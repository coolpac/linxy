"use client";

import type { CSSProperties, ReactNode } from "react";
import { ServiceCard } from "@/components/blocks/ServiceCard";
import { PartnersBlock } from "@/components/blocks/PartnersBlock";

type Block = {
  id: string;
  type: string;
  data?: Record<string, unknown>;
};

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
  price?: number;
  oldPrice?: number;
  currency?: string;
  ctaText?: string;
  ctaUrl?: string;
  image?: string;
  type?: "PHYSICAL" | "DIGITAL";
  digitalDelivery?: "LINK" | "MANUAL";
  digitalUrl?: string;
  digitalInstruction?: string;
};

type PartnerItem = { name: string; logo?: string; url?: string };
type ReviewItem = { author: string; text: string; avatar?: string; role?: string };
type ResultStat = { label: string; value: string };
type SocialLink = { label: string; url: string };
type ContactInfo = { phone?: string; email?: string; address?: string };
type FaqItem = { question: string; answer: string };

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
  backgroundVariant: "midnight",
  accentFrom: "#a855f7",
  accentTo: "#6366f1",
  accentText: "#ffffff",
  text: "#e5e7eb",
  muted: "#cbd5e1",
  wallpaper: "",
  buttonStyle: "solid" as const,
  buttonSize: "m" as const,
  buttonRadius: 14,
  accentOverlay: 0
} as const;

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
    shadow: "0 20px 38px rgba(99,102,241,0.32)"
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
    midnight: {
      pageBg: "linear-gradient(180deg,#0b1220 0%,#0f172a 40%, #0b1220 100%)",
      headerBg: "linear-gradient(135deg,#0f172a 0%,#1f2937 40%,#0b1220 100%)",
      cardBg: "linear-gradient(135deg, rgba(255,255,255,0.08), rgba(255,255,255,0.04))",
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
    variants[variant as keyof typeof variants] ?? variants.midnight;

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
      <div style={{ maxWidth: 960, margin: "0 auto", padding: "22px 16px 28px", display: "grid", gap: 16 }}>
        <header
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            flexWrap: "wrap",
            padding: "14px 12px",
            borderRadius: 18,
            background: "var(--card-bg, rgba(255,255,255,0.06))",
            border: "1px solid var(--card-border, rgba(255,255,255,0.1))",
            backdropFilter: "blur(18px) saturate(170%)",
            WebkitBackdropFilter: "blur(18px) saturate(170%)",
            boxShadow: "0 26px 52px rgba(0,0,0,0.28)"
          }}
        >
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 850, letterSpacing: -0.3, color: "#fff" }}>
            {props.title}
          </h1>
          {props.hasVerificationBadge ? (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: 22,
                height: 22,
                borderRadius: 8,
                background: "linear-gradient(135deg, #22d3ee, #a855f7)",
                color: "#0b0c14",
                fontSize: 13,
                fontWeight: 800
              }}
            >
              ✓
            </span>
          ) : null}
        </header>

        {props.description ? (
          <p style={{ margin: 0, color: "var(--muted)", maxWidth: 780, lineHeight: 1.6 }}>{props.description}</p>
        ) : null}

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
  if (block.type === "results") return renderResults(block);
  if (block.type === "reviews") return renderReviews(block);
  if (block.type === "faq") return renderFaq(block);
  if (block.type === "social") return renderSocial(block);
  if (block.type === "contacts") return renderContacts(block);
  if (block.type === "partners") return renderPartners(block);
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
  if (block.type === "results") {
    return extractResults(block).length > 0;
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
  if (block.type === "schedule") {
    return context?.hasScheduleFeature !== false;
  }
  return true;
};

function readString(value: unknown): string | undefined {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }
  return undefined;
}

function readNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  return undefined;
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
      ctaEnabled: (typeof record.ctaEnabled === "boolean" ? record.ctaEnabled : true) as boolean,
      ctaText: readString(record.ctaText),
      ctaType: (readString(record.ctaType) as ServiceItem["ctaType"]) ?? "link",
      ctaUrl: readString(record.ctaUrl)
    });
    return acc;
  }, []);
}

function glassCard(base?: CSSProperties): CSSProperties {
  return {
    background: "var(--card-bg, linear-gradient(135deg, rgba(255,255,255,0.08), rgba(255,255,255,0.03)))",
    borderRadius: 16,
    padding: "14px 14px",
    border: "1px solid var(--card-border, rgba(255,255,255,0.12))",
    boxShadow: "0 26px 52px rgba(0,0,0,0.28)",
    backdropFilter: "blur(18px) saturate(170%)",
    WebkitBackdropFilter: "blur(18px) saturate(170%)",
    display: "grid",
    gap: 10,
    color: "var(--text, #f8fafc)",
    ...base
  };
}

function accentButton(): CSSProperties {
  return {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "var(--btn-padding-y,12px) var(--btn-padding-x,14px)",
    borderRadius: "var(--btn-radius,14px)",
    background: "var(--btn-bg, linear-gradient(135deg,var(--accent-from,#a855f7),var(--accent-to,#6366f1)))",
    color: "var(--btn-text,var(--accent-text,#fff))",
    border: "var(--btn-border, none)",
    fontWeight: 800,
    fontSize: "var(--btn-font,14px)",
    textDecoration: "none",
    boxShadow: "var(--btn-shadow, 0 20px 38px rgba(99,102,241,0.32))"
  };
}

function secondaryButton(): CSSProperties {
  return {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    padding: "var(--btn-padding-y,12px) var(--btn-padding-x,14px)",
    borderRadius: "var(--btn-radius,14px)",
    background: "transparent",
    border: "1px solid var(--btn-text,var(--accent-from,#a855f7))",
    color: "var(--btn-text,var(--accent-from,#a855f7))",
    fontWeight: 750,
    fontSize: "var(--btn-font,14px)",
    textDecoration: "none"
  };
}

function resolveCtaIcon(icon?: string): string | undefined {
  if (icon === "arrow") return "→";
  if (icon === "external") return "↗";
  if (icon === "telegram") return "✈️";
  if (icon === "spark") return "✦";
  return undefined;
}

function renderHero(block: Block): ReactNode | null {
  const data = (block.data ?? {}) as Record<string, unknown>;
  const title = readString(data.title);
  if (!title) return null;

  const subtitle = readString(data.subtitle);
  const ctaText = readString(data.ctaText);
  const ctaUrl = readString(data.ctaUrl);
  const cta2Text = readString((data as Record<string, unknown>).cta2Text);
  const cta2Url = readString((data as Record<string, unknown>).cta2Url);
  const cta2Icon = readString((data as Record<string, unknown>).cta2Icon);
  const coverUrl = readString(data.coverUrl);
  const followers = readString(data.followers);
  const avatarUrl = readString((data as Record<string, unknown>).avatarUrl);
  const layout = (readString((data as Record<string, unknown>).layout) as "classic" | "avatar-right" | "cover-full") ?? "classic";
  const contactPhone = readString((data as Record<string, unknown>).contactPhone);
  const contactEmail = readString((data as Record<string, unknown>).contactEmail);
  const contactAddress = readString((data as Record<string, unknown>).contactAddress);
  const hasContacts = Boolean(contactPhone || contactEmail || contactAddress);

  if (layout === "cover-full") {
    return (
      <div
        style={{
          ...glassCard({ padding: 0, overflow: "hidden" }),
          borderRadius: 20
        }}
      >
        <div
          style={{
            position: "relative",
            minHeight: 280,
            background: coverUrl
              ? `linear-gradient(160deg, rgba(0,0,0,0.35), rgba(0,0,0,0.78)), url(${coverUrl}) center/cover no-repeat`
              : "linear-gradient(135deg, #0f172a, #111827)"
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "radial-gradient(110% 100% at 20% 20%, rgba(99,102,241,0.2), transparent)"
            }}
          />
          <div style={{ position: "relative", padding: "22px 20px", display: "grid", gap: 12, maxWidth: 780 }}>
            <div style={{ fontSize: 30, fontWeight: 900, letterSpacing: -0.35, color: "#fff" }}>{title}</div>
            {followers ? (
              <div style={{ display: "inline-flex", alignItems: "center", gap: 8, color: "#a5b4fc", fontWeight: 800 }}>
                ⭐ {followers}
              </div>
            ) : null}
            {subtitle ? <div style={{ color: "rgba(255,255,255,0.86)", lineHeight: 1.6 }}>{subtitle}</div> : null}
            {hasContacts ? (
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 8,
                  alignItems: "center",
                  color: "rgba(255,255,255,0.92)",
                  fontWeight: 700
                }}
              >
                {contactPhone ? <span>📞 {contactPhone}</span> : null}
                {contactEmail ? <span>✉️ {contactEmail}</span> : null}
                {contactAddress ? <span>📍 {contactAddress}</span> : null}
              </div>
            ) : null}
            {ctaText && ctaUrl ? (
              <a href={ctaUrl} target="_blank" rel="noreferrer" style={accentButton()}>
                {ctaText}
              </a>
            ) : null}
            {cta2Text && cta2Url ? (
              <a href={cta2Url} target="_blank" rel="noreferrer" style={secondaryButton()}>
                {resolveCtaIcon(cta2Icon) ? <span>{resolveCtaIcon(cta2Icon)}</span> : null}
                <span>{cta2Text}</span>
              </a>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  const showAvatar = layout === "avatar-right" && avatarUrl;

  return (
    <div
      style={{
        ...glassCard({ padding: 0, overflow: "hidden" }),
        borderRadius: 20
      }}
    >
      <div
        style={{
          position: "relative",
          minHeight: 300,
          background: coverUrl
            ? `linear-gradient(160deg, rgba(0,0,0,0.35), rgba(0,0,0,0.78)), url(${coverUrl}) center/cover no-repeat`
            : "linear-gradient(135deg, #0f172a, #111827)",
          display: "flex",
          gap: 16,
          alignItems: showAvatar ? "center" : "flex-start",
          flexWrap: "wrap"
        }}
      >
        <div style={{ position: "absolute", inset: 0, background: "radial-gradient(110% 100% at 20% 20%, rgba(99,102,241,0.2), transparent)" }} />
        <div style={{ position: "relative", padding: "22px 20px", display: "grid", gap: 12, maxWidth: 720, flex: 1 }}>
          <div style={{ fontSize: 30, fontWeight: 900, letterSpacing: -0.35, color: "#fff" }}>{title}</div>
          {followers ? (
            <div style={{ display: "inline-flex", alignItems: "center", gap: 8, color: "#a5b4fc", fontWeight: 800 }}>
              ⭐ {followers}
            </div>
          ) : null}
          {subtitle ? <div style={{ color: "rgba(255,255,255,0.86)", lineHeight: 1.6 }}>{subtitle}</div> : null}
          {hasContacts ? (
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 8,
                alignItems: "center",
                color: "rgba(255,255,255,0.92)",
                fontWeight: 700
              }}
            >
              {contactPhone ? <span>📞 {contactPhone}</span> : null}
              {contactEmail ? <span>✉️ {contactEmail}</span> : null}
              {contactAddress ? <span>📍 {contactAddress}</span> : null}
            </div>
          ) : null}
          {ctaText && ctaUrl ? (
            <a href={ctaUrl} target="_blank" rel="noreferrer" style={accentButton()}>
              {ctaText}
            </a>
          ) : null}
          {cta2Text && cta2Url ? (
            <a href={cta2Url} target="_blank" rel="noreferrer" style={secondaryButton()}>
              {resolveCtaIcon(cta2Icon) ? <span>{resolveCtaIcon(cta2Icon)}</span> : null}
              <span>{cta2Text}</span>
            </a>
          ) : null}
        </div>

        {showAvatar ? (
          <div style={{ position: "relative", paddingRight: 20 }}>
            <div
              style={{
                width: 110,
                height: 110,
                borderRadius: "50%",
                overflow: "hidden",
                border: "3px solid rgba(255,255,255,0.35)",
                boxShadow: "0 16px 32px rgba(0,0,0,0.35)",
                background: "rgba(255,255,255,0.08)"
              }}
            >
              <img
                src={avatarUrl ?? ""}
                alt="Avatar"
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            </div>
          </div>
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
      <div style={{ fontWeight: 850, fontSize: 18 }}>{title}</div>
      <div style={{ color: "var(--muted)", lineHeight: 1.6 }}>{text}</div>
    </div>
  );
}

function renderServices(block: Block, context?: TemplateContext): ReactNode | null {
  const data = (block.data ?? {}) as Record<string, unknown>;
  const services = extractServices(block);
  if (services.length === 0) return null;

  const density = readString(data.layoutDensity) === "compact" ? "compact" : "comfortable";
  const cardStyleVariant = (readString(data.cardStyle) as "shadow" | "shadowless" | "bordered" | "glass") ?? "shadow";
  const gap = density === "compact" ? 8 : 12;
  const cardWrap =
    cardStyleVariant === "shadow"
      ? undefined
      : {
          padding: 8,
          borderRadius: 12,
          background:
            cardStyleVariant === "glass"
              ? "var(--card-bg, linear-gradient(135deg, rgba(255,255,255,0.08), rgba(255,255,255,0.03)))"
              : "var(--card-bg, rgba(255,255,255,0.02))",
          border:
            cardStyleVariant === "bordered" || cardStyleVariant === "glass"
              ? "1px solid var(--card-border, rgba(255,255,255,0.12))"
              : "1px solid transparent",
          boxShadow: cardStyleVariant === "shadowless" ? "none" : undefined
        };

  return (
    <div style={glassCard({ gap })}>
      <div style={{ fontWeight: 850, fontSize: 18 }}>Услуги</div>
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
      price: readNumber(record.price),
      oldPrice: readNumber(record.oldPrice),
      currency: readString(record.currency),
      ctaText: readString(record.ctaText) ?? "Купить",
      ctaUrl: readString(record.ctaUrl) ?? readString(record.digitalUrl),
      image: readString(record.image),
      type: record.type === "DIGITAL" || record.type === "PHYSICAL" ? (record.type as "DIGITAL" | "PHYSICAL") : undefined,
      digitalDelivery: record.digitalDelivery === "LINK" || record.digitalDelivery === "MANUAL" ? (record.digitalDelivery as "LINK" | "MANUAL") : undefined,
      digitalUrl: readString(record.digitalUrl),
      digitalInstruction: readString(record.digitalInstruction)
    });
    return acc;
  }, []);
}

function formatPrice(price?: number, currency?: string): string | null {
  if (typeof price !== "number") return null;
  const amount = price / 100;
  const cur = currency && currency.length === 3 ? currency.toUpperCase() : "RUB";
  try {
    return new Intl.NumberFormat("ru-RU", { style: "currency", currency: cur }).format(amount);
  } catch {
    return `${amount} ${cur}`;
  }
}

function renderProducts(block: Block): ReactNode | null {
  const data = (block.data ?? {}) as Record<string, unknown>;
  const products = extractProducts(block);
  if (products.length === 0) return null;

  const density = readString(data.layoutDensity) === "compact" ? "compact" : "comfortable";
  const cardStyleVariant = (readString(data.cardStyle) as "shadow" | "shadowless" | "bordered" | "glass") ?? "shadow";
  const gap = density === "compact" ? 10 : 12;
  const cardWrap =
    cardStyleVariant === "shadow"
      ? undefined
      : {
          padding: 8,
          borderRadius: 12,
          background:
            cardStyleVariant === "glass"
              ? "linear-gradient(135deg, rgba(255,255,255,0.08), rgba(255,255,255,0.03))"
              : "var(--card-bg, rgba(255,255,255,0.02))",
          border:
            cardStyleVariant === "bordered" || cardStyleVariant === "glass"
              ? "1px solid var(--card-border, rgba(255,255,255,0.12))"
              : "1px solid transparent",
          boxShadow: cardStyleVariant === "shadowless" ? "none" : undefined
        };

  return (
    <div style={glassCard({ gap })}>
      <div style={{ fontWeight: 850, fontSize: 18 }}>Продукты и курсы</div>
      <div style={{ display: "grid", gap }}>
        {products.map((product) => (
          <div
            key={product.id}
            style={{
              borderRadius: 14,
              padding: "12px 12px",
              border: cardStyleVariant === "shadow" ? "1px solid rgba(255,255,255,0.12)" : cardWrap?.border,
              background:
                cardStyleVariant === "shadow"
                  ? "linear-gradient(135deg, rgba(255,255,255,0.06), rgba(255,255,255,0.02))"
                  : cardWrap?.background,
              display: "grid",
              gap: density === "compact" ? 8 : 10,
              boxShadow: cardStyleVariant === "shadow" ? "0 18px 32px rgba(0,0,0,0.2)" : cardWrap?.boxShadow
            }}
          >
            {product.image ? (
              <div
                style={{
                  width: "100%",
                  borderRadius: 12,
                  overflow: "hidden",
                  border: "1px solid rgba(255,255,255,0.08)",
                  boxShadow: "0 18px 32px rgba(0,0,0,0.2)"
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={product.image} alt={product.title} style={{ width: "100%", display: "block" }} />
              </div>
            ) : null}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
              <div style={{ fontWeight: 800 }}>{product.title}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                {product.oldPrice ? (
                  <span style={{ color: "var(--muted)", textDecoration: "line-through", fontWeight: 600 }}>
                    {formatPrice(product.oldPrice, product.currency)}
                  </span>
                ) : null}
                <span style={{ color: "#a855f7", fontWeight: 850 }}>
                  {formatPrice(product.price, product.currency) ?? "По запросу"}
                </span>
              </div>
            </div>
            {product.type === "DIGITAL" ? (
              <div style={{ display: "flex", gap: 8, alignItems: "center", color: "var(--muted)", fontSize: 12 }}>
                <span
                  style={{
                    padding: "2px 6px",
                    borderRadius: 8,
                    border: "1px solid rgba(255,255,255,0.14)",
                    color: "#c084fc"
                  }}
                >
                  Цифровой товар
                </span>
                <span>{product.digitalDelivery === "LINK" ? "Доступ по ссылке" : "Выдача вручную"}</span>
              </div>
            ) : null}
            {product.description ? (
              <div style={{ color: "var(--muted)", fontSize: 13.5, lineHeight: 1.5 }}>{product.description}</div>
            ) : null}
            {product.digitalDelivery === "MANUAL" && product.digitalInstruction ? (
              <div style={{ color: "var(--muted)", fontSize: 12.5, lineHeight: 1.45, background: "rgba(255,255,255,0.04)", padding: "8px 10px", borderRadius: 10 }}>
                {product.digitalInstruction}
              </div>
            ) : null}
            {product.ctaUrl ? (
              <a href={product.ctaUrl} target="_blank" rel="noreferrer" style={accentButton()}>
                {product.ctaText ?? "Купить"}
              </a>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}

function extractResults(block: Block): ResultStat[] {
  const data = (block.data ?? {}) as Record<string, unknown>;
  if (!Array.isArray(data.stats)) return [];

  return data.stats.reduce<ResultStat[]>((acc, item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return acc;
    const record = item as Record<string, unknown>;
    const label = readString(record.label);
    const value = readString(record.value);
    if (!label || !value) return acc;
    acc.push({ label, value });
    return acc;
  }, []);
}

function renderResults(block: Block): ReactNode | null {
  const data = (block.data ?? {}) as Record<string, unknown>;
  const stats = extractResults(block);
  if (stats.length === 0) return null;

  const layout = readString(data.layoutVariant) === "tiles" ? "tiles" : "cards";
  const accentIcon = resolveCtaIcon(readString(data.accentIcon)) ?? "★";

  return (
    <div style={glassCard({ gap: 10 })}>
      <div style={{ fontWeight: 850, fontSize: 18 }}>Результаты учеников</div>
      {layout === "cards" ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10 }}>
          {stats.map((stat) => (
            <div
              key={stat.label}
              style={{
                padding: "12px 12px",
                borderRadius: 12,
                border: "1px solid rgba(255,255,255,0.12)",
                background: "linear-gradient(135deg, rgba(99,102,241,0.12), rgba(236,72,153,0.08))",
                display: "grid",
                gap: 4
              }}
            >
              <div style={{ fontSize: 20, fontWeight: 900, color: "#c084fc" }}>{stat.value}</div>
              <div style={{ color: "var(--muted)" }}>{stat.label}</div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ display: "grid", gap: 8 }}>
          {stats.map((stat) => (
            <div
              key={stat.label}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "10px 12px",
                borderRadius: 12,
                border: "1px solid rgba(255,255,255,0.12)",
                background: "linear-gradient(135deg, rgba(99,102,241,0.08), rgba(236,72,153,0.06))"
              }}
            >
              <span style={{ fontWeight: 900, color: "#c084fc" }}>{accentIcon}</span>
              <div style={{ display: "grid", gap: 2 }}>
                <div style={{ fontWeight: 850 }}>{stat.value}</div>
                <div style={{ color: "var(--muted)" }}>{stat.label}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function extractReviews(block: Block): ReviewItem[] {
  const data = (block.data ?? {}) as Record<string, unknown>;
  if (!Array.isArray(data.reviews)) return [];

  return data.reviews.reduce<ReviewItem[]>((acc, item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return acc;
    const record = item as Record<string, unknown>;
    const author = readString(record.author);
    const text = readString(record.text);
    if (!author || !text) return acc;
    acc.push({
      author,
      text,
      avatar: readString(record.avatar),
      role: readString(record.role)
    });
    return acc;
  }, []);
}

function renderReviews(block: Block): ReactNode | null {
  const reviews = extractReviews(block);
  if (reviews.length === 0) return null;

  return (
    <div style={glassCard({ gap: 12 })}>
      <div style={{ fontWeight: 850, fontSize: 18 }}>Отзывы</div>
      <div style={{ display: "grid", gap: 10 }}>
        {reviews.map((review) => (
          <div
            key={review.author + review.text}
            style={{
              borderRadius: 14,
              padding: "12px 12px",
              border: "1px solid rgba(255,255,255,0.1)",
              background: "linear-gradient(135deg, rgba(255,255,255,0.05), rgba(255,255,255,0.02))",
              display: "grid",
              gap: 8
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              {review.avatar ? (
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: "50%",
                    overflow: "hidden",
                    border: "1px solid rgba(255,255,255,0.1)"
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={review.avatar} alt={review.author} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                </div>
              ) : (
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: "50%",
                    background: "linear-gradient(135deg,#6366f1,#a855f7)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 800,
                    color: "#fff"
                  }}
                >
                  {review.author.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div style={{ display: "grid", gap: 4 }}>
                <div style={{ fontWeight: 800 }}>{review.author}</div>
                {review.role ? <div style={{ color: "var(--muted)", fontSize: 12 }}>{review.role}</div> : null}
              </div>
            </div>
            <div style={{ color: "var(--muted)", lineHeight: 1.5 }}>{review.text}</div>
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
  const accentIcon = resolveCtaIcon(readString(data.accentIcon)) ?? "•";

  return (
    <div style={glassCard({ gap: 8 })}>
      <div style={{ fontWeight: 850, fontSize: 18 }}>FAQ</div>
      {layout === "accordion" ? (
        <div style={{ display: "grid", gap: 8 }}>
          {items.map((item) => (
            <details
              key={item.question}
              style={{
                padding: "10px 12px",
                borderRadius: 12,
                background: "rgba(255,255,255,0.03)",
                border: "1px solid rgba(255,255,255,0.08)"
              }}
            >
              <summary style={{ cursor: "pointer", fontWeight: 750, display: "flex", alignItems: "center", gap: 8 }}>
                <span>{accentIcon}</span>
                <span>{item.question}</span>
              </summary>
              <div style={{ color: "var(--muted)", marginTop: 6, lineHeight: 1.5 }}>{item.answer}</div>
            </details>
          ))}
        </div>
      ) : (
        <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))" }}>
          {items.map((item) => (
            <div
              key={item.question}
              style={{
                padding: "12px 12px",
                borderRadius: 12,
                background: "rgba(255,255,255,0.03)",
                border: "1px solid rgba(255,255,255,0.08)",
                display: "grid",
                gap: 6
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 750 }}>
                <span>{accentIcon}</span>
                <span>{item.question}</span>
              </div>
              <div style={{ color: "var(--muted)", lineHeight: 1.5 }}>{item.answer}</div>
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
    const label = readString(record.label);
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
    <div style={glassCard({ gap: 10 })}>
      <div style={{ fontWeight: 850, fontSize: 18 }}>Социальные сети</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
        {links.map((link) => (
          <a
            key={link.url}
            href={link.url}
            target="_blank"
            rel="noreferrer"
            style={{
              padding: "10px 12px",
              borderRadius: 12,
              border: "1px solid rgba(255,255,255,0.12)",
              background: "linear-gradient(135deg, rgba(255,255,255,0.06), rgba(255,255,255,0.02))",
              color: "#fff",
              fontWeight: 750,
              textDecoration: "none",
              boxShadow: "0 14px 28px rgba(0,0,0,0.18)"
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
    <div style={glassCard()}>
      <div style={{ fontWeight: 850, fontSize: 18 }}>Контакты</div>
      <div style={{ display: "grid", gap: 6, color: "var(--muted)" }}>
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
        {contacts.address ? <div style={{ color: "#e2e8f0" }}>📍 {contacts.address}</div> : null}
      </div>
    </div>
  );
}

function contactLink(): CSSProperties {
  return {
    color: "#e2e8f0",
    textDecoration: "none",
    fontWeight: 700
  };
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
  const rawLogoOverlay = (data as Record<string, unknown>).logoOverlay;
  const logoOverlay: boolean = typeof rawLogoOverlay === "boolean" ? rawLogoOverlay : false;

  return (
    <div style={glassCard({ gap: 10 })}>
      <PartnersBlock title={title} partners={partners} layout={layout} logoRadius={logoRadius} logoOverlay={logoOverlay} />
    </div>
  );
}

function renderSchedule(block: Block, context?: TemplateContext): ReactNode | null {
  const hasAccess = context?.hasScheduleFeature !== false;
  if (!hasAccess) {
    return (
      <div style={glassCard({ textAlign: "center" })}>
        <div style={{ fontWeight: 850, fontSize: 18 }}>Расписание</div>
        <div style={{ color: "var(--muted)" }}>Доступно в Premium</div>
      </div>
    );
  }

  const data = (block.data ?? {}) as Record<string, unknown>;
  const text = readString(data.text) ?? "Выберите удобное время и оставьте заявку";

  return (
    <div style={glassCard({ textAlign: "center", gap: 8 })}>
      <div style={{ fontWeight: 850, fontSize: 18 }}>Расписание</div>
      <div style={{ color: "var(--muted)" }}>{text}</div>
      <button
        type="button"
        onClick={() => context?.onBookingClick?.()}
        style={{
          ...accentButton(),
          width: "100%",
          border: "none",
          cursor: "pointer"
        }}
      >
        Записаться
      </button>
    </div>
  );
}

function renderFooter(block: Block): ReactNode | null {
  const data = (block.data ?? {}) as Record<string, unknown>;
  const text = readString(data.text);
  if (!text) return null;

  return (
    <div style={{ textAlign: "center", color: "var(--muted)", padding: "4px 0 10px" }}>
      <small>{text}</small>
    </div>
  );
}

export { LandingTemplate };

