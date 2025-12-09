"use client";

import type React from "react";
import { useEffect, useMemo, useState } from "react";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { Card } from "@linxy/ui/components/Card";
import { SafeArea } from "@linxy/ui/components/SafeArea";
import { SectionTitle } from "@linxy/ui/components/SectionTitle";
import { useTelegram } from "@/hooks/useTelegram";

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
  total?: number;
  nextCursor?: string | null;
};

type SlotDay = { date: string; slots: Array<{ dateTime: string; label: string }> };
type SlotsResponse = { ok?: boolean; days?: SlotDay[] };
type ModalVariant = "card" | "sheet" | "fullscreen";
type SlotStyle = "classic" | "chips";
type SettingsResponse = { ok: true; settings: { modalVariant: ModalVariant; slotStyle: SlotStyle; blurOverlay: boolean } };
type AdminTheme = {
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
const FILTERS: Array<{ key: Filter; label: string }> = [
  { key: "upcoming", label: "Предстоящие" },
  { key: "past", label: "Прошедшие" },
  { key: "cancelled", label: "Отменённые" }
];

export default function BookingsPage(): JSX.Element {
  const { initData, isReady } = useTelegram();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<Filter>("upcoming");
  const [selected, setSelected] = useState<Booking | null>(null);
  const [rescheduleDay, setRescheduleDay] = useState<string | null>(null);
  const [rescheduleSlot, setRescheduleSlot] = useState<string | null>(null);
  const [modalVariant, setModalVariant] = useState<ModalVariant>("card");
  const [slotStyle, setSlotStyle] = useState<SlotStyle>("classic");
  const [blurOverlay, setBlurOverlay] = useState<boolean>(false);

  const settingsQuery = useQuery<SettingsResponse>({
    queryKey: ["booking-settings"],
    queryFn: async () => {
      const res = await fetch("/api/booking-settings", { headers: { "x-telegram-init-data": initData } });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload?.message ?? "Не удалось загрузить настройки");
      }
      return res.json();
    },
    enabled: isReady && Boolean(initData)
  });

  useEffect(() => {
    const s = settingsQuery.data?.settings;
    if (s) {
      setModalVariant(s.modalVariant);
      setSlotStyle(s.slotStyle);
      setBlurOverlay(s.blurOverlay);
    }
  }, [settingsQuery.data]);

  const saveSettings = useMutation({
    mutationFn: async (payload: { modalVariant?: ModalVariant; slotStyle?: SlotStyle; blurOverlay?: boolean }) => {
      const res = await fetch("/api/booking-settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-telegram-init-data": initData
        },
        body: JSON.stringify({
          modalVariant: payload.modalVariant,
          slotStyle: payload.slotStyle,
          blurOverlay: payload.blurOverlay
        })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.message ?? "Не удалось сохранить настройки");
      }
      return res.json();
    }
  });

  const theme: AdminTheme = useMemo(
    () => ({
      primary: "var(--primary)",
      card: "var(--card)",
      border: "var(--border)",
      text: "var(--text)",
      muted: "var(--muted)",
      overlay: blurOverlay ? "rgba(0,0,0,0.45)" : "rgba(0,0,0,0.5)",
      wallpaper: "",
      radius: "12px",
      shadow: "0 12px 32px rgba(0,0,0,0.22)"
    }),
    [blurOverlay]
  );

  const {
    data,
    isLoading,
    isError,
    refetch,
    isFetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage
  } = useInfiniteQuery<BookingsResponse, Error, InfiniteData<BookingsResponse>, [string, Filter], string | null>({
    queryKey: ["bookings", filter],
    queryFn: async ({ pageParam }) => {
      const cursor = pageParam ? `&cursor=${pageParam}` : "";
      const res = await fetch(`/api/bookings?filter=${filter}&limit=20${cursor}`, {
        headers: { "x-telegram-init-data": initData }
      });
      if (!res.ok) {
        throw new Error("failed");
      }
      return res.json();
    },
    getNextPageParam: (last) => last.nextCursor ?? null,
    initialPageParam: null,
    enabled: isReady && Boolean(initData)
  });

  const pages = data?.pages ?? [];
  const bookings: Booking[] = useMemo(() => pages.flatMap((p: BookingsResponse) => p.bookings), [pages]);

  const slotsQuery = useQuery<SlotsResponse>({
    queryKey: ["booking-slots-admin"],
    queryFn: async () => {
      const res = await fetch(`/api/bookings/slots`, {
        headers: { "x-telegram-init-data": initData }
      });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload?.message ?? "Не удалось загрузить слоты");
      }
      return res.json();
    },
    enabled: Boolean(selected) && Boolean(initData)
  });

  const slotDays: SlotDay[] = useMemo(() => slotsQuery.data?.days ?? [], [slotsQuery.data]);
  const daySlots = useMemo(
    () => slotDays.find((d) => d.date === rescheduleDay)?.slots ?? [],
    [slotDays, rescheduleDay]
  );

  const statusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: Booking["status"] }) => {
      const res = await fetch(`/api/bookings/${id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-telegram-init-data": initData
        },
        body: JSON.stringify({ status })
      });
      if (!res.ok) throw new Error("Не удалось обновить статус");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["bookings"] })
  });

  const rescheduleMutation = useMutation({
    mutationFn: async ({ id, dateTime }: { id: string; dateTime: string }) => {
      const res = await fetch(`/api/bookings/${id}/reschedule`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-telegram-init-data": initData
        },
        body: JSON.stringify({ dateTime })
      });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload?.message ?? "Не удалось перенести запись");
      }
      return res.json();
    },
    onSuccess: () => {
      setRescheduleDay(null);
      setRescheduleSlot(null);
      setSelected(null);
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
    }
  });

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
          <h1 style={{ margin: 0, fontSize: 22 }}>Записи</h1>
          <div style={{ color: "var(--muted)", fontSize: 13 }}>
            {isFetching ? "Обновляем..." : `Показано: ${bookings.length}${data?.pages?.[0]?.total ? ` / ${data.pages[0].total}` : ""}`}
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
          {FILTERS.map((f) => (
            <TabButton key={f.key} active={filter === f.key} onClick={() => setFilter(f.key)}>
              {f.label}
            </TabButton>
          ))}
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <label style={{ color: "var(--muted)", fontSize: 12 }}>Модалка</label>
            {(["card", "sheet", "fullscreen"] as ModalVariant[]).map((v) => (
              <TabButton
                key={v}
                active={modalVariant === v}
                onClick={() => {
                  setModalVariant(v);
                  saveSettings.mutate({ modalVariant: v });
                }}
              >
                {v === "card" ? "Card" : v === "sheet" ? "Sheet" : "Full"}
              </TabButton>
            ))}
          </div>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <label style={{ color: "var(--muted)", fontSize: 12 }}>Слоты</label>
            {(["classic", "chips"] as SlotStyle[]).map((v) => (
              <TabButton
                key={v}
                active={slotStyle === v}
                onClick={() => {
                  setSlotStyle(v);
                  saveSettings.mutate({ slotStyle: v });
                }}
              >
                {v === "classic" ? "Classic" : "Chips"}
              </TabButton>
            ))}
          </div>
          <label style={{ display: "flex", alignItems: "center", gap: 4, color: "var(--muted)", fontSize: 12 }}>
            <input
              type="checkbox"
              checked={blurOverlay}
              onChange={(e) => {
                setBlurOverlay(e.target.checked);
                saveSettings.mutate({ blurOverlay: e.target.checked });
              }}
            />
            Blur фон
          </label>
        </div>
      </div>

      <SectionTitle>Список</SectionTitle>
      <div style={{ display: "grid", gap: 10 }}>
        {bookings.length === 0 ? (
          <Card padded>
            <div style={{ color: "var(--muted)" }}>Нет записей в этом разделе.</div>
          </Card>
        ) : (
          bookings.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              onStatusChange={(next) => statusMutation.mutate({ id: booking.id, status: next })}
              canConfirm={booking.status !== "CONFIRMED" && filter !== "cancelled"}
              canCancel={booking.status !== "CANCELLED" && filter !== "past"}
              canComplete={booking.status === "CONFIRMED"}
              disabled={statusMutation.isPending}
              onOpen={() => {
                setSelected(booking);
                setRescheduleDay(null);
                setRescheduleSlot(null);
              }}
            />
          ))
        )}
        {hasNextPage ? (
          <button type="button" onClick={() => fetchNextPage()} disabled={isFetchingNextPage} style={ghostButton()}>
            {isFetchingNextPage ? "Загружаем..." : "Показать ещё"}
          </button>
        ) : null}
      </div>

      {selected ? (
        <Modal variant={modalVariant} blur={blurOverlay} theme={theme} onClose={() => setSelected(null)}>
          <div style={{ display: "grid", gap: 12 }}>
            <h2 style={{ margin: 0, fontSize: 18, color: theme.text }}>Запись</h2>
            <div style={{ display: "grid", gap: 6, color: "var(--text)" }}>
              <div style={{ fontWeight: 700 }}>{formatDateTime(selected.dateTime)}</div>
              <div style={{ color: "var(--muted)" }}>{selected.service?.title ?? "Без услуги"}</div>
              <div>{selected.visitorName ?? "Без имени"}</div>
              {selected.visitorPhone ? (
                <a href={`tel:${selected.visitorPhone}`} style={{ color: "var(--primary)" }}>
                  {selected.visitorPhone}
                </a>
              ) : null}
              {selected.notes ? <div style={{ color: theme.muted }}>{selected.notes}</div> : null}
            </div>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {selected.status !== "CONFIRMED" && filter !== "cancelled" ? (
                <ActionButton
                  label="Подтвердить"
                  bg="var(--success)"
                  color="#fff"
                  onClick={() => statusMutation.mutate({ id: selected.id, status: "CONFIRMED" })}
                  disabled={statusMutation.isPending}
                />
              ) : null}
              {selected.status !== "CANCELLED" && filter !== "past" ? (
                <ActionButton
                  label="Отменить"
                  bg="var(--border)"
                  color="var(--text)"
                  onClick={() => statusMutation.mutate({ id: selected.id, status: "CANCELLED" })}
                  disabled={statusMutation.isPending}
                />
              ) : null}
              {selected.status === "CONFIRMED" ? (
                <ActionButton
                  label="Завершить"
                  bg="var(--primary)"
                  color="#fff"
                  onClick={() => statusMutation.mutate({ id: selected.id, status: "COMPLETED" })}
                  disabled={statusMutation.isPending}
                />
              ) : null}
            </div>

            <div style={{ display: "grid", gap: 6 }}>
              <label style={{ fontWeight: 600, fontSize: 14 }}>Перенести</label>
              {slotsQuery.isLoading ? (
                <div style={{ color: "var(--muted)" }}>Загружаем слоты...</div>
              ) : slotsQuery.isError ? (
                <div style={{ color: "var(--danger)" }}>Не удалось загрузить слоты</div>
              ) : slotDays.length === 0 ? (
                <div style={{ color: "var(--muted)" }}>Нет доступного времени</div>
              ) : (
                <>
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
                          slotStyle,
                        kind: "day",
                        theme
                        })}
                      >
                        {day.date}
                      </button>
                    ))}
                  </div>
                  {rescheduleDay ? (
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      {daySlots.length === 0 ? (
                        <div style={{ color: "var(--muted)" }}>Нет слотов в этот день</div>
                      ) : (
                        daySlots.map((slot) => (
                          <button
                            key={slot.dateTime}
                            type="button"
                            onClick={() => setRescheduleSlot(slot.dateTime)}
                            style={slotButtonStyle({
                              active: rescheduleSlot === slot.dateTime,
                              slotStyle,
                              kind: "slot",
                              theme
                            })}
                          >
                            {slot.label}
                          </button>
                        ))
                      )}
                    </div>
                  ) : null}
                </>
              )}
              <ActionButton
                label={rescheduleMutation.isPending ? "Переносим..." : "Сохранить новое время"}
                bg="var(--primary)"
                color="#fff"
                onClick={() => {
                  if (!rescheduleSlot) return;
                  rescheduleMutation.mutate({ id: selected.id, dateTime: rescheduleSlot });
                }}
                disabled={!rescheduleSlot || rescheduleMutation.isPending}
              />
            </div>
          </div>
        </Modal>
      ) : null}
    </SafeArea>
  );
}

function BookingCard({
  booking,
  onStatusChange,
  canConfirm,
  canCancel,
  canComplete,
  disabled,
  onOpen
}: {
  booking: Booking;
  onStatusChange: (status: Booking["status"]) => void;
  canConfirm: boolean;
  canCancel: boolean;
  canComplete: boolean;
  disabled: boolean;
  onOpen: () => void;
}): JSX.Element {
  const date = useMemo(() => new Date(booking.dateTime), [booking.dateTime]);
  const formattedDate = date.toLocaleDateString("ru-RU", { day: "2-digit", month: "short" });
  const formattedTime = date.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });

  return (
    <Card padded>
      <div
        role="button"
        tabIndex={0}
        onClick={onOpen}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onOpen();
          }
        }}
        style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, cursor: "pointer" }}
      >
        <div style={{ display: "grid", gap: 4 }}>
          <div style={{ fontWeight: 700 }}>
            {formattedDate} · {formattedTime}
          </div>
          <div style={{ color: "var(--muted)", fontSize: 13 }}>{booking.service?.title ?? "Без услуги"}</div>
          <div style={{ color: "var(--text)" }}>{booking.visitorName ?? "Без имени"}</div>
          {booking.visitorPhone ? (
            <a href={`tel:${booking.visitorPhone}`} style={{ color: "var(--primary)", textDecoration: "none" }}>
              {booking.visitorPhone}
            </a>
          ) : null}
          {booking.notes ? <div style={{ color: "var(--muted)", fontSize: 13 }}>{booking.notes}</div> : null}
        </div>
        <div style={{ display: "grid", gap: 8, alignItems: "flex-start" }}>
          <StatusPill status={booking.status} />
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {canConfirm ? (
              <ActionButton label="Подтвердить" bg="var(--success)" color="#fff" onClick={() => onStatusChange("CONFIRMED")} disabled={disabled} />
            ) : null}
            {canCancel ? (
              <ActionButton label="Отменить" bg="var(--border)" color="var(--text)" onClick={() => onStatusChange("CANCELLED")} disabled={disabled} />
            ) : null}
            {canComplete ? (
              <ActionButton label="Завершить" bg="var(--primary)" color="#fff" onClick={() => onStatusChange("COMPLETED")} disabled={disabled} />
            ) : null}
          </div>
        </div>
      </div>
    </Card>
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

function Modal({
  children,
  onClose,
  variant,
  blur,
  theme
}: {
  children: React.ReactNode;
  onClose: () => void;
  variant: ModalVariant;
  blur: boolean;
  theme: { primary: string; card: string; border: string; text: string; muted: string; overlay: string; wallpaper: string };
}): JSX.Element {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: theme.overlay,
        backgroundImage: theme.wallpaper
          ? `linear-gradient(${theme.overlay}, ${theme.overlay}), url(${theme.wallpaper})`
          : undefined,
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
          borderRadius: variant === "fullscreen" ? 0 : 16,
          padding: 16,
          width: variant === "sheet" ? "100%" : undefined,
          maxWidth: variant === "sheet" ? "780px" : "min(640px, 100%)",
          minWidth: variant === "sheet" ? "100%" : "min(560px, 100%)",
          maxHeight: "90vh",
          height: variant === "fullscreen" ? "100%" : undefined,
          boxShadow: "0 12px 32px rgba(0,0,0,0.25)",
          border: `1px solid ${theme.border}`,
          borderBottomLeftRadius: variant === "sheet" ? 0 : undefined,
          borderBottomRightRadius: variant === "sheet" ? 0 : undefined,
          transform: variant === "sheet" ? "translateY(0)" : undefined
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

function slotButtonStyle({
  active,
  slotStyle,
  kind,
  theme
}: {
  active: boolean;
  slotStyle: SlotStyle;
  kind: "day" | "slot";
  theme: { primary: string; card: string; border: string; text: string };
}): React.CSSProperties {
  const baseRadius = slotStyle === "chips" ? 999 : 10;
  const padding = kind === "day" ? "8px 12px" : "10px 14px";
  return {
    padding,
    borderRadius: baseRadius,
    border: active ? "none" : `1px solid ${theme.border}`,
    background: active ? theme.primary : theme.card,
    color: active ? "#fff" : theme.text,
    cursor: "pointer",
    fontWeight: 700,
    boxShadow: active ? "0 6px 18px rgba(0,0,0,0.15)" : "none",
    transition: "background 120ms ease, transform 120ms ease",
    transform: active ? "translateY(-1px)" : "translateY(0)"
  };
}

function formatDateTime(value: string): string {
  const date = new Date(value);
  return new Intl.DateTimeFormat("ru-RU", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(date);
}

