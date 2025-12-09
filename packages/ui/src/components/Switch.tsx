"use client";
import React, { useState } from "react";

type SwitchProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
};

export function Switch({ checked, onChange, disabled = false }: SwitchProps): JSX.Element {
  const [isPressed, setIsPressed] = useState(false);

  const handleClick = (): void => {
    if (!disabled) {
      onChange(!checked);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      onMouseDown={() => setIsPressed(true)}
      onMouseUp={() => setIsPressed(false)}
      onMouseLeave={() => setIsPressed(false)}
      disabled={disabled}
      aria-pressed={checked}
      role="switch"
      aria-checked={checked}
      style={{
        position: "relative",
        display: "inline-flex",
        alignItems: "center",
        height: 28,
        width: 52,
        borderRadius: 999,
        border: "none",
        background: disabled
          ? "rgba(120,126,139,0.14)"
          : checked
            ? "linear-gradient(135deg, var(--primary), #5ac8fa)"
            : "rgba(120, 126, 139, 0.20)",
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.6 : 1,
        transform: isPressed ? "scale(0.97)" : "scale(1)",
        transition: "background 160ms ease, transform 120ms ease, box-shadow 150ms ease",
        boxShadow: checked
          ? "0 6px 16px rgba(24, 144, 255, 0.22)"
          : "inset 0 0 0 1px var(--border)",
        outline: "none",
        padding: 0
      }}
    >
      <span
        style={{
          display: "inline-block",
          height: 22,
          width: 22,
          borderRadius: "50%",
          background: "#fff",
          transform: checked ? "translateX(27px)" : "translateX(3px)",
          transition: "transform 170ms ease, box-shadow 150ms ease",
          boxShadow: "0 2px 6px rgba(0,0,0,0.18)"
        }}
      />
    </button>
  );
}



