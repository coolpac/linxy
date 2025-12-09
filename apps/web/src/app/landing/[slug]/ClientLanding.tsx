"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";

import { BlockRenderer } from "@/templates/shared/BlockRenderer";
import { BookingForm } from "@/components/booking/BookingForm";

type Block = { id: string; type: string; enabled?: boolean; data?: Record<string, unknown> };

type TemplateComponentProps = {
  title: string;
  description: string;
  hasVerificationBadge: boolean;
  themeVars: Record<string, unknown>;
  design?: DesignSettings;
  children: ReactNode;
};

type TemplateComponent = {
  (props: TemplateComponentProps): JSX.Element;
  renderBlock?: (block: Block, context?: TemplateContext) => ReactNode | null;
  isFilled?: (block: Block, context?: TemplateContext) => boolean;
};

type TemplateContext = {
  hasScheduleFeature?: boolean;
  onBookingClick?: (serviceId?: string) => void;
};

type LandingProps = {
  landingId: string;
  title: string;
  description: string;
  hasVerificationBadge: boolean;
  hasBrandRemoved: boolean;
  hasScheduleFeature: boolean;
  themeVars: Record<string, unknown>;
  blocks: Block[];
  TemplateComponent: TemplateComponent;
};

type ServiceOption = { id: string; title: string };

type DesignSettings = {
  backgroundVariant: string;
  accentFrom: string;
  accentTo: string;
  accentText: string;
  text: string;
  muted: string;
  wallpaper: string;
};

const DESIGN_DEFAULTS: DesignSettings = {
  backgroundVariant: "midnight",
  accentFrom: "#2563eb",
  accentTo: "#60a5fa",
  accentText: "#ffffff",
  text: "#e5e7eb",
  muted: "#cbd5e1",
  wallpaper: ""
};

export function ClientLanding({
  landingId,
  title,
  description,
  hasVerificationBadge,
  hasBrandRemoved,
  hasScheduleFeature,
  themeVars,
  blocks,
  TemplateComponent
}: LandingProps): JSX.Element {
  const [bookingOpen, setBookingOpen] = useState(false);
  const [selectedServiceId, setSelectedServiceId] = useState<string | undefined>(undefined);

  const services = useMemo<ServiceOption[]>(() => {
    const list: ServiceOption[] = [];
    blocks.forEach((block) => {
      if (block.type !== "services" || !block.data) return;
      const data = block.data as Record<string, unknown>;
      if (!Array.isArray(data.services)) return;
      data.services.forEach((item) => {
        if (!item || typeof item !== "object" || Array.isArray(item)) return;
        const record = item as Record<string, unknown>;
        const id = readString(record.id) ?? readString(record.title);
        const titleValue = readString(record.title);
        if (!titleValue || !id) return;
        list.push({ id, title: titleValue });
      });
    });
    return list;
  }, [blocks]);

  const design = useMemo(() => extractDesign(blocks), [blocks]);
  const bookingThemeVars = useMemo(
    () => ({
      "page-bg": "#0b1220",
      "card-bg": "rgba(255,255,255,0.06)",
      "card-border": "rgba(255,255,255,0.12)",
      "accent-from": design.accentFrom,
      "accent-to": design.accentTo,
      "accent-text": design.accentText,
      "overlay-bg": design.pageBg ?? "rgba(0,0,0,0.72)",
      text: design.text,
      muted: design.muted
    }),
    [design]
  );

  const onBookingClick = (serviceId?: string): void => {
    if (!hasScheduleFeature) return;
    setSelectedServiceId(serviceId);
    setBookingOpen(true);
  };

  const closeBooking = (): void => {
    setBookingOpen(false);
    setSelectedServiceId(undefined);
  };

  return (
    <div style={{ background: "var(--bg)", minHeight: "100vh" }}>
      <TemplateComponent
        title={title}
        description={description}
        hasVerificationBadge={hasVerificationBadge}
        themeVars={themeVars}
        design={design}
      >
        <BlockRenderer
          blocks={blocks}
          template={{
            renderBlock: (block, context) => TemplateComponent.renderBlock?.(block, context),
            isFilled: TemplateComponent.isFilled
          }}
          context={{
            hasScheduleFeature,
            onBookingClick
          }}
        />
        {!hasBrandRemoved ? (
          <div style={{ textAlign: "center", padding: "12px 0", color: "var(--muted)", fontSize: 13 }}>
            Создано в Linxy
          </div>
        ) : null}
      </TemplateComponent>

      <BookingForm
        isOpen={bookingOpen && hasScheduleFeature}
        landingId={landingId}
        services={services}
        defaultServiceId={selectedServiceId}
        onClose={closeBooking}
        onSuccess={closeBooking}
        themeVars={bookingThemeVars}
      />
    </div>
  );
}

function readString(value: unknown): string | undefined {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }
  return undefined;
}

function extractDesign(blocks: Block[]): DesignSettings {
  const designBlock = blocks.find((b) => b.type === "design");
  const data = (designBlock?.data ?? {}) as Record<string, unknown>;
  return {
    backgroundVariant:
      typeof data.backgroundVariant === "string" ? data.backgroundVariant : DESIGN_DEFAULTS.backgroundVariant,
    accentFrom: typeof data.accentFrom === "string" ? data.accentFrom : DESIGN_DEFAULTS.accentFrom,
    accentTo: typeof data.accentTo === "string" ? data.accentTo : DESIGN_DEFAULTS.accentTo,
    accentText: typeof data.accentText === "string" ? data.accentText : DESIGN_DEFAULTS.accentText,
    text: typeof data.text === "string" ? data.text : DESIGN_DEFAULTS.text,
    muted: typeof data.muted === "string" ? data.muted : DESIGN_DEFAULTS.muted,
    wallpaper: typeof data.wallpaper === "string" ? data.wallpaper : DESIGN_DEFAULTS.wallpaper
  };
}
