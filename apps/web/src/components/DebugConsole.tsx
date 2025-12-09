"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type LogEntry = { level: "log" | "warn" | "error"; message: string; time: string };
type DebugConsoleProps = { initiallyOpen?: boolean };

export function DebugConsole({ initiallyOpen = false }: DebugConsoleProps): JSX.Element {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [open, setOpen] = useState(initiallyOpen);
  const hasLoggedMount = useRef(false);

  useEffect(() => {
    const origLog = console.log;
    const origWarn = console.warn;
    const origError = console.error;

    const push = (level: LogEntry["level"], args: unknown[]): void => {
      const msg = args
        .map((a) => {
          try {
            if (typeof a === "string") return a;
            return JSON.stringify(a);
          } catch {
            return String(a);
          }
        })
        .join(" ");
      setLogs((prev) => [
        ...prev.slice(-200), // keep last 200
        { level, message: msg, time: new Date().toISOString().slice(11, 19) }
      ]);
    };

    console.log = (...args: unknown[]) => {
      push("log", args);
      origLog(...args);
    };
    console.warn = (...args: unknown[]) => {
      push("warn", args);
      origWarn(...args);
    };
    console.error = (...args: unknown[]) => {
      push("error", args);
      origError(...args);
    };

    if (!hasLoggedMount.current) {
      console.log("[DebugConsole] mounted and intercepting logs");
      hasLoggedMount.current = true;
    }

    return () => {
      console.log = origLog;
      console.warn = origWarn;
      console.error = origError;
    };
  }, []);

  useEffect(() => {
    setOpen(initiallyOpen);
  }, [initiallyOpen]);

  const content = useMemo(
    () =>
      logs
        .slice()
        .reverse()
        .map((log, idx) => (
          <div key={`${log.time}-${idx}`} style={{ fontSize: 12, padding: "4px 0", borderBottom: "1px solid var(--border)" }}>
            <span style={{ color: "var(--muted)" }}>[{log.time}]</span>{" "}
            <span style={{ color: log.level === "error" ? "var(--danger)" : log.level === "warn" ? "#eab308" : "var(--text)" }}>
              {log.level.toUpperCase()}
            </span>{" "}
            <span style={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{log.message}</span>
          </div>
        )),
    [logs]
  );

  const copyAll = async (): Promise<void> => {
    const text = logs.map((l) => `[${l.time}] ${l.level.toUpperCase()} ${l.message}`).join("\n");
    try {
      await navigator.clipboard.writeText(text);
      alert("Logs copied");
    } catch {
      alert("Failed to copy");
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        style={{
          position: "fixed",
          right: 12,
          bottom: 12,
          zIndex: 9999,
          padding: "10px 14px",
          borderRadius: 12,
          border: "1px solid var(--border)",
          background: "var(--card)",
          color: "var(--text)",
          boxShadow: "0 6px 20px rgba(0,0,0,0.2)",
          cursor: "pointer"
        }}
      >
        {open ? "Close logs" : "Logs"}
      </button>

      {open ? (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.65)",
            zIndex: 9998,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 12
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 640,
              maxHeight: "85vh",
              background: "var(--card)",
              borderRadius: 12,
              padding: 12,
              overflow: "auto",
              boxShadow: "0 12px 28px rgba(0,0,0,0.25)",
              color: "var(--text)"
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <div style={{ fontWeight: 700 }}>Debug Logs</div>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="button"
                  onClick={() => setLogs([])}
                  style={{
                    border: "1px solid var(--border)",
                    padding: "6px 10px",
                    borderRadius: 8,
                    background: "var(--card)",
                    color: "var(--text)",
                    cursor: "pointer"
                  }}
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={copyAll}
                  style={{
                    border: "1px solid var(--border)",
                    padding: "6px 10px",
                    borderRadius: 8,
                    background: "var(--card)",
                    color: "var(--text)",
                    cursor: "pointer"
                  }}
                >
                  Copy
                </button>
              </div>
            </div>
            <div>{content}</div>
          </div>
        </div>
      ) : null}
    </>
  );
}
