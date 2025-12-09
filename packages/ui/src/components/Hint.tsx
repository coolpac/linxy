import React from "react";

export function Hint({ children, className }: { children: React.ReactNode; className?: string }): JSX.Element {
  return (
    <div className={className} style={{ fontSize: 15, lineHeight: "22px", color: "var(--muted)" }}>
      {children}
    </div>
  );
}



