export type DesignSettings = {
  backgroundVariant: string;
  accentFrom: string;
  accentTo: string;
  accentText: string;
  text: string;
  muted: string;
  wallpaper: string;
};

export const DESIGN_DEFAULTS: DesignSettings = {
  backgroundVariant: "default",
  accentFrom: "var(--primary)",
  accentTo: "var(--primary)",
  accentText: "#ffffff",
  text: "var(--text)",
  muted: "var(--muted)",
  wallpaper: ""
};

export function pick(source: Record<string, string>, keys: string[], fallback: string): string {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "string" && value.trim() !== "") {
      return value;
    }
  }
  return fallback;
}

export function extractDesign(
  blocks: Array<{ id: string; type: string; enabled?: boolean; data?: Record<string, unknown> }>
): DesignSettings {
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


