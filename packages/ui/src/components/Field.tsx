import React from "react";

type FieldProps = {
  as?: "input" | "textarea";
  value?: string;
  defaultValue?: string;
  placeholder?: string;
  onChange?: (v: string) => void;
  hint?: string;
  suffix?: React.ReactNode;
};

export function Field({
  as = "input",
  value,
  defaultValue,
  placeholder,
  onChange,
  hint,
  suffix
}: FieldProps): JSX.Element {
  const control =
    as === "textarea" ? (
      <textarea
        defaultValue={defaultValue}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange?.(e.target.value)}
        style={{
          width: "100%",
          minHeight: 88,
          borderRadius: "var(--radius)",
          background: "var(--card)",
          border: `1px solid var(--border)`,
          padding: 16,
          fontSize: 17,
          lineHeight: "22px",
          color: "var(--text)",
          outline: "none"
        }}
      />
    ) : (
      <input
        defaultValue={defaultValue}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange?.(e.target.value)}
        style={{
          width: "100%",
          height: 56,
          borderRadius: "var(--radius)",
          background: "var(--card)",
          border: `1px solid var(--border)`,
          padding: "0 16px",
          fontSize: 17,
          lineHeight: "22px",
          color: "var(--text)",
          outline: "none"
        }}
      />
    );

  return (
    <div style={{ position: "relative" }}>
      {control}
      {suffix ? (
        <div
          style={{
            position: "absolute",
            right: 16,
            top: "50%",
            transform: "translateY(-50%)"
          }}
        >
          {suffix}
        </div>
      ) : null}
      {hint ? (
        <div style={{ fontSize: 15, lineHeight: "22px", color: "var(--muted)", marginTop: 8 }}>
          {hint}
        </div>
      ) : null}
    </div>
  );
}



