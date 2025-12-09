"use client";

import type React from "react";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { Card } from "@linxy/ui/components/Card";
import { SafeArea } from "@linxy/ui/components/SafeArea";
import { SectionTitle } from "@linxy/ui/components/SectionTitle";
import { useTelegram } from "@/hooks/useTelegram";
import { pick } from "@/lib/theme";

type Booking = {
  id: string;
  dateTime: string;
  status: "PENDING" | "CONFIRMED" | "CANCELLED" | "COMPLETED";
  visitorName?: string | null;
  visitorPhone?: string | null;
  notes?: string | null;
  service?: { id: string; title: string | null } | null;
};

type Filter = "upcoming" | "past" | "cancelled";

type BookingsResponse = {
  ok: true;
  bookings: Booking[];
};

type ThemeResponse = {
  ok: true;
  themeVars?: Record<string, string>;
  design?: {
    accentFrom: string;
    accentTo: string;
    accentText: string;
    text: string;
    muted: string;
    wallpaper: string;
    radius?: string;
    shadow?: string;
  };
};

type BookingSettingsResponse = {
  ok: true;
  settings: { modalVariant: "card" | "sheet" | "fullscreen"; slotStyle: "classic" | "chips"; blurOverlay: boolean };
};

type SlotDay = { date: string; slots: Array<{ dateTime: string; label: string }> };
type SlotsResponse = { ok?: boolean; days?: SlotDay[] };

const FILTERS: Array<{ key: Filter; label: string }> = [
  { key: "upcoming", label: "Предстоящие" },
  { key: "past", label: "Прошедшие" },
  { key: "cancelled", label: "Отменённые" }
];

export default function ClientBookingsPage(): JSX.Element {
  const { initData, isReady } = useTelegram();
  const queryClient = useQueryClient();
  const search = useSearchParams();
  const landingId = search.get("landingId") ?? "";
  const [filter, setFilter] = useState<Filter>("upcoming");
  const [rescheduleId, setRescheduleId] = useState<string | null>(null);
  const [rescheduleDay, setRescheduleDay] = useState<string | null>(null);
  const [rescheduleSlot, setRescheduleSlot] = useState<string | null>(null);

  const themeQuery = useQuery<ThemeResponse>({
    queryKey: ["landing-theme", landingId],
    queryFn: async () => {
      const res = await fetch(`/api/landing/theme?landingId=${encodeURIComponent(landingId)}`);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.message ?? "Не удалось загрузить тему");
      }
      return res.json();
    },
    enabled: Boolean(landingId)
  });

  const themeVarsFromApi: Record<string, string> = themeQuery.data?.themeVars ?? {};
  const designFromApi = (themeQuery.data?.design ?? {}) as Partial<ThemeResponse["design"]>;

  const bookingSettingsQuery = useQuery<BookingSettingsResponse>({
    queryKey: ["booking-settings-client", landingId],
    queryFn: async () => {
      const res = await fetch(`/api/booking-settings?landingId=${encodeURIComponent(landingId)}`);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.message ?? "Не удалось загрузить настройки");
      }
      return res.json();
    },
    enabled: Boolean(landingId)
  });

  const bookingSettings = bookingSettingsQuery.data?.settings ?? {
    modalVariant: "card",
    slotStyle: "classic",
    blurOverlay: false
  };

  const theme = useMemo(() => {
    const primary = pick(themeVarsFromApi, ["primary", "--primary"], "var(--primary)");
    const card = pick(themeVarsFromApi, ["card", "--card"], "var(--card)");
    const border = pick(themeVarsFromApi, ["border", "--border"], "var(--border)");
    const text = pick(themeVarsFromApi, ["text", "--text"], designFromApi?.text ?? "var(--text)");
    const muted = pick(themeVarsFromApi, ["muted", "--muted"], designFromApi?.muted ?? "var(--muted)");
    const overlay = "rgba(0,0,0,0.5)";
    const wallpaper = typeof designFromApi?.wallpaper === "string" ? designFromApi.wallpaper : "";
    const radius = pick(themeVarsFromApi, ["radius", "--radius"], "12px");
    const shadow = pick(themeVarsFromApi, ["shadow", "--shadow"], "0 12px 32px rgba(0,0,0,0.22)");
    const accentFrom = pick(themeVarsFromApi, ["accent-from", "--accent-from"], designFromApi?.accentFrom ?? primary);
    const accentTo = pick(themeVarsFromApi, ["accent-to", "--accent-to"], designFromApi?.accentTo ?? primary);
    const accentText = pick(themeVarsFromApi, ["accent-text", "--accent-text"], designFromApi?.accentText ?? "#fff");
    return { primary, card, border, text, muted, overlay, wallpaper, radius, shadow, accentFrom, accentTo, accentText };
  }, [themeVarsFromApi, designFromApi]);

  const { data, isLoading, isError, refetch, isFetching } = useQuery<BookingsResponse>({
    queryKey: ["bookings-client", landingId, filter],
    queryFn: async () => {
      const res = await fetch(`/api/bookings/mine?landingId=${encodeURIComponent(landingId)}&filter=${filter}`, {
        headers: { "x-telegram-init-data": initData }
      });
      if (!res.ok) {
        throw new Error("failed");
      }
      return res.json();
    },
    enabled: isReady && Boolean(initData) && Boolean(landingId)
  });

  const bookings = useMemo(() => data?.bookings ?? [], [data]);

  const slotsQuery = useQuery<SlotsResponse>({
    queryKey: ["booking-slots-client", landingId],
    queryFn: async () => {
      const res = await fetch(`/api/bookings/slots?landingId=${encodeURIComponent(landingId)}`);
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload?.message ?? "Не удалось загрузить слоты");
      }
      return res.json();
    },
    enabled: Boolean(rescheduleId) && Boolean(landingId)
  });

  const slotDays: SlotDay[] = useMemo(() => slotsQuery.data?.days ?? [], [slotsQuery.data]);
  const daySlots = useMemo(
    () => slotDays.find((d) => d.date === rescheduleDay)?.slots ?? [],
    [slotDays, rescheduleDay]
  );

  const cancelMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/bookings/mine/${id}/cancel`, {
        method: "PATCH",
        headers: { "x-telegram-init-data": initData }
      });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload?.message ?? "Не удалось отменить");
      }
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["bookings-client"] })
  });

  const rescheduleMutation = useMutation({
    mutationFn: async ({ id, dateTime }: { id: string; dateTime: string }) => {
      const res = await fetch(`/api/bookings/mine/${id}/reschedule`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-telegram-init-data": initData
        },
        body: JSON.stringify({ dateTime })
      });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload?.message ?? "Не удалось перенести");
      }
      return res.json();
    },
    onSuccess: () => {
      setRescheduleId(null);
      setRescheduleDay(null);
      setRescheduleSlot(null);
      queryClient.invalidateQueries({ queryKey: ["bookings-client"] });
    }
  });

  if (!landingId) {
    return (
      <SafeArea>
        <Card padded>
          <div style={{ color: "var(--danger)" }}>Не указан landingId</div>
        </Card>
      </SafeArea>
    );
  }

  if (!isReady || isLoading) {
    return (
      <SafeArea>
        <Card padded>
          <div style={{ color: "var(--muted)" }}>Загружаем записи...</div>
        </Card>
      </SafeArea>
    );
  }

  if (isError || !data) {
    return (
      <SafeArea>
        <Card padded>
          <div style={{ color: "var(--danger)" }}>Не удалось загрузить записи</div>
          <button type="button" onClick={() => refetch()} style={ghostButton()}>
            Повторить
          </button>
        </Card>
      </SafeArea>
    );
  }

  return (
    <SafeArea>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 22 }}>Мои записи</h1>
          <div style={{ color: "var(--muted)", fontSize: 13 }}>{isFetching ? "Обновляем..." : `Всего: ${bookings.length}`}</div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {FILTERS.map((f) => (
            <TabButton key={f.key} active={filter === f.key} onClick={() => setFilter(f.key)}>
              {f.label}
            </TabButton>
          ))}
        </div>
      </div>

      <SectionTitle>Список</SectionTitle>
      <div style={{ display: "grid", gap: 10 }}>
        {bookings.length === 0 ? (
          <Card padded>
            <div style={{ color: "var(--muted)" }}>Нет записей</div>
          </Card>
        ) : (
          bookings.map((booking) => (
            <Card key={booking.id} padded>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                <div style={{ display: "grid", gap: 4 }}>
                  <div style={{ fontWeight: 700 }}>{formatDateTime(booking.dateTime)}</div>
                  <div style={{ color: "var(--muted)" }}>{booking.service?.title ?? "Без услуги"}</div>
                  <div>{booking.visitorName ?? "Без имени"}</div>
                  {booking.visitorPhone ? (
                    <a href={`tel:${booking.visitorPhone}`} style={{ color: "var(--primary)" }}>
                      {booking.visitorPhone}
                    </a>
                  ) : null}
                  {booking.notes ? <div style={{ color: "var(--muted)", fontSize: 13 }}>{booking.notes}</div> : null}
                </div>
                <div style={{ display: "grid", gap: 8, alignItems: "start" }}>
                  <StatusPill status={booking.status} />
                  {booking.status === "PENDING" || booking.status === "CONFIRMED" ? (
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      <ActionButton
                        label={cancelMutation.isPending ? "Отмена..." : "Отменить"}
                        bg="var(--border)"
                        color="var(--text)"
                        onClick={() => cancelMutation.mutate(booking.id)}
                        disabled={cancelMutation.isPending}
                      />
                      <ActionButton
                        label="Перенести"
                        bg="var(--primary)"
                        color="#fff"
                        onClick={() => {
                          setRescheduleId(booking.id);
                          setRescheduleDay(null);
                          setRescheduleSlot(null);
                        }}
                        disabled={rescheduleMutation.isPending}
                      />
                    </div>
                  ) : null}
                </div>
              </div>
            </Card>
          ))
        )}
      </div>

      {rescheduleId ? (
        <Modal onClose={() => setRescheduleId(null)} theme={theme} blur={bookingSettings.blurOverlay} variant={bookingSettings.modalVariant}>
          <div style={{ display: "grid", gap: 10 }}>
            <h2 style={{ margin: 0, fontSize: 18, color: theme.text }}>Перенести запись</h2>
            {slotsQuery.isLoading ? (
              <div style={{ color: theme.muted }}>Загружаем слоты...</div>
            ) : slotsQuery.isError ? (
              <div style={{ color: "var(--danger)" }}>Не удалось загрузить слоты</div>
            ) : slotDays.length === 0 ? (
              <div style={{ color: theme.muted }}>Нет доступного времени</div>
            ) : (
              <>
                <label style={{ fontWeight: 600, fontSize: 14, color: theme.text }}>Дата</label>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {slotDays.map((day) => (
                    <button
                      key={day.date}
                      type="button"
                      onClick={() => {
                        setRescheduleDay(day.date);
                        setRescheduleSlot(day.slots[0]?.dateTime ?? null);
                      }}
                      style={slotButtonStyle({
                        active: rescheduleDay === day.date,
                        theme,
                        slotStyle: bookingSettings.slotStyle
                      })}
                    >
                      {day.date}
                    </button>
                  ))}
                </div>

                {rescheduleDay ? (
                  <>
                    <label style={{ fontWeight: 600, fontSize: 14, color: theme.text }}>Время</label>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      {daySlots.length === 0 ? (
                        <div style={{ color: theme.muted }}>Нет слотов в этот день</div>
                      ) : (
                        daySlots.map((slot) => (
                          <button
                            key={slot.dateTime}
                            type="button"
                            onClick={() => setRescheduleSlot(slot.dateTime)}
                            style={slotButtonStyle({
                              active: rescheduleSlot === slot.dateTime,
                              theme,
                              slotStyle: bookingSettings.slotStyle
                            })}
                          >
                            {slot.label}
                          </button>
                        ))
                      )}
                    </div>
                  </>
                ) : null}
              </>
            )}
            <ActionButton
              label={rescheduleMutation.isPending ? "Переносим..." : "Сохранить"}
              bg={theme.primary}
              color="#fff"
              onClick={() => {
                if (!rescheduleSlot) return;
                rescheduleMutation.mutate({ id: rescheduleId, dateTime: rescheduleSlot });
              }}
              disabled={!rescheduleSlot || rescheduleMutation.isPending}
            />
          </div>
        </Modal>
      ) : null}
    </SafeArea>
  );
}

function ActionButton({
  label,
  bg,
  color,
  onClick,
  disabled
}: {
  label: string;
  bg: string;
  color: string;
  onClick: () => void;
  disabled: boolean;
}): JSX.Element {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      style={{
        padding: "8px 10px",
        borderRadius: 10,
        border: "none",
        background: disabled ? "var(--border)" : bg,
        color: disabled ? "var(--muted)" : color,
        cursor: disabled ? "not-allowed" : "pointer",
        fontWeight: 700
      }}
    >
      {label}
    </button>
  );
}

function StatusPill({ status }: { status: Booking["status"] }): JSX.Element {
  const map: Record<Booking["status"], { label: string; color: string }> = {
    PENDING: { label: "Ожидает", color: "var(--muted)" },
    CONFIRMED: { label: "Подтверждено", color: "var(--success)" },
    COMPLETED: { label: "Завершено", color: "var(--primary)" },
    CANCELLED: { label: "Отменено", color: "var(--danger)" }
  };
  const meta = map[status] ?? { label: status, color: "var(--muted)" };
  return (
    <span style={{ padding: "4px 8px", borderRadius: 8, border: `1px solid ${meta.color}`, color: meta.color, fontSize: 12 }}>
      {meta.label}
    </span>
  );
}

function TabButton({ active, children, onClick }: { active: boolean; children: React.ReactNode; onClick: () => void }): JSX.Element {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        padding: "8px 12px",
        borderRadius: 10,
        border: active ? "none" : `1px solid var(--border)`,
        background: active ? "var(--primary)" : "var(--card)",
        color: active ? "#fff" : "var(--text)",
        cursor: "pointer",
        fontWeight: 700
      }}
    >
      {children}
    </button>
  );
}

function ghostButton(): React.CSSProperties {
  return {
    padding: "10px 14px",
    borderRadius: 12,
    border: `1px solid var(--border)`,
    background: "var(--card)",
    color: "var(--text)",
    cursor: "pointer",
    fontWeight: 700
  };
}

function slotButtonStyle({
  active,
  theme,
  slotStyle
}: {
  active: boolean;
  theme: { primary: string; card: string; border: string; text: string; radius: string; shadow: string };
  slotStyle: "classic" | "chips";
}): React.CSSProperties {
  return {
    padding: "8px 12px",
    borderRadius: slotStyle === "chips" ? theme.radius : "10px",
    border: active ? "none" : `1px solid ${theme.border}`,
    background: active ? theme.primary : theme.card,
    color: active ? "#fff" : theme.text,
    cursor: "pointer",
    fontWeight: 700,
    boxShadow: active ? theme.shadow : "none",
    transition: "transform 120ms ease, box-shadow 120ms ease",
    transform: active ? "translateY(-1px)" : "translateY(0)"
  };
}

function Modal({
  children,
  onClose,
  theme,
  blur,
  variant
}: {
  children: React.ReactNode;
  onClose: () => void;
  theme: {
    primary: string;
    card: string;
    border: string;
    text: string;
    muted: string;
    overlay: string;
    wallpaper: string;
    radius: string;
    shadow: string;
  };
  blur: boolean;
  variant: "card" | "sheet" | "fullscreen";
}): JSX.Element {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: theme.wallpaper
          ? `linear-gradient(${theme.overlay}, ${theme.overlay}), url(${theme.wallpaper})`
          : theme.overlay,
        backgroundSize: theme.wallpaper ? "cover" : undefined,
        backgroundPosition: theme.wallpaper ? "center" : undefined,
        backdropFilter: blur ? "blur(10px)" : undefined,
        display: "flex",
        alignItems: variant === "sheet" ? "flex-end" : "center",
        justifyContent: "center",
        padding: variant === "sheet" ? 0 : 16,
        zIndex: 1000
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: theme.card,
          color: theme.text,
          borderRadius: theme.radius,
          padding: 16,
          minWidth: variant === "sheet" ? "100%" : "min(520px, 100%)",
          maxWidth: variant === "sheet" ? "780px" : "min(600px, 100%)",
          boxShadow: theme.shadow,
          border: `1px solid ${theme.border}`
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 8 }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              border: "none",
              background: "transparent",
              color: theme.muted,
              cursor: "pointer",
              fontSize: 18,
              lineHeight: 1
            }}
            aria-label="Закрыть"
          >
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function formatDateTime(value: string): string {
  const date = new Date(value);
  return new Intl.DateTimeFormat("ru-RU", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(date);
}


