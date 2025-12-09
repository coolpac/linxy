import React from "react";

type ListProps = {
  children: React.ReactNode;
  className?: string;
};

export function List({ children, className }: ListProps): JSX.Element {
  return (
    <div
      className={className}
      style={{
        background: "var(--card)",
        borderRadius: "var(--radius)",
        boxShadow: "var(--shadow)",
        overflow: "hidden"
      }}
    >
      {children}
    </div>
  );
}

type ListItemProps = {
  left: React.ReactNode;
  right?: React.ReactNode;
  onClick?: () => void;
};

export function ListItem({ left, right, onClick }: ListItemProps): JSX.Element {
  return (
    <div
      onClick={onClick}
      style={{
        height: 60,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 16px",
        cursor: onClick ? "pointer" : "default"
      }}
    >
      <div>{left}</div>
      <div>{right}</div>
    </div>
  );
}

export function Separator({ inset = 56 }: { inset?: number }): JSX.Element {
  return <div style={{ height: 1, background: "var(--border)", marginLeft: inset }} />;
}



