import React from "react";

type CellProps = {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  iconBg?: string;
  icon?: React.ReactNode;
  locked?: boolean;
  onClick?: () => void;
};

export function Cell({
  title,
  subtitle,
  right,
  iconBg = "var(--card)",
  icon,
  locked = false,
  onClick
}: CellProps): JSX.Element {
  return (
    <div
      onClick={!locked ? onClick : undefined}
      style={{
        height: 60,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 16px",
        cursor: onClick && !locked ? "pointer" : "default"
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {icon ? (
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: iconBg,
              display: "flex",
              alignItems: "center",
              justifyContent: "center"
            }}
          >
            {icon}
          </div>
        ) : null}
        <div>
          <div style={{ fontSize: 17, lineHeight: "22px", fontWeight: 500, color: "var(--text)" }}>
            {title}
          </div>
          {subtitle ? (
            <div style={{ fontSize: 15, lineHeight: "18px", color: "var(--muted)" }}>{subtitle}</div>
          ) : null}
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        {right}
        {locked ? (
          <span aria-hidden style={{ color: "rgba(0,0,0,.35)", fontSize: 14 }}>
            🔒
          </span>
        ) : (
          <span aria-hidden style={{ color: "rgba(0,0,0,.35)", fontSize: 14 }}>
            ›
          </span>
        )}
      </div>
    </div>
  );
}



