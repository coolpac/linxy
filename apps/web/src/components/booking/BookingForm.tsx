"use client";

import type { CSSProperties } from "react";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { pick } from "@/lib/theme";

type ServiceOption = { id: string; title: string };

type Props = {
  isOpen: boolean;
  landingId: string;
  services?: ServiceOption[];
  defaultServiceId?: string;
  onClose?: () => void;
  onSuccess?: () => void;
  variant?: "modal" | "page";
  themeVars?: Record<string, string>;
};

type AvailableSlot = { dateTime: string; label: string };
type AvailableDay = { date: string; slots: AvailableSlot[] };

type FieldErrors = Partial<Record<"name" | "phone" | "slot", string>>;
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

export function BookingForm({
  isOpen,
  landingId,
  services,
  defaultServiceId,
  onClose,
  onSuccess,
  variant = "modal",
  themeVars
}: Props): JSX.Element | null {
  const [serviceId, setServiceId] = useState<string>(defaultServiceId ?? services?.[0]?.id ?? "");
  const [name, setName] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [serverMessage, setServerMessage] = useState<string>("");
  const [slotDays, setSlotDays] = useState<AvailableDay[]>([]);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [loadingSlots, setLoadingSlots] = useState<boolean>(false);
  const [slotsError, setSlotsError] = useState<string | null>(null);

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
    queryKey: ["booking-settings-public", landingId],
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

  const hasServices = useMemo(() => Boolean(services && services.length > 0), [services]);
  const daySlots = useMemo(
    () => slotDays.find((day) => day.date === selectedDay)?.slots ?? [],
    [slotDays, selectedDay]
  );
  const hasAnySlots = useMemo(() => slotDays.some((day) => day.slots.length > 0), [slotDays]);

  useEffect(() => {
    if (!isOpen && variant === "modal") return;

    const loadSlots = async (): Promise<void> => {
      setLoadingSlots(true);
      setSlotsError(null);
      try {
        const initData =
          typeof window !== "undefined"
            ? ((window as typeof window & { Telegram?: { WebApp?: { initData?: string } } }).Telegram?.WebApp?.initData ??
              "")
            : "";
        const response = await fetch(`/api/bookings/slots?landingId=${encodeURIComponent(landingId)}`, {
          headers: initData ? { "x-telegram-init-data": initData } : undefined
        });
        if (!response.ok) {
          const data = (await response.json().catch(() => ({}))) as { message?: string };
          throw new Error(data.message ?? "Не удалось загрузить слоты");
        }
        const data = (await response.json()) as { ok?: boolean; days?: AvailableDay[] };
        const days = Array.isArray(data.days) ? data.days : [];
        setSlotDays(days);
        const firstDayWithSlots = days.find((day) => day.slots.length > 0);
        if (firstDayWithSlots) {
          setSelectedDay(firstDayWithSlots.date);
          setSelectedSlot(firstDayWithSlots.slots[0]?.dateTime ?? null);
        } else {
          setSelectedDay(null);
          setSelectedSlot(null);
        }
      } catch (error) {
        setSlotsError(error instanceof Error ? error.message : "Не удалось загрузить слоты");
        setSlotDays([]);
        setSelectedDay(null);
        setSelectedSlot(null);
      } finally {
        setLoadingSlots(false);
      }
    };

    void loadSlots();
  }, [isOpen, landingId, variant]);

  useEffect(() => {
    if (variant !== "modal") return;
    if (isOpen) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prev;
      };
    }
    return;
  }, [isOpen, variant]);

  if (!isOpen && variant === "modal") return null;

  const handleSubmit = async (): Promise<void> => {
    const nextErrors: FieldErrors = {};
    if (!name.trim()) nextErrors.name = "Введите имя";
    if (!/^[+0-9 ()-]{7,18}$/.test(phone.trim())) nextErrors.phone = "Введите корректный телефон";
    if (!selectedSlot) nextErrors.slot = "Выберите доступное время";
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});
    setSubmitting(true);
    setStatus("idle");
    setServerMessage("");

    try {
      const initData =
        typeof window !== "undefined"
          ? ((window as typeof window & { Telegram?: { WebApp?: { initData?: string } } }).Telegram?.WebApp?.initData ??
            "")
          : "";
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(initData ? { "x-telegram-init-data": initData } : {})
        },
        body: JSON.stringify({
          landingId,
          serviceId: serviceId || undefined,
          dateTime: selectedSlot,
          name: name.trim(),
          phone: phone.trim(),
          notes: notes.trim() || undefined
        })
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { message?: string };
        setStatus("error");
        setServerMessage(data.message ?? "Не удалось отправить заявку");
        return;
      }

      setStatus("success");
      setServerMessage("Заявка отправлена. Мы свяжемся с вами.");
      onSuccess?.();
    } catch (error) {
      setStatus("error");
      setServerMessage(error instanceof Error ? error.message : "Произошла ошибка");
    } finally {
      setSubmitting(false);
    }
  };

  const cssVars =
    themeVars && Object.keys(themeVars).length > 0
      ? (Object.fromEntries(Object.entries(themeVars).map(([k, v]) => [`--${k}`, v])) as CSSProperties)
      : undefined;

  const mergedTheme = useMemo(() => {
    const primary = pick(themeVarsFromApi, ["primary", "--primary"], "var(--primary)");
    const card = pick(themeVarsFromApi, ["card", "--card"], "var(--card)");
    const border = pick(themeVarsFromApi, ["border", "--border"], "var(--border)");
    const text = pick(themeVarsFromApi, ["text", "--text"], designFromApi?.text ?? "var(--text)");
    const muted = pick(themeVarsFromApi, ["muted", "--muted"], designFromApi?.muted ?? "var(--muted)");
    const accentFrom = pick(themeVarsFromApi, ["accent-from", "--accent-from"], designFromApi?.accentFrom ?? primary);
    const accentTo = pick(themeVarsFromApi, ["accent-to", "--accent-to"], designFromApi?.accentTo ?? primary);
    const accentText = pick(themeVarsFromApi, ["accent-text", "--accent-text"], designFromApi?.accentText ?? "#fff");
    const radius = pick(themeVarsFromApi, ["radius", "--radius"], "12px");
    const shadow = pick(themeVarsFromApi, ["shadow", "--shadow"], "0 12px 32px rgba(0,0,0,0.25)");
    const overlay = "rgba(0,0,0,0.5)";
    const wallpaper = typeof designFromApi?.wallpaper === "string" ? designFromApi.wallpaper : "";
    return { primary, card, border, text, muted, overlay, wallpaper, accentFrom, accentTo, accentText, radius, shadow };
  }, [themeVarsFromApi, designFromApi]);

  const overlay = variant === "modal" ? { ...overlayStyle, ...cssVars } : { ...pageWrapperStyle, ...cssVars };
  const modal = variant === "modal" ? { ...modalStyle } : { ...pageStyle };

  return (
    <div
      style={{
        ...overlay,
        background:
          variant === "modal" && mergedTheme.wallpaper
            ? `linear-gradient(${mergedTheme.overlay}, ${mergedTheme.overlay}), url(${mergedTheme.wallpaper})`
            : overlay.background,
        backgroundSize: mergedTheme.wallpaper ? "cover" : overlay.backgroundSize,
        backgroundPosition: mergedTheme.wallpaper ? "center" : overlay.backgroundPosition
      }}
    >
      <div
        style={{
          ...modal,
          background: mergedTheme.card,
          color: mergedTheme.text,
          border: `1px solid ${mergedTheme.border}`,
          boxShadow: mergedTheme.shadow,
          borderRadius: mergedTheme.radius
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <div style={{ fontWeight: 850, fontSize: 18 }}>Запись</div>
          {variant === "modal" ? (
            <button type="button" onClick={onClose} style={closeButtonStyle}>
              ×
            </button>
          ) : null}
        </div>

        {hasServices ? (
          <label style={labelStyle}>
            <span>Услуга</span>
            <select
              value={serviceId}
              onChange={(e) => setServiceId(e.target.value)}
              style={inputStyle}
              disabled={submitting}
            >
              {services?.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
          </label>
        ) : null}

        <label style={labelStyle}>
          <span>Дата</span>
          {loadingSlots ? (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  style={{
                    width: 120,
                    height: 62,
                    borderRadius: 12,
                    background: "linear-gradient(90deg, rgba(255,255,255,0.06), rgba(255,255,255,0.1))",
                    animation: "pulse 1.4s ease-in-out infinite"
                  }}
                />
              ))}
            </div>
          ) : slotDays.length > 0 ? (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {slotDays.map((day) => (
                <button
                  key={day.date}
                  type="button"
              onClick={() => {
                setSelectedDay(day.date);
                setSelectedSlot(day.slots[0]?.dateTime ?? null);
              }}
                  style={chipStyle(selectedDay === day.date, mergedTheme, bookingSettings.slotStyle)}
                  disabled={submitting || day.slots.length === 0}
                >
                  <div style={{ fontWeight: 800 }}>{formatDayShort(day.date)}</div>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>{formatDateRu(day.date)}</div>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>
                    {day.slots.length > 0 ? `${day.slots.length} слота` : "нет слотов"}
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div style={{ color: "var(--muted)", fontSize: 14 }}>Нет доступных дат</div>
          )}
          {slotsError ? <small style={errorText}>{slotsError}</small> : null}
        </label>

        <label style={labelStyle}>
          <span>Время</span>
          {selectedDay && daySlots.length > 0 ? (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {daySlots.map((slot) => (
                <button
                  key={slot.dateTime}
                  type="button"
              onClick={() => setSelectedSlot(slot.dateTime)}
                  style={chipStyle(selectedSlot === slot.dateTime, mergedTheme, bookingSettings.slotStyle)}
                  disabled={submitting}
                >
                  {slot.label}
                </button>
              ))}
            </div>
          ) : (
            <div style={{ color: "var(--muted)", fontSize: 14 }}>
              {selectedDay ? "Нет свободных слотов в этот день" : "Выберите дату"}
            </div>
          )}
          {errors.slot ? <small style={errorText}>{errors.slot}</small> : null}
        </label>

        <label style={labelStyle}>
          <span>Имя</span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={{
              ...inputStyle,
              borderColor: errors.name ? "var(--danger, #ef4444)" : String(inputStyle.border ?? "var(--border)")
            }}
            disabled={submitting}
          />
          {errors.name ? <small style={errorText}>{errors.name}</small> : null}
        </label>

        <label style={labelStyle}>
          <span>Телефон</span>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+7 900 000-00-00"
            style={{
              ...inputStyle,
              borderColor: errors.phone ? "var(--danger, #ef4444)" : String(inputStyle.border ?? "var(--border)")
            }}
            disabled={submitting}
          />
          {errors.phone ? <small style={errorText}>{errors.phone}</small> : null}
        </label>

        <label style={labelStyle}>
          <span>Комментарий</span>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            style={{ ...inputStyle, minHeight: 72, resize: "vertical" }}
            maxLength={500}
            disabled={submitting}
          />
        </label>

        {status === "success" ? <div style={successText}>{serverMessage}</div> : null}
        {status === "error" ? <div style={errorText}>{serverMessage}</div> : null}

        <button
          type="button"
          onClick={handleSubmit}
          disabled={submitting || loadingSlots || !hasAnySlots}
          style={ctaButton(submitting || loadingSlots || !hasAnySlots, mergedTheme)}
        >
          {submitting ? "Отправляем..." : hasAnySlots ? "Записаться" : "Нет свободных слотов"}
        </button>
      </div>
    </div>
  );
}

const overlayStyle: CSSProperties = {
  position: "fixed",
  inset: 0,
  background: "var(--overlay-bg, rgba(11,18,32,0.72))",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: 16,
  zIndex: 1000,
  backdropFilter: "none",
  WebkitBackdropFilter: "none"
};

const pageWrapperStyle: CSSProperties = {
  position: "relative",
  background: "var(--page-bg, #0f172a)",
  minHeight: "100vh",
  padding: "20px 16px 40px",
  display: "flex",
  alignItems: "flex-start",
  justifyContent: "center"
};

const modalStyle: CSSProperties = {
  width: "100%",
  maxWidth: 420,
  background: "var(--card-bg, #111827)",
  borderRadius: 18,
  padding: "16px 16px 18px",
  border: "1px solid var(--card-border, rgba(255,255,255,0.12))",
  boxShadow: "0 18px 32px rgba(0,0,0,0.22)",
  color: "var(--text, #e5e7eb)",
  display: "grid",
  gap: 10
};

const pageStyle: CSSProperties = {
  width: "100%",
  maxWidth: 640,
  background: "var(--card-bg, #111827)",
  borderRadius: 18,
  padding: "18px 18px 22px",
  border: "1px solid var(--card-border, rgba(255,255,255,0.12))",
  boxShadow: "0 14px 28px rgba(0,0,0,0.18)",
  color: "var(--text)",
  display: "grid",
  gap: 12
};

const labelStyle: CSSProperties = {
  display: "grid",
  gap: 6,
  fontWeight: 700
};

const inputStyle: CSSProperties = {
  width: "100%",
  borderRadius: 12,
  border: "1px solid var(--card-border, var(--border))",
  padding: "10px 12px",
  background: "rgba(255,255,255,0.04)",
  color: "var(--text, #e5e7eb)"
};

const closeButtonStyle: CSSProperties = {
  border: "none",
  background: "transparent",
  color: "var(--muted)",
  fontSize: 20,
  cursor: "pointer",
  lineHeight: 1
};

const errorText: CSSProperties = {
  color: "var(--danger, #ef4444)",
  fontSize: 12,
  fontWeight: 600
};

const successText: CSSProperties = {
  color: "var(--success, #22c55e)",
  fontSize: 13,
  fontWeight: 700
};

const chipStyle = (
  active: boolean,
  theme: {
    primary: string;
    card: string;
    text: string;
    border: string;
    muted: string;
    radius: string;
    shadow: string;
    accentText?: string;
  },
  slotStyle: "classic" | "chips"
): CSSProperties => ({
  padding: "10px 12px",
  borderRadius: slotStyle === "chips" ? theme.radius : "10px",
  border: `1px solid ${active ? theme.primary : theme.border}`,
  background: active ? theme.primary : theme.card,
  color: active ? theme.accentText ?? "#fff" : theme.text,
  cursor: "pointer",
  display: "grid",
  gap: 2,
  minWidth: 110,
  textAlign: "left",
  boxShadow: active ? theme.shadow : "none",
  transition: "transform 120ms ease, box-shadow 120ms ease",
  transform: active ? "translateY(-1px)" : "translateY(0)"
});

function ctaButton(
  disabled: boolean,
  theme: {
    primary: string;
    card: string;
    text: string;
    border: string;
    muted: string;
    accentFrom?: string;
    accentTo?: string;
    accentText?: string;
    radius: string;
    shadow: string;
  }
): CSSProperties {
  return {
    width: "100%",
    borderRadius: theme.radius,
    border: "none",
    padding: "12px",
    fontWeight: 850,
    cursor: disabled ? "not-allowed" : "pointer",
    background: disabled
      ? theme.border
      : `linear-gradient(135deg, ${theme.accentFrom ?? theme.primary}, ${theme.accentTo ?? theme.primary})`,
    color: disabled ? theme.muted : theme.accentText ?? "#fff",
    boxShadow: disabled ? "none" : theme.shadow,
    transition: "transform 120ms ease, box-shadow 120ms ease",
    transform: disabled ? "translateY(0)" : "translateY(-0.5px)"
  };
}

function formatDateRu(date: string): string {
  const value = new Date(date);
  return value.toLocaleDateString("ru-RU", { day: "2-digit", month: "short" });
}

function formatDayShort(date: string): string {
  const value = new Date(date);
  return value.toLocaleDateString("ru-RU", { weekday: "short" });
}
