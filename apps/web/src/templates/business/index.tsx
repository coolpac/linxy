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

type PartnerItem = { name: string; logo?: string; url?: string };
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

type FaqItem = { question: string; answer: string };
type SocialLink = { label: string; url: string };
type ContactInfo = { phone?: string; email?: string; address?: string };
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

type LandingTemplateStatics = {
  renderBlock?: (block: Block, context?: TemplateContext) => ReactNode | null;
  renderBlockWithContext?: (block: Block, context?: TemplateContext) => ReactNode | null;
  isFilled?: (block: Block, context?: TemplateContext) => boolean;
};

type LandingTemplateType = ((props: Props) => JSX.Element) & LandingTemplateStatics;

const DESIGN_DEFAULTS = {
  backgroundVariant: "midnight",
  accentFrom: "#2563eb",
  accentTo: "#60a5fa",
  accentText: "#ffffff",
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

function resolveDesign(design?: DesignSettings): ResolvedDesign {
  const variant = design?.backgroundVariant ?? DESIGN_DEFAULTS.backgroundVariant;
  const accentFrom = design?.accentFrom ?? DESIGN_DEFAULTS.accentFrom;
  const accentTo = design?.accentTo ?? DESIGN_DEFAULTS.accentTo;
  const accentText = design?.accentText ?? DESIGN_DEFAULTS.accentText;
  const wallpaper = design?.wallpaper;
  const text = design?.text ?? DESIGN_DEFAULTS.accentText ?? "#e5e7eb"; // default to light text
  const muted = design?.muted ?? "#cbd5e1";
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
      text: text ?? "#e5e7eb",
      muted: muted ?? "#cbd5e1"
    },
    sunrise: {
      pageBg: "linear-gradient(180deg,#0f172a 0%,#ff8a00 35%,#ff4d4d 100%)",
      headerBg: "linear-gradient(135deg,#1f2937 0%,#ff7a18 50%,#af002d 100%)",
      cardBg: "linear-gradient(135deg, rgba(255,255,255,0.10), rgba(255,255,255,0.06))",
      cardBorder: "rgba(255,255,255,0.16)",
      text: text ?? "#0b1220",
      muted: muted ?? "#1f2937"
    },
    aurora: {
      pageBg: "linear-gradient(180deg,#0b1220 0%,#0ea5e9 40%,#8b5cf6 100%)",
      headerBg: "linear-gradient(135deg,#0ea5e9 0%,#2563eb 50%,#8b5cf6 100%)",
      cardBg: "linear-gradient(135deg, rgba(255,255,255,0.09), rgba(255,255,255,0.05))",
      cardBorder: "rgba(255,255,255,0.14)",
      text: text ?? "#e5e7eb",
      muted: muted ?? "#cbd5e1"
    },
    graphite: {
      pageBg: "linear-gradient(180deg,#111827 0%,#0b1220 100%)",
      headerBg: "linear-gradient(135deg,#1f2937 0%,#111827 100%)",
      cardBg: "linear-gradient(135deg, rgba(255,255,255,0.07), rgba(255,255,255,0.03))",
      cardBorder: "rgba(255,255,255,0.1)",
      text: text ?? "#e5e7eb",
      muted: muted ?? "#cbd5e1"
    },
    sand: {
      pageBg: "linear-gradient(180deg,#f9d976 0%,#f39f86 100%)",
      headerBg: "linear-gradient(135deg,#f9d976 0%,#f39f86 100%)",
      cardBg: "linear-gradient(135deg, rgba(255,255,255,0.22), rgba(255,255,255,0.16))",
      cardBorder: "rgba(0,0,0,0.06)",
      text: text ?? "#0f172a",
      muted: muted ?? "#334155"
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
    text: picked.text ?? "#e5e7eb",
    muted: picked.muted ?? "#cbd5e1",
    wallpaper,
    buttonStyle,
    buttonSize,
    buttonRadius,
    accentOverlay
  };
}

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
    shadow: "0 16px 32px rgba(37,99,235,0.35)"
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
    background: "var(--btn-bg, linear-gradient(135deg,var(--accent-from,#2563eb),var(--accent-to,#60a5fa)))",
    color: "var(--btn-text,var(--accent-text,#fff))",
    border: "var(--btn-border, none)",
    fontWeight: 800,
    fontSize: "var(--btn-font,14px)",
    textDecoration: "none",
    boxShadow: "var(--btn-shadow, 0 16px 32px rgba(37,99,235,0.35))"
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
    border: "1px solid var(--btn-text,var(--accent-from,#2563eb))",
    color: "var(--btn-text,var(--accent-from,#2563eb))",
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

  const headerBgStyle =
    design.wallpaper && design.wallpaper.length > 0
      ? {
          background: `linear-gradient(135deg, rgba(0,0,0,0.35), rgba(0,0,0,0.6)), url(${design.wallpaper}) center/cover`
        }
      : { background: design.headerBg };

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
          ...headerBgStyle,
          color: "#fff",
          padding: "36px 18px 28px",
          boxShadow: "0 10px 30px rgba(0,0,0,0.25)"
        }}
      >
        <div style={{ maxWidth: 820, margin: "0 auto", display: "grid", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <h1 style={{ margin: 0, fontSize: 28, fontWeight: 800 }}>{props.title}</h1>
            {props.hasVerificationBadge ? (
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 22,
                  height: 22,
                  borderRadius: 6,
                  background: "linear-gradient(135deg, #1d9bf0, #63c6ff)",
                  color: "#fff",
                  fontSize: 14,
                  fontWeight: 700
                }}
              >
                ✓
              </span>
            ) : null}
          </div>
          {props.description ? (
            <p style={{ margin: 0, color: "rgba(255,255,255,0.8)", maxWidth: 720, lineHeight: 1.5 }}>
              {props.description}
            </p>
          ) : null}
        </div>
      </div>

      <div
        style={{
          maxWidth: 820,
          margin: "0 auto",
          padding: "18px clamp(12px, 4vw, 18px) clamp(32px, 10vw, 48px)",
          display: "grid",
          gap: 14
        }}
      >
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
  if (block.type === "gallery") return renderGallery(block);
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
  if (block.type === "products") {
    return extractProducts(block).length > 0;
  }
  if (block.type === "gallery") {
    return extractImages(block).length > 0;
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
    const partners = extractPartners(block);
    return partners.length > 0;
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

function readBoolean(value: unknown): boolean | undefined {
  if (typeof value === "boolean") return value;
  return undefined;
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

function cardStyle(): CSSProperties {
  return {
    background: "var(--card-bg, linear-gradient(135deg, rgba(255,255,255,0.08), rgba(255,255,255,0.04)))",
    borderRadius: "clamp(12px, 3vw, 14px)",
    padding: "clamp(12px, 3vw, 14px)",
    boxShadow: "0 18px 48px rgba(0,0,0,0.14)",
    border: "1px solid var(--card-border, rgba(255,255,255,0.12))",
    backdropFilter: "blur(12px) saturate(150%)",
    WebkitBackdropFilter: "blur(12px) saturate(150%)",
    display: "grid",
    gap: 8,
    width: "100%",
    boxSizing: "border-box"
  };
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
          ...cardStyle(),
          padding: 0,
          overflow: "hidden",
          border: "1px solid rgba(255,255,255,0.2)",
          boxShadow: "0 24px 50px rgba(0,0,0,0.2)"
        }}
      >
        <div
          style={{
            position: "relative",
            minHeight: 260,
            background: coverUrl
              ? `linear-gradient(180deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0.5) 100%), url(${coverUrl}) center/cover no-repeat`
              : "linear-gradient(145deg,#111827,#0b1220)",
            color: "#fff",
            display: "flex",
            alignItems: "flex-end",
            padding: "clamp(16px, 6vw, 22px)"
          }}
        >
          <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }} />
          <div style={{ display: "grid", gap: 10, position: "relative", width: "100%" }}>
            <div
              style={{
                fontSize: "clamp(22px, 6vw, 28px)",
                fontWeight: 850,
                letterSpacing: -0.3,
                wordBreak: "break-word",
                textShadow: "0 10px 30px rgba(0,0,0,0.35)"
              }}
            >
              {title}
            </div>
            {subtitle ? (
              <div
                style={{
                  color: "rgba(255,255,255,0.9)",
                  lineHeight: 1.5,
                  wordBreak: "break-word",
                  textShadow: "0 8px 24px rgba(0,0,0,0.35)"
                }}
              >
                {subtitle}
              </div>
            ) : null}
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
              <a
                href={cta2Url}
                target="_blank"
                rel="noreferrer"
                style={{ ...secondaryButton(), width: "100%", maxWidth: 360 }}
              >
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
        ...cardStyle(),
        padding: 0,
        overflow: "hidden",
        border: "1px solid rgba(255,255,255,0.2)",
        boxShadow: "0 24px 50px rgba(0,0,0,0.2)"
      }}
    >
      <div
        style={{
            background: coverUrl
              ? `linear-gradient(135deg, rgba(16,24,40,0.45), rgba(15,23,42,0.75)), url(${coverUrl}) center/cover no-repeat`
              : "linear-gradient(145deg,#111827,#0b1220)",
            color: "#fff",
            padding: "clamp(16px, 5vw, 22px) clamp(14px, 5vw, 20px)",
            position: "relative",
            display: "flex",
            gap: 16,
            alignItems: showAvatar ? "center" : "flex-start",
            flexWrap: "wrap"
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "radial-gradient(120% 120% at 20% 20%, rgba(37,99,235,0.25), transparent)",
            pointerEvents: "none"
          }}
        />
        <div style={{ position: "relative", display: "grid", gap: 10, flex: 1, minWidth: 240 }}>
          <div
            style={{
              fontSize: "clamp(22px, 6vw, 28px)",
              fontWeight: 850,
              letterSpacing: -0.3,
              wordBreak: "break-word"
            }}
          >
            {title}
          </div>
          {subtitle ? (
            <div style={{ color: "rgba(255,255,255,0.85)", lineHeight: 1.5, wordBreak: "break-word" }}>{subtitle}</div>
          ) : null}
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
            <a
              href={cta2Url}
              target="_blank"
              rel="noreferrer"
              style={{ ...secondaryButton(), width: "100%", maxWidth: 360 }}
            >
              {resolveCtaIcon(cta2Icon) ? <span>{resolveCtaIcon(cta2Icon)}</span> : null}
              <span>{cta2Text}</span>
            </a>
          ) : null}
          {showAvatar ? (
            <div style={{ position: "relative" }}>
              <div
                style={{
                  width: 96,
                  height: 96,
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
    </div>
  );
}

function renderAbout(block: Block): ReactNode | null {
  const data = (block.data ?? {}) as Record<string, unknown>;
  const text = readString(data.text);
  const title = readString(data.title) ?? "О компании";
  if (!text) return null;

  return (
    <div style={cardStyle()}>
      <div style={{ fontWeight: 800, fontSize: 16 }}>{title}</div>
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
              ? "var(--card-bg, linear-gradient(135deg, rgba(255,255,255,0.08), rgba(255,255,255,0.03)))"
              : "var(--card-bg, rgba(255,255,255,0.02))",
          border:
            cardStyleVariant === "bordered" || cardStyleVariant === "glass"
              ? "1px solid var(--card-border, rgba(255,255,255,0.12))"
              : "1px solid transparent",
          boxShadow: cardStyleVariant === "shadowless" ? "none" : undefined
        };

  return (
    <div style={{ ...cardStyle(), gap }}>
      <div style={{ fontWeight: 800, fontSize: 16 }}>Услуги</div>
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

function renderProducts(block: Block): ReactNode | null {
  const data = (block.data ?? {}) as Record<string, unknown>;
  const products = extractProducts(block);
  if (products.length === 0) return null;

  const density = readString(data.layoutDensity) === "compact" ? "compact" : "comfortable";
  const cardStyleVariant = (readString(data.cardStyle) as "shadow" | "shadowless" | "bordered" | "glass") ?? "shadow";
  const gap = density === "compact" ? 10 : 12;

  return (
    <div style={{ ...cardStyle(), gap }}>
      <div style={{ fontWeight: 800, fontSize: 16 }}>Продукты и курсы</div>
      <div style={{ display: "grid", gap: cardStyleVariant === "shadow" ? 12 : gap, gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
        {products.map((product) => (
          <div
            key={product.id}
            style={{
              background:
                cardStyleVariant === "shadow"
                  ? "linear-gradient(135deg, rgba(255,255,255,0.06), rgba(255,255,255,0.02))"
                  : cardStyleVariant === "glass"
                    ? "linear-gradient(135deg, rgba(255,255,255,0.08), rgba(255,255,255,0.03))"
                    : "var(--card-bg, rgba(255,255,255,0.02))",
              border:
                cardStyleVariant === "shadow"
                  ? "1px solid rgba(255,255,255,0.08)"
                  : cardStyleVariant === "bordered" || cardStyleVariant === "glass"
                    ? "1px solid var(--card-border, rgba(255,255,255,0.12))"
                    : "1px solid transparent",
              borderRadius: 12,
              padding: "12px 12px",
              display: "grid",
              gap: density === "compact" ? 8 : 10,
              boxShadow: cardStyleVariant === "shadow" ? "0 18px 32px rgba(0,0,0,0.16)" : cardStyleVariant === "shadowless" ? "none" : undefined
            }}
          >
            {product.image ? (
              <div style={{ borderRadius: 10, overflow: "hidden", border: "1px solid rgba(255,255,255,0.08)" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={product.image} alt={product.title} style={{ width: "100%", display: "block" }} />
              </div>
            ) : null}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
              <div style={{ fontWeight: 750 }}>{product.title}</div>
              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                {product.oldPrice ? (
                  <span style={{ color: "var(--muted)", textDecoration: "line-through", fontSize: 13 }}>
                    {formatPrice(product.oldPrice, product.currency)}
                  </span>
                ) : null}
                <span style={{ color: "#38bdf8", fontWeight: 800 }}>
                  {formatPrice(product.price, product.currency) ?? "По запросу"}
                </span>
              </div>
            </div>
            {product.description ? (
              <div style={{ color: "var(--muted)", lineHeight: 1.5, fontSize: 14 }}>{product.description}</div>
            ) : null}
            {product.ctaUrl ? (
              <a
                href={product.ctaUrl}
                target="_blank"
                rel="noreferrer"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "10px 12px",
                  borderRadius: 10,
                  background: "#2563eb",
                  color: "#fff",
                  textDecoration: "none",
                  fontWeight: 700
                }}
              >
                {product.ctaText ?? "Купить"}
              </a>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}

function extractImages(block: Block): Array<{ url: string; alt?: string }> {
  const data = (block.data ?? {}) as Record<string, unknown>;
  if (!Array.isArray(data.images)) return [];
  return data.images
    .map((item) => {
      if (typeof item === "string") {
        const url = readString(item);
        return url ? { url } : null;
      }
      if (item && typeof item === "object" && !Array.isArray(item)) {
        const record = item as Record<string, unknown>;
        const url = readString(record.url);
        if (!url) return null;
        return { url, alt: readString(record.alt) };
      }
      return null;
    })
    .filter((item): item is { url: string; alt?: string } => Boolean(item));
}

function renderGallery(block: Block): ReactNode | null {
  const data = (block.data ?? {}) as Record<string, unknown>;
  const images = extractImages(block);
  if (images.length === 0) return null;

  const layout = readString(data.layout) === "carousel" ? "carousel" : "grid";

  return (
    <div style={{ ...cardStyle(), gap: 10 }}>
      <div style={{ fontWeight: 800, fontSize: 16 }}>Галерея</div>
      {layout === "grid" ? (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          {images.map((image) => (
            <div
              key={image.url}
              style={{
                borderRadius: 12,
                overflow: "hidden",
                background: "linear-gradient(135deg, rgba(255,255,255,0.05), rgba(255,255,255,0.01))",
                border: "1px solid rgba(255,255,255,0.08)"
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image.url} alt={image.alt ?? "Фото"} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </div>
          ))}
        </div>
      ) : (
        <div style={{ display: "flex", gap: 10, overflowX: "auto", paddingBottom: 4 }}>
          {images.map((image) => (
            <div
              key={image.url}
              style={{
                minWidth: 220,
                maxWidth: 280,
                flex: "0 0 auto",
                borderRadius: 12,
                overflow: "hidden",
                background: "linear-gradient(135deg, rgba(255,255,255,0.05), rgba(255,255,255,0.01))",
                border: "1px solid rgba(255,255,255,0.08)"
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image.url} alt={image.alt ?? "Фото"} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function extractFaq(block: Block): FaqItem[] {
  const data = (block.data ?? {}) as Record<string, unknown>;
  if (!Array.isArray(data.items)) return [];
  return data.items
    .map((item) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) return null;
      const record = item as Record<string, unknown>;
      const question = readString(record.question);
      const answer = readString(record.answer);
      if (!question || !answer) return null;
      return { question, answer };
    })
    .filter((item): item is FaqItem => Boolean(item));
}

function renderFaq(block: Block): ReactNode | null {
  const data = (block.data ?? {}) as Record<string, unknown>;
  const items = extractFaq(block);
  if (items.length === 0) return null;

  const layout = readString(data.layoutVariant) === "tiles" ? "tiles" : "accordion";
  const accentIcon = resolveAccentIcon(readString(data.accentIcon));

  return (
    <div style={{ ...cardStyle(), gap: 10 }}>
      <div style={{ fontWeight: 800, fontSize: 16 }}>FAQ</div>
      {layout === "accordion" ? (
        <div style={{ display: "grid", gap: 8 }}>
          {items.map((item) => (
            <details
              key={item.question}
              style={{
                border: "1px solid rgba(255,255,255,0.12)",
                borderRadius: 12,
                padding: "10px 12px",
                background: "linear-gradient(135deg, rgba(255,255,255,0.05), rgba(255,255,255,0.02))",
                backdropFilter: "blur(8px)"
              }}
            >
              <summary style={{ fontWeight: 750, cursor: "pointer", display: "flex", gap: 8, alignItems: "center" }}>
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
                border: "1px solid rgba(255,255,255,0.12)",
                borderRadius: 12,
                padding: "10px 12px",
                background: "linear-gradient(135deg, rgba(255,255,255,0.05), rgba(255,255,255,0.02))",
                display: "grid",
                gap: 6
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 750 }}>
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
  return data.links
    .map((item) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) return null;
      const record = item as Record<string, unknown>;
      const label = readString(record.label) ?? readString(record.type);
      const url = readString(record.url);
      if (!label || !url) return null;
      return { label, url };
    })
    .filter((item): item is SocialLink => Boolean(item));
}

function renderSocial(block: Block): ReactNode | null {
  const links = extractSocial(block);
  if (links.length === 0) return null;

  return (
    <div style={{ ...cardStyle(), gap: 10 }}>
      <div style={{ fontWeight: 800, fontSize: 16 }}>Мы на связи</div>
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
              background: "linear-gradient(135deg, rgba(255,255,255,0.08), rgba(255,255,255,0.04))",
              border: "1px solid rgba(255,255,255,0.12)",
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
    <div style={{ ...cardStyle(), gap: 10 }}>
      <div style={{ fontWeight: 800, fontSize: 16 }}>Контакты</div>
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
  return { textDecoration: "none", color: "var(--text)", fontWeight: 700 };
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
    <div style={{ ...cardStyle(), gap: 10 }}>
      <PartnersBlock title={title} partners={partners} layout={layout} logoRadius={logoRadius} logoOverlay={logoOverlay} />
    </div>
  );
}

function renderSchedule(block: Block, context?: TemplateContext): ReactNode | null {
  if (context?.hasScheduleFeature === false) {
    return (
      <div style={{ ...cardStyle(), borderStyle: "dashed", color: "var(--muted)" }}>
        Расписание доступно на тарифе Premium.
      </div>
    );
  }

  const data = (block.data ?? {}) as Record<string, unknown>;
  const title = readString(data.title) ?? "Расписание";
  const subtitle = readString(data.subtitle) ?? "Выберите удобное время для встречи";

  return (
    <div style={{ ...cardStyle(), gap: 10 }}>
      <div style={{ fontWeight: 800, fontSize: 16 }}>{title}</div>
      <div style={{ color: "var(--muted)" }}>{subtitle}</div>
      <button
        type="button"
        onClick={() => context?.onBookingClick?.()}
        style={buttonStyle()}
      >
        Записаться
      </button>
    </div>
  );
}

function renderFooter(block: Block): ReactNode | null {
  const data = (block.data ?? {}) as Record<string, unknown>;
  const text = readString(data.text) ?? "Спасибо, что выбрали нас.";
  const links = Array.isArray(data.links)
    ? data.links
        .map((item) => {
          if (!item || typeof item !== "object" || Array.isArray(item)) return null;
          const record = item as Record<string, unknown>;
          const label = readString(record.label);
          const url = readString(record.url);
          if (!label || !url) return null;
          return { label, url };
        })
        .filter((item): item is SocialLink => Boolean(item))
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

