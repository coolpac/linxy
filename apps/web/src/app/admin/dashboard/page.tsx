"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { BigCTA, Card, SafeArea } from "@linxy/ui";
import { StatCard, SectionCard } from "@/components/admin/DashboardCards";
import { useTelegram } from "@/hooks/useTelegram";
import AppLoading from "@/app/loading";

type DashboardData = {
  landing: { id: string; slug: string; title: string; status: string; publishedAt: string | null };
  subscription: { plan: string; status: string; currentPeriodEnd: string | null; daysLeft: number };
  features: { hasVerificationBadge: boolean; hasBrandRemoved: boolean; hasScheduleFeature: boolean };
  stats: { views7d: number; bookings7d: number; ctaClicks7d: number };
};

type LandingOption = { id: string; slug: string; botUsername: string | null };

export default function DashboardPage(): JSX.Element {
  const router = useRouter();
  const { initData, isReady } = useTelegram();
  const [landings, setLandings] = useState<LandingOption[]>([]);
  const [activeLandingId, setActiveLandingId] = useState<string | null>(null);
  const [switching, setSwitching] = useState(false);
  const [switchError, setSwitchError] = useState<string | null>(null);

  const { data, isLoading, isError } = useQuery<{ ok: true } & DashboardData>({
    queryKey: ["dashboard"],
    queryFn: async () => {
      const res = await fetch("/api/dashboard", {
        headers: { "x-telegram-init-data": initData }
      });
      if (res.status === 401) {
        throw new Error("unauthorized");
      }
      if (!res.ok) {
        throw new Error("failed");
      }
      return res.json();
    },
    enabled: isReady && Boolean(initData)
  });

  useEffect(() => {
    const loadLandings = async (): Promise<void> => {
      if (!isReady || !initData) return;
      try {
        const res = await fetch("/api/owner/landings", {
          headers: { "x-telegram-init-data": initData }
        });
        if (!res.ok) return;
        const json = (await res.json()) as { activeLandingId: string | null; landings: LandingOption[] };
        setLandings(json.landings);
        setActiveLandingId(json.activeLandingId ?? json.landings[0]?.id ?? null);
      } catch {
        /* ignore */
      }
    };
    void loadLandings();
  }, [isReady, initData]);

  const handleSwitchLanding = async (landingId: string): Promise<void> => {
    if (!initData || landingId === activeLandingId) return;
    setSwitching(true);
    setSwitchError(null);
    try {
      const res = await fetch("/api/owner/active-landing", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-telegram-init-data": initData
        },
        body: JSON.stringify({ landingId })
      });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload?.message ?? "Не удалось переключить лендинг");
      }
      setActiveLandingId(landingId);
      router.refresh();
    } catch (err) {
      setSwitchError(err instanceof Error ? err.message : "Не удалось переключить лендинг");
    } finally {
      setSwitching(false);
    }
  };

  const stats = useMemo(
    () => ({
      views: data?.stats.views7d ?? 0,
      bookings: data?.stats.bookings7d ?? 0,
      ctas: data?.stats.ctaClicks7d ?? 0
    }),
    [data]
  );

  if (!isReady || isLoading) {
    return <AppLoading />;
  }

  if (isError || !data) {
    return (
      <SafeArea>
        <Card padded>
          <div style={{ color: "var(--danger)" }}>Не удалось загрузить данные. Попробуйте позже.</div>
        </Card>
      </SafeArea>
    );
  }

  return (
    <SafeArea>
      <div
        style={{
          display: "grid",
          gap: 12,
          paddingBottom: 72
        }}
      >
        {landings.length > 1 ? (
          <Card padded>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <div style={{ display: "grid", gap: 4 }}>
                <div style={{ color: "var(--muted)", fontSize: 12, letterSpacing: ".04em", textTransform: "uppercase" }}>
                  Текущий лендинг/бот
                </div>
                <div style={{ fontWeight: 700, fontSize: 16 }}>
                  {landings.find((l) => l.id === activeLandingId)?.botUsername
                    ? `@${landings.find((l) => l.id === activeLandingId)?.botUsername}`
                    : landings.find((l) => l.id === activeLandingId)?.slug ?? "—"}
                </div>
              </div>
              <div style={{ position: "relative" }}>
                <select
                  value={activeLandingId ?? ""}
                  onChange={(e) => handleSwitchLanding(e.target.value)}
                  disabled={switching}
                  style={{
                    padding: "10px 36px 10px 12px",
                    borderRadius: 12,
                    border: "1px solid var(--border)",
                    background: "var(--card)",
                    color: "var(--text)",
                    minWidth: 200,
                    appearance: "none",
                    fontWeight: 600
                  }}
                >
                  {landings.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.botUsername ? `@${l.botUsername}` : l.slug}
                    </option>
                  ))}
                </select>
                <span
                  style={{
                    position: "absolute",
                    right: 12,
                    top: "50%",
                    transform: "translateY(-50%)",
                    color: "var(--muted)",
                    pointerEvents: "none"
                  }}
                >
                  ▾
                </span>
              </div>
            </div>
            {switchError ? <div style={{ color: "var(--danger)", marginTop: 6, fontSize: 12 }}>{switchError}</div> : null}
          </Card>
        ) : null}

        <Hero
          title={data.landing.title}
          status={data.landing.status}
          slug={data.landing.slug}
          publishedAt={data.landing.publishedAt}
          plan={data.subscription.plan}
          daysLeft={data.subscription.daysLeft}
          landings={landings}
          activeLandingId={activeLandingId}
          onSwitchLanding={handleSwitchLanding}
          switching={switching}
        />

        <StatRow stats={stats} />

        <SectionCard
          title="Подписка"
          action={<span>{data.subscription.currentPeriodEnd ? `до ${formatDate(data.subscription.currentPeriodEnd)}` : ""}</span>}
        >
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
            <div style={{ display: "grid", gap: 6 }}>
              <div style={{ fontWeight: 700, fontSize: 17 }}>{data.subscription.plan}</div>
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", color: "var(--muted)", fontSize: 13 }}>
                <StatusPill tone={data.subscription.status === "active" ? "success" : "warning"}>
                  {data.subscription.status === "active" ? "Активна" : "Ожидает оплаты"}
                </StatusPill>
                <span>Дней до окончания: {data.subscription.daysLeft}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => router.push("/admin/plans")}
              style={{
                height: 44,
                padding: "0 14px",
                borderRadius: 14,
                border: "1px solid var(--border)",
                background: "linear-gradient(135deg, var(--primary), #5ac8fa)",
                color: "#fff",
                fontWeight: 600,
                cursor: "pointer",
                boxShadow: "0 10px 24px rgba(0,0,0,0.12)"
              }}
            >
              Улучшить
            </button>
          </div>
        </SectionCard>

        <SectionCard title="Фичи">
          <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
            <FeatureCard
              title="Верификация"
              description="Значок доверия в вашем мини‑приложении"
              active={data.features.hasVerificationBadge}
              icon={<ShieldIcon />}
            />
            <FeatureCard
              title="Брендинг"
              description="Уберите наш логотип и настройте свой"
              active={data.features.hasBrandRemoved}
              icon={<PaintIcon />}
            />
            <FeatureCard
              title="Запись"
              description="Принимайте брони прямо в Telegram"
              active={data.features.hasScheduleFeature}
              icon={<CalendarCheckIcon />}
            />
          </div>
        </SectionCard>

        <SectionCard title="Контент">
          <QuickLinksGrid>
            <QuickLink title="Услуги" description="Карточки услуг и цен" onClick={() => router.push("/admin/services")} icon={<ListIcon />} />
            <QuickLink title="Расписание" description="Слоты для записи" onClick={() => router.push("/admin/schedule")} icon={<ClockIcon />} />
            <QuickLink title="Галерея" description="Фото и медиа" onClick={() => router.push("/admin/gallery")} icon={<ImageIcon />} />
          </QuickLinksGrid>
        </SectionCard>

        <SectionCard title="Клиенты">
          <QuickLinksGrid>
            <QuickLink title="Записи" description="Управление заявками" onClick={() => router.push("/admin/bookings")} icon={<CalendarCheckIcon />} />
            <QuickLink title="Аудитория" description="Подписчики и клиенты" onClick={() => router.push("/admin/audience")} icon={<UsersIcon />} />
            <QuickLink title="Рассылка" description="Сообщения и кампании" onClick={() => router.push("/admin/broadcast")} icon={<SendIcon />} />
            <QuickLink title="Аналитика" description="Метрики и конверсии" onClick={() => router.push("/admin/analytics")} icon={<ChartIcon />} />
          </QuickLinksGrid>
        </SectionCard>

        <SectionCard title="Настройки">
          <QuickLinksGrid>
            <QuickLink title="Ссылка на лендинг" description="Короткая ссылка" onClick={() => router.push("/admin/landing-link")} icon={<LinkIcon />} />
            <QuickLink title="Настройки бота" description="Каналы, приветствие, уведомления" onClick={() => router.push("/admin/bot-settings")} icon={<BotIcon />} />
            <QuickLink title="Редакторы" description="Команда и права" onClick={() => router.push("/admin/editors")} icon={<ShieldIcon />} />
            <QuickLink title="Язык" description="Локализация интерфейса" onClick={() => router.push("/admin/language")} icon={<GlobeIcon />} />
          </QuickLinksGrid>
        </SectionCard>
      </div>

      <div style={{ height: 16 }} />
      <BigCTA onClick={() => router.push("/admin/landing/edit")}>Редактировать лендинг</BigCTA>
    </SafeArea>
  );
}

function StatRow({
  stats
}: {
  stats: { views: number; bookings: number; ctas: number };
}): JSX.Element {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
      <StatCard title="Просмотры" value={stats.views.toString()} muted="за 7 дней" icon={<EyeIcon />} accent="linear-gradient(135deg, rgba(99,102,241,0.22), rgba(139,92,246,0.3))" />
      <StatCard title="Записи" value={stats.bookings.toString()} muted="за 7 дней" icon={<CalendarIcon />} accent="linear-gradient(135deg, rgba(16,185,129,0.22), rgba(34,197,94,0.3))" />
      <StatCard title="CTA клики" value={stats.ctas.toString()} muted="за 7 дней" icon={<BoltIcon />} accent="linear-gradient(135deg, rgba(245,158,11,0.22), rgba(249,115,22,0.32))" />
    </div>
  );
}

function Hero({
  title,
  status,
  slug,
  publishedAt,
  plan,
  daysLeft,
  landings,
  activeLandingId,
  onSwitchLanding,
  switching,
  fullWidth
}: {
  title: string;
  status: string;
  slug: string;
  publishedAt: string | null;
  plan: string;
  daysLeft: number;
  landings: LandingOption[];
  activeLandingId: string | null;
  onSwitchLanding: (id: string) => void;
  switching: boolean;
  fullWidth?: boolean;
}): JSX.Element {
  const isPublished = status?.toLowerCase() === "published";
  const statusLabel = isPublished ? "Опубликован" : "Черновик";
  const publishedLabel = publishedAt ? `Обновлено ${formatDate(publishedAt)}` : "Ещё не опубликован";

  return (
    <div
      style={{
        gridColumn: fullWidth ? "1 / -1" : undefined,
        padding: 18,
        borderRadius: 18,
        background: "linear-gradient(145deg, #0b1224, #0f172a 55%, #111827)",
        color: "#e5e7eb",
        boxShadow: "0 18px 44px rgba(0,0,0,0.28)",
        position: "relative",
        overflow: "hidden",
        isolation: "isolate",
        border: "1px solid rgba(255,255,255,0.08)"
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: "-10% 10% auto auto",
          width: "50%",
          aspectRatio: "1 / 1",
          background: "radial-gradient(circle, rgba(99,102,241,0.18), transparent 55%)",
          filter: "blur(12px)"
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: "auto auto -10% -10%",
          width: "50%",
          aspectRatio: "1 / 1",
          background: "radial-gradient(circle, rgba(14,165,233,0.15), transparent 55%)",
          filter: "blur(12px)"
        }}
      />
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start", flexWrap: "wrap" }}>
        <div style={{ display: "grid", gap: 8, flex: 1 }}>
          <div style={{ color: "#a5b4fc", letterSpacing: ".08em", textTransform: "uppercase", fontSize: 12 }}>Дашборд</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: "#fff" }}>{title}</div>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <StatusPill tone={isPublished ? "success" : "warning"}>{statusLabel}</StatusPill>
            <MetaPill>@{slug}</MetaPill>
            <span style={{ color: "#cbd5e1", fontSize: 13 }}>{publishedLabel}</span>
          </div>
        </div>
        <div style={{ display: "grid", gap: 10, minWidth: 240, alignSelf: "flex-start" }}>
          <LandingSelect
            landings={landings}
            activeLandingId={activeLandingId}
            onSwitch={onSwitchLanding}
            switching={switching}
          />
          <PlanCard plan={plan} daysLeft={daysLeft} />
        </div>
      </div>
    </div>
  );
}

function MetaPill({ children }: { children: React.ReactNode }): JSX.Element {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "6px 10px",
        borderRadius: 999,
        background: "rgba(255,255,255,0.08)",
        color: "#e5e7eb",
        fontSize: 13,
        border: "1px solid rgba(255,255,255,0.12)"
      }}
    >
      {children}
    </span>
  );
}

function StatusPill({
  children,
  tone
}: {
  children: React.ReactNode;
  tone?: "success" | "warning" | "muted";
}): JSX.Element {
  const palette =
    tone === "success"
      ? { bg: "rgba(16,185,129,0.12)", color: "#10b981" }
      : tone === "warning"
        ? { bg: "rgba(245,158,11,0.16)", color: "#f59e0b" }
        : { bg: "rgba(148,163,184,0.16)", color: "#cbd5e1" };

  return (
    <span
      style={{
        padding: "6px 10px",
        borderRadius: 999,
        background: palette.bg,
        color: palette.color,
        fontWeight: 600,
        fontSize: 13,
        border: "1px solid rgba(255,255,255,0.08)"
      }}
    >
      {children}
    </span>
  );
}

function FeatureCard({
  title,
  description,
  active,
  icon
}: {
  title: string;
  description: string;
  active: boolean;
  icon?: React.ReactNode;
}): JSX.Element {
  return (
    <div
      style={{
        padding: 14,
        borderRadius: "var(--radius)",
        border: `1px solid ${active ? "rgba(16,185,129,0.28)" : "var(--border)"}`,
        background: active
          ? "linear-gradient(180deg, rgba(16,185,129,0.08), rgba(34,197,94,0.04))"
          : "linear-gradient(180deg, rgba(255,255,255,0.04), rgba(255,255,255,0))",
        boxShadow: "var(--shadow)",
        display: "grid",
        gap: 6
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {icon ? (
            <IconBubble>{icon}</IconBubble>
          ) : null}
          <div style={{ fontWeight: 700 }}>{title}</div>
        </div>
        <StatusPill tone={active ? "success" : "muted"}>{active ? "Включено" : "Неактивно"}</StatusPill>
      </div>
      <div style={{ color: "var(--muted)", fontSize: 13 }}>{description}</div>
    </div>
  );
}

function QuickLinksGrid({ children }: { children: React.ReactNode }): JSX.Element {
  return (
    <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))" }}>
      {children}
    </div>
  );
}

function QuickLink({
  title,
  description,
  onClick,
  icon
}: {
  title: string;
  description: string;
  onClick: () => void;
  icon?: React.ReactNode;
}): JSX.Element {
  return (
    <div
      role="button"
      onClick={onClick}
      style={{
        padding: 14,
        borderRadius: "var(--radius)",
        border: "1px solid var(--border)",
        background: "linear-gradient(180deg, rgba(255,255,255,0.06), rgba(255,255,255,0))",
        boxShadow: "var(--shadow)",
        display: "grid",
        gap: 6,
        cursor: "pointer",
        transition: "transform 120ms ease, box-shadow 120ms ease, border-color 120ms ease"
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "translateY(-1px)";
        e.currentTarget.style.boxShadow = "0 14px 32px rgba(0,0,0,0.18)";
        e.currentTarget.style.borderColor = "rgba(76,110,245,0.35)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "translateY(0)";
        e.currentTarget.style.boxShadow = "var(--shadow)";
        e.currentTarget.style.borderColor = "var(--border)";
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        {icon ? <IconBubble small>{icon}</IconBubble> : null}
        <div style={{ fontWeight: 700 }}>{title}</div>
      </div>
      <div style={{ color: "var(--muted)", fontSize: 13 }}>{description}</div>
      <div style={{ color: "var(--primary)", fontWeight: 600, fontSize: 13 }}>Перейти →</div>
    </div>
  );
}

function formatDate(date: string): string {
  try {
    return new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "short" }).format(new Date(date));
  } catch {
    return date;
  }
}

function PlanCard({ plan, daysLeft }: { plan: string; daysLeft: number }): JSX.Element {
  return (
    <div
      style={{
        padding: "12px 14px",
        borderRadius: 14,
        background: "rgba(255,255,255,0.06)",
        color: "#e5e7eb",
        minWidth: 180,
        border: "1px solid rgba(255,255,255,0.12)",
        boxShadow: "0 10px 24px rgba(0,0,0,0.18)"
      }}
    >
      <div style={{ fontSize: 12, textTransform: "uppercase", letterSpacing: ".08em", color: "#93c5fd", marginBottom: 4 }}>План</div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <span style={{ fontWeight: 800, color: "#fff", fontSize: 16 }}>{plan}</span>
        <span style={{ fontSize: 12, color: "#cbd5e1" }}>Дней: {daysLeft}</span>
      </div>
    </div>
  );
}

function LandingSelect({
  landings,
  activeLandingId,
  onSwitch,
  switching
}: {
  landings: LandingOption[];
  activeLandingId: string | null;
  onSwitch: (id: string) => void;
  switching: boolean;
}): JSX.Element {
  const disabled = landings.length <= 1 || switching;
  const label = landings.find((l) => l.id === activeLandingId) ?? landings[0];
  return (
    <div style={{ display: "grid", gap: 6 }}>
      <div style={{ color: "#93c5fd", fontSize: 12, letterSpacing: ".06em", textTransform: "uppercase" }}>
        Лендинг/бот
      </div>
      <div
        style={{
          position: "relative",
          borderRadius: 14,
          border: "1px solid rgba(255,255,255,0.14)",
          background: "rgba(255,255,255,0.06)",
          overflow: "hidden",
          boxShadow: "0 10px 24px rgba(0,0,0,0.2)"
        }}
      >
        <select
          value={activeLandingId ?? label?.id ?? ""}
          onChange={(e) => onSwitch(e.target.value)}
          disabled={disabled}
          style={{
            width: "100%",
            padding: "12px 40px 12px 12px",
            border: "none",
            background: "transparent",
            color: "#e5e7eb",
            appearance: "none",
            fontWeight: 700,
            fontSize: 14,
            outline: "none",
            cursor: disabled ? "not-allowed" : "pointer"
          }}
        >
          {landings.map((l) => (
            <option key={l.id} value={l.id}>
              {l.botUsername ? `@${l.botUsername}` : l.slug}
            </option>
          ))}
        </select>
        <span
          style={{
            position: "absolute",
            right: 12,
            top: "50%",
            transform: "translateY(-50%)",
            color: "rgba(255,255,255,0.7)",
            pointerEvents: "none"
          }}
        >
          ▾
        </span>
      </div>
      {disabled ? (
        <span style={{ color: "rgba(255,255,255,0.55)", fontSize: 12 }}>Доступен один лендинг</span>
      ) : null}
    </div>
  );
}

function IconBubble({ children, small }: { children: React.ReactNode; small?: boolean }): JSX.Element {
  const size = small ? 32 : 40;
  return (
    <span
      style={{
        width: size,
        height: size,
        borderRadius: 12,
        background: "rgba(255,255,255,0.08)",
        border: "1px solid rgba(255,255,255,0.12)",
        display: "grid",
        placeItems: "center",
        color: "var(--text)",
        flexShrink: 0
      }}
    >
      {children}
    </span>
  );
}

function ShieldIcon(): JSX.Element {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 21s8-3.5 8-10V6l-8-3-8 3v5c0 6.5 8 10 8 10Z" />
      <path d="m9.5 12.5 2 2 3-4" />
    </svg>
  );
}

function PaintIcon(): JSX.Element {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="m14 3 7 7-8.5 8.5a2 2 0 0 1-2.8 0L3 12.8a2 2 0 0 1 0-2.8L11 2" />
      <path d="m15 5-3 3" />
    </svg>
  );
}

function CalendarCheckIcon(): JSX.Element {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3.5" y="4.5" width="17" height="16" rx="2.2" />
      <path d="M7.5 3.5v3M16.5 3.5v3M3.5 9.5h17" />
      <path d="m9.5 14.5 1.8 1.8 3.2-3.3" />
    </svg>
  );
}

function ListIcon(): JSX.Element {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 6h12M8 12h12M8 18h12" />
      <circle cx="4" cy="6" r="1.2" />
      <circle cx="4" cy="12" r="1.2" />
      <circle cx="4" cy="18" r="1.2" />
    </svg>
  );
}

function ClockIcon(): JSX.Element {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

function ImageIcon(): JSX.Element {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
      <circle cx="9" cy="10" r="1.6" />
      <path d="m6 17 4-4 3 3 4-4 1.5 1.5" />
    </svg>
  );
}

function UsersIcon(): JSX.Element {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="3" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a3 3 0 0 1 0 5.74" />
    </svg>
  );
}

function SendIcon(): JSX.Element {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="m22 2-7 20-4-9-9-4Z" />
      <path d="M22 2 11 13" />
    </svg>
  );
}

function ChartIcon(): JSX.Element {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 19V5" />
      <path d="M9 19v-7" />
      <path d="M14 19V9" />
      <path d="M19 19V4" />
    </svg>
  );
}

function LinkIcon(): JSX.Element {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 13a5 5 0 0 0 7.07 0l1.41-1.41a5 5 0 1 0-7.07-7.07L10 6" />
      <path d="M14 11a5 5 0 0 0-7.07 0l-1.41 1.41a5 5 0 1 0 7.07 7.07L14 18" />
    </svg>
  );
}

function BotIcon(): JSX.Element {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <rect x="5" y="7" width="14" height="10" rx="2" />
      <path d="M9 17v2" />
      <path d="M15 17v2" />
      <path d="M12 7V4" />
      <circle cx="9" cy="12" r="1" />
      <circle cx="15" cy="12" r="1" />
    </svg>
  );
}

function GlobeIcon(): JSX.Element {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3c2.5 3 2.5 15 0 18" />
      <path d="M12 3c-2.5 3-2.5 15 0 18" />
    </svg>
  );
}

function EyeIcon(): JSX.Element {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#f8fafc" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6S2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.7" />
    </svg>
  );
}

function CalendarIcon(): JSX.Element {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#f8fafc" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3.5" y="4.5" width="17" height="16" rx="2.2" />
      <path d="M7.5 3.5v3M16.5 3.5v3M3.5 9.5h17" />
      <path d="M8 13h3v3H8zM13 13h3v3h-3z" />
    </svg>
  );
}

function BoltIcon(): JSX.Element {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#f8fafc" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="m12 2.5-6.5 10H12L9.5 21.5l9-12H12l3-7Z" />
    </svg>
  );
}



