"use client";

import type React from "react";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, SafeArea, SectionTitle, Switch } from "@linxy/ui";

type DayConfig = {
  enabled: boolean;
  start: string;
  end: string;
};

type ScheduleSlotDto = {
  id?: string;
  dayOfWeek: number | null;
  specificDate: string | null;
  startTime: string;
  endTime: string;
  slotDuration: number;
  maxBookings: number;
  isActive: boolean;
};

type ScheduleResponse =
  | { ok: true; hasAccess: false }
  | {
      ok: true;
      hasAccess: true;
      slots: ScheduleSlotDto[];
      accepting: boolean;
    };

const defaultDays: DayConfig[] = Array.from({ length: 7 }).map(() => ({
  enabled: false,
  start: "09:00",
  end: "18:00"
}));

export default function SchedulePage(): JSX.Element {
  const queryClient = useQueryClient();
  const [accepting, setAccepting] = useState(true);
  const [days, setDays] = useState<DayConfig[]>(defaultDays);
  const [slotDuration, setSlotDuration] = useState(60);
  const [maxBookings, setMaxBookings] = useState(1);
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [statusType, setStatusType] = useState<"success" | "error" | "">("");

  const scheduleQuery = useQuery({
    queryKey: ["schedule"],
    queryFn: async (): Promise<ScheduleResponse> => {
      const initData =
        typeof window !== "undefined"
          ? ((window as typeof window & { Telegram?: { WebApp?: { initData?: string } } }).Telegram?.WebApp?.initData ?? "")
          : "";
      const res = await fetch("/api/schedule", {
        headers: initData ? { "x-telegram-init-data": initData } : undefined
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { message?: string };
        throw new Error(data.message ?? "Не удалось загрузить расписание");
      }
      return (await res.json()) as ScheduleResponse;
    },
    staleTime: 30_000
  });

  useEffect(() => {
    if (!scheduleQuery.data || !scheduleQuery.data.hasAccess) return;
    const slots = scheduleQuery.data.slots;
    setAccepting(scheduleQuery.data.accepting);

    const nextDays = [...defaultDays];
    slots.forEach((slot) => {
      if (slot.dayOfWeek === null || slot.dayOfWeek < 0 || slot.dayOfWeek > 6) return;
      nextDays[slot.dayOfWeek] = {
        enabled: slot.isActive,
        start: slot.startTime,
        end: slot.endTime
      };
    });
    setDays(nextDays);

    const firstSlot = slots.find((s) => s.isActive) ?? slots[0];
    setSlotDuration(firstSlot?.slotDuration ?? 60);
    setMaxBookings(firstSlot?.maxBookings ?? 1);
  }, [scheduleQuery.data]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const initData =
        typeof window !== "undefined"
          ? ((window as typeof window & { Telegram?: { WebApp?: { initData?: string } } }).Telegram?.WebApp?.initData ?? "")
          : "";

      const payloadSlots: ScheduleSlotDto[] = days.map((day, idx) => ({
        dayOfWeek: idx,
        specificDate: null,
        startTime: day.start,
        endTime: day.end,
        slotDuration,
        maxBookings,
        isActive: accepting && day.enabled
      }));

      const res = await fetch("/api/schedule", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(initData ? { "x-telegram-init-data": initData } : {})
        },
        body: JSON.stringify({ slots: payloadSlots })
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { message?: string };
        throw new Error(data.message ?? "Не удалось сохранить расписание");
      }
      return true;
    },
    onSuccess: async () => {
      setStatusType("success");
      setStatusMessage("Расписание сохранено");
      await queryClient.invalidateQueries({ queryKey: ["schedule"] });
    },
    onError: (err) => {
      setStatusType("error");
      setStatusMessage(err instanceof Error ? err.message : "Ошибка сохранения");
    }
  });

  if (scheduleQuery.isLoading) {
    return (
      <SafeArea>
        <SectionTitle>Расписание</SectionTitle>
        <Card padded>
          <div style={{ color: "var(--muted)" }}>Загружаем...</div>
        </Card>
      </SafeArea>
    );
  }

  if (scheduleQuery.isError) {
    return (
      <SafeArea>
        <SectionTitle>Расписание</SectionTitle>
        <Card padded>
          <div style={{ color: "var(--danger)" }}>{(scheduleQuery.error as Error).message}</div>
        </Card>
      </SafeArea>
    );
  }

  if (!scheduleQuery.data?.hasAccess) {
    return (
      <SafeArea>
        <SectionTitle>Расписание недоступно</SectionTitle>
        <Card padded>
          <div style={{ display: "grid", gap: 8 }}>
            <div style={{ fontWeight: 700 }}>Доступно в Premium или за 1500₽</div>
            <div style={{ color: "var(--muted)" }}>
              Принимайте записи клиентов, отправляйте уведомления и напоминания.
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" style={btn("var(--primary)", "#fff")}>
                Перейти на Premium
              </button>
              <button type="button" style={btn("var(--card)", "var(--text)", "var(--border)")}>
                Купить доступ за 1500₽
              </button>
            </div>
          </div>
        </Card>
      </SafeArea>
    );
  }

  return (
    <SafeArea>
      <SectionTitle>Расписание</SectionTitle>
      <h1 style={{ marginTop: 4, marginBottom: 16 }}>Приём записей</h1>

      <Card padded>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontWeight: 700 }}>Принимаю записи</div>
            <div style={{ color: "var(--muted)", fontSize: 14 }}>Включить приём через лендинг</div>
          </div>
          <Switch checked={accepting} onChange={setAccepting} />
        </div>
      </Card>

      <div style={{ marginTop: 12, display: "grid", gap: 12 }}>
        {days.map((day, idx) => (
          <Card key={idx} padded>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ fontWeight: 700 }}>{dayName(idx)}</div>
              <Switch
                checked={day.enabled}
                onChange={(v) => {
                  const next = [...days];
                  next[idx] = { ...next[idx], enabled: v };
                  setDays(next);
                }}
              />
            </div>
            {day.enabled ? (
              <div style={{ marginTop: 8, display: "flex", gap: 12 }}>
                <TimeInput
                  label="Начало"
                  value={day.start}
                  onChange={(v) => {
                    const next = [...days];
                    next[idx] = { ...next[idx], start: v };
                    setDays(next);
                  }}
                />
                <TimeInput
                  label="Окончание"
                  value={day.end}
                  onChange={(v) => {
                    const next = [...days];
                    next[idx] = { ...next[idx], end: v };
                    setDays(next);
                  }}
                />
              </div>
            ) : null}
          </Card>
        ))}
      </div>

      <Card padded style={{ marginTop: 12 }}>
        <SectionTitle>Слоты</SectionTitle>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {[15, 30, 45, 60, 90].map((v) => (
            <button key={v} type="button" onClick={() => setSlotDuration(v)} style={chip(slotDuration === v)}>
              {v} мин
            </button>
          ))}
        </div>
        <div style={{ marginTop: 12 }}>
          <div style={{ color: "var(--muted)", marginBottom: 6 }}>Макс. записей на слот</div>
          <input
            type="number"
            value={maxBookings}
            min={1}
            onChange={(e) => setMaxBookings(Number(e.target.value))}
            style={{
              width: 120,
              height: 40,
              borderRadius: 10,
              border: `1px solid var(--border)`,
              padding: "0 12px",
              background: "var(--card)",
              color: "var(--text)"
            }}
          />
        </div>
      </Card>

      <div style={{ marginTop: 16, display: "flex", gap: 8 }}>
        <button
          type="button"
          onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isLoading}
          style={btn("var(--primary)", "#fff")}
        >
          {saveMutation.isLoading ? "Сохраняем..." : "Сохранить"}
        </button>
        {statusMessage ? (
          <div style={{ color: statusType === "error" ? "var(--danger)" : "var(--success)" }}>{statusMessage}</div>
        ) : null}
      </div>
    </SafeArea>
  );
}

function dayName(idx: number): string {
  const map = ["Воскресенье", "Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота"];
  return map[idx] ?? "День";
}

function TimeInput({
  label,
  value,
  onChange
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}): JSX.Element {
  return (
    <div style={{ display: "grid", gap: 4 }}>
      <div style={{ color: "var(--muted)", fontSize: 14 }}>{label}</div>
      <input
        type="time"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{
          height: 40,
          borderRadius: 10,
          border: `1px solid var(--border)`,
          padding: "0 12px",
          background: "var(--card)",
          color: "var(--text)"
        }}
      />
    </div>
  );
}

function chip(active: boolean): React.CSSProperties {
  return {
    padding: "10px 12px",
    borderRadius: 12,
    border: `1px solid ${active ? "var(--primary)" : "var(--border)"}`,
    background: active ? "var(--primary)" : "var(--card)",
    color: active ? "#fff" : "var(--text)",
    cursor: "pointer"
  };
}

function btn(bg: string, color: string, border?: string): React.CSSProperties {
  return {
    padding: "10px 12px",
    borderRadius: 12,
    border: `1px solid ${border ?? bg}`,
    background: bg,
    color,
    cursor: "pointer"
  };
}

