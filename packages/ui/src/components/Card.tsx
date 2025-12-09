import React from "react";

type CardProps = {
  children: React.ReactNode;
  className?: string;
  padded?: boolean;
  onClick?: () => void;
};

export function Card({ children, className = "", padded = false, onClick }: CardProps): JSX.Element {
  return (
    <div
      className={className.trim()}
      style={{
        background: "var(--card)",
        borderRadius: "var(--radius)",
        boxShadow: "var(--shadow)",
        overflow: "hidden",
        cursor: onClick ? "pointer" : "default"
      }}
      onClick={onClick}
    >
      {padded ? <div style={{ padding: 16 }}>{children}</div> : children}
    </div>
  );
}



