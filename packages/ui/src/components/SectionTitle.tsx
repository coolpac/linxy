import React from "react";

export function SectionTitle({ children }: { children: React.ReactNode }): JSX.Element {
  return (
    <div
      style={{
        fontSize: 12,
        lineHeight: "14px",
        letterSpacing: ".12em",
        textTransform: "uppercase",
        color: "var(--muted)",
        marginBottom: 8
      }}
    >
      {children}
    </div>
  );
}



