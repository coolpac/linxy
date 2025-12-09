import React from "react";

export function ProgressDots({ total = 5, current }: { total?: number; current: number }): JSX.Element {
  return (
    <div style={{ display: "flex", gap: 8, justifyContent: "center", alignItems: "center" }}>
      {Array.from({ length: total }).map((_, idx) => {
        const isActive = idx + 1 === current;
        return (
          <span
            key={idx}
            aria-hidden
            style={{
              width: isActive ? 16 : 8,
              height: 8,
              borderRadius: 999,
              background: isActive ? "var(--primary)" : "var(--border)",
              transition: "all 150ms ease"
            }}
          />
        );
      })}
    </div>
  );
}



