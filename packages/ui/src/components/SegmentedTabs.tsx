import React from "react";

type SegmentedTabsProps = {
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
};

export function SegmentedTabs({ options, value, onChange }: SegmentedTabsProps): JSX.Element {
  return (
    <div style={{ display: "flex", gap: 8 }}>
      {options.map((option) => {
        const isActive = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            style={{
              flex: 1,
              height: 44,
              borderRadius: 12,
              background: isActive ? "var(--primary)" : "var(--card)",
              color: isActive ? "#fff" : "var(--text)",
              border: "1px solid var(--border)",
              fontWeight: 600,
              fontSize: 15
            }}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}



