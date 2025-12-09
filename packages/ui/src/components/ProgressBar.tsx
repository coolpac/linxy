import React from "react";

export function ProgressBar({ value }: { value: number }): JSX.Element {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      style={{
        width: "100%",
        height: 8,
        borderRadius: 999,
        background: "var(--border)",
        overflow: "hidden"
      }}
    >
      <div
        style={{
          width: `${clamped}%`,
          height: "100%",
          background: "rgba(0,0,0,0.25)"
        }}
      />
    </div>
  );
}



