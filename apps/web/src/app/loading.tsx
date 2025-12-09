"use client";

export default function AppLoading(): JSX.Element {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        minHeight: "100vh",
        width: "100%",
        zIndex: 9999,
        display: "grid",
        placeItems: "center",
        background:
          "radial-gradient(circle at 20% 20%, rgba(59,130,246,0.08), transparent 40%), radial-gradient(circle at 80% 10%, rgba(147,51,234,0.08), transparent 35%), var(--bg)",
        padding: 16
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 460,
          background: "linear-gradient(145deg, #0b1224, #0f172a 55%, #111827)",
          color: "#e5e7eb",
          borderRadius: 18,
          padding: 22,
          boxShadow: "0 20px 48px rgba(0,0,0,0.32)",
          border: "1px solid rgba(255,255,255,0.08)",
          display: "grid",
          gap: 16
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ color: "#a5b4fc", letterSpacing: ".08em", textTransform: "uppercase", fontSize: 12 }}>Linxy</div>
          <span
            style={{
              padding: "6px 10px",
              borderRadius: 999,
              background: "rgba(255,255,255,0.08)",
              fontSize: 12,
              color: "#c7d2fe",
              fontWeight: 700
            }}
          >
            Mini App
          </span>
        </div>

        <div style={{ fontSize: 23, fontWeight: 800, color: "#fff", lineHeight: "30px" }}>Загружаем панель</div>
        <div style={{ color: "rgba(226,232,240,0.85)", fontSize: 14 }}>Пару секунд — подтягиваем данные и оформление.</div>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={spinner()} aria-hidden />
          <div
            style={{
              height: 10,
              flex: 1,
              borderRadius: 999,
              background: "rgba(255,255,255,0.08)",
              overflow: "hidden",
              position: "relative"
            }}
          >
            <div
              style={{
                position: "absolute",
                inset: 0,
                background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.25), transparent)",
                animation: "shine 1.2s ease-in-out infinite"
              }}
            />
          </div>
        </div>

        <div style={{ display: "grid", gap: 10 }}>
          <SkeletonLine />
          <SkeletonLine width="80%" />
          <SkeletonLine width="55%" />
        </div>
      </div>
      <style>
        {`@keyframes spin { from { transform: rotate(0deg);} to { transform: rotate(360deg);} }
          @keyframes shine { from { transform: translateX(-100%);} to { transform: translateX(100%);} }`}
      </style>
    </div>
  );
}

function spinner(): React.CSSProperties {
  return {
    width: 32,
    height: 32,
    borderRadius: "50%",
    border: "3px solid rgba(255,255,255,0.12)",
    borderTopColor: "var(--primary)",
    animation: "spin 1s linear infinite"
  };
}

function SkeletonLine({ width = "100%" }: { width?: string }): JSX.Element {
  return (
    <div
      style={{
        width,
        height: 12,
        borderRadius: 999,
        background: "linear-gradient(90deg, rgba(255,255,255,0.08), rgba(255,255,255,0.16), rgba(255,255,255,0.08))"
      }}
    />
  );
}
