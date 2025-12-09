import type { CSSProperties } from "react";

type Partner = {
  name: string;
  logo?: string;
  url?: string;
};

type Props = {
  title: string;
  partners: Partner[];
  layout?: "grid" | "carousel" | "list";
  logoRadius?: number;
  logoOverlay?: boolean;
};

const glassCard: CSSProperties = {
  borderRadius: 16,
  padding: "12px 12px",
  border: "1px solid rgba(255,255,255,0.10)",
  background: "linear-gradient(135deg, rgba(255,255,255,0.07), rgba(255,255,255,0.03))",
  boxShadow: "0 18px 42px rgba(0,0,0,0.18)",
  backdropFilter: "blur(12px) saturate(150%)",
  WebkitBackdropFilter: "blur(12px) saturate(150%)",
  color: "var(--text)"
};

export function PartnersBlock({ title, partners, layout = "grid", logoRadius, logoOverlay }: Props): JSX.Element | null {
  if (!partners || partners.length === 0) return null;

  const normalized = partners.filter((p) => Boolean(p?.name));
  if (normalized.length === 0) return null;

  return (
    <section style={{ display: "grid", gap: 12 }}>
      <div style={{ fontWeight: 850, fontSize: 16 }}>{title}</div>
      {layout === "grid" ? renderGrid(normalized, logoRadius, logoOverlay) : null}
      {layout === "carousel" ? renderCarousel(normalized, logoRadius, logoOverlay) : null}
      {layout === "list" ? renderList(normalized, logoRadius, logoOverlay) : null}
    </section>
  );
}

function renderGrid(partners: Partner[], logoRadius?: number, logoOverlay?: boolean): JSX.Element {
  return (
    <div
      style={{
        display: "grid",
        gap: 12,
        gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
        alignItems: "stretch"
      }}
    >
      {partners.map((partner) => (
        <PartnerCard key={partner.name} partner={partner} logoRadius={logoRadius} logoOverlay={logoOverlay} />
      ))}
    </div>
  );
}

function renderCarousel(partners: Partner[], logoRadius?: number, logoOverlay?: boolean): JSX.Element {
  return (
    <div style={{ display: "flex", gap: 12, overflowX: "auto", paddingBottom: 6 }}>
      {partners.map((partner) => (
        <PartnerCard
          key={partner.name}
          partner={partner}
          logoRadius={logoRadius}
          logoOverlay={logoOverlay}
          style={{ minWidth: 160, flex: "0 0 auto" }}
        />
      ))}
    </div>
  );
}

function renderList(partners: Partner[], logoRadius?: number, logoOverlay?: boolean): JSX.Element {
  return (
    <div style={{ display: "grid", gap: 10 }}>
      {partners.map((partner) => (
        <PartnerRow key={partner.name} partner={partner} logoRadius={logoRadius} logoOverlay={logoOverlay} />
      ))}
    </div>
  );
}

function PartnerCard({
  partner,
  style,
  logoRadius = 12,
  logoOverlay
}: {
  partner: Partner;
  style?: CSSProperties;
  logoRadius?: number;
  logoOverlay?: boolean;
}): JSX.Element {
  const content = (
    <div style={{ ...glassCard, textAlign: "center", display: "grid", gap: 10, ...style }}>
      {partner.logo ? (
        <div
          style={{
            width: "100%",
            aspectRatio: "1.6",
            borderRadius: logoRadius,
            overflow: "hidden",
            border: "1px solid rgba(255,255,255,0.10)",
            background: logoOverlay
              ? "linear-gradient(135deg, rgba(255,255,255,0.08), rgba(255,255,255,0.04))"
              : undefined
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={partner.logo}
            alt={partner.name}
            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
          />
        </div>
      ) : (
        <div
          style={{
            borderRadius: logoRadius,
            padding: "14px 10px",
            background: "var(--bg)",
            color: "var(--text)",
            fontWeight: 750
          }}
        >
          {partner.name}
        </div>
      )}
      <div style={{ fontWeight: 800 }}>{partner.name}</div>
    </div>
  );

  if (partner.url) {
    return (
      <a
        href={partner.url}
        target="_blank"
        rel="noreferrer"
        style={{ textDecoration: "none", color: "inherit", transition: "transform 160ms ease" }}
      >
        {content}
      </a>
    );
  }

  return content;
}

function PartnerRow({
  partner,
  logoRadius = 12,
  logoOverlay
}: {
  partner: Partner;
  logoRadius?: number;
  logoOverlay?: boolean;
}): JSX.Element {
  const content = (
    <div
      style={{
        ...glassCard,
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: "10px 12px"
      }}
    >
      {partner.logo ? (
        <div
          style={{
            width: 46,
            height: 46,
            borderRadius: logoRadius,
            overflow: "hidden",
            border: "1px solid rgba(255,255,255,0.12)",
            background: logoOverlay
              ? "linear-gradient(135deg, rgba(255,255,255,0.08), rgba(255,255,255,0.04))"
              : undefined
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={partner.logo} alt={partner.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </div>
      ) : (
        <div
          style={{
            width: 46,
            height: 46,
            borderRadius: 12,
            background: "linear-gradient(135deg, rgba(255,255,255,0.08), rgba(255,255,255,0.02))",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: 800
          }}
        >
          {partner.name.slice(0, 1).toUpperCase()}
        </div>
      )}
      <div style={{ fontWeight: 800 }}>{partner.name}</div>
    </div>
  );

  if (partner.url) {
    return (
      <a href={partner.url} target="_blank" rel="noreferrer" style={{ textDecoration: "none", color: "inherit" }}>
        {content}
      </a>
    );
  }

  return content;
}
