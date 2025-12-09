"use client";

import { useRouter } from "next/navigation";
import { useMemo, type CSSProperties } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card } from "@linxy/ui/components/Card";
import { SafeArea } from "@linxy/ui/components/SafeArea";
import { useTelegram } from "@/hooks/useTelegram";

type Service = {
  id: string;
  title: string;
  description?: string | null;
  category?: string | null;
  price?: number | null;
  duration?: number | null;
  imageUrl?: string | null;
  ctaEnabled: boolean;
  ctaText?: string | null;
  ctaType?: "link" | "booking" | "telegram" | null;
  ctaUrl?: string | null;
  isActive: boolean;
  order: number;
};

export default function ServicesPage(): JSX.Element {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { initData } = useTelegram();

  const { data, isLoading, isFetching, isError } = useQuery<{ services: Service[] }>({
    queryKey: ["services"],
    queryFn: async () => {
      const res = await fetch("/api/services", {
        headers: { "x-telegram-init-data": initData }
      });
      if (!res.ok) {
        throw new Error("Не удалось загрузить услуги");
      }
      return res.json();
    },
    enabled: Boolean(initData)
  });

  const services = useMemo(() => data?.services ?? [], [data]);

  const updateMutation = useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: Partial<Service> }) => {
      const res = await fetch(`/api/services/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-telegram-init-data": initData
        },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error("Не удалось обновить услугу");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["services"] })
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/services/${id}`, {
        method: "DELETE",
        headers: { "x-telegram-init-data": initData }
      });
      if (!res.ok) throw new Error("Не удалось удалить услугу");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["services"] })
  });

  const reorderMutation = useMutation({
    mutationFn: async ({ id, order }: { id: string; order: number }) => {
      const res = await fetch(`/api/services/${id}/order`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-telegram-init-data": initData
        },
        body: JSON.stringify({ order })
      });
      if (!res.ok) throw new Error("Не удалось изменить порядок");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["services"] })
  });

  const stats = useMemo(() => {
    const total = services.length;
    const active = services.filter((s) => s.isActive).length;
    const hidden = total - active;
    return { total, active, hidden };
  }, [services]);

  return (
    <SafeArea>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 8
        }}
      >
        <h1 style={{ margin: 0, fontSize: 24 }}>Мои услуги</h1>
        <button
          type="button"
          onClick={() => router.push("/admin/services/new")}
          style={{
            height: 40,
            padding: "0 14px",
            borderRadius: 12,
            border: "none",
            background: "var(--primary)",
            color: "#fff",
            cursor: "pointer"
          }}
        >
          Добавить услугу
        </button>
      </div>

      <div style={{ display: "flex", gap: 12, marginTop: 12, flexWrap: "wrap" }}>
        <Stat label="Всего" value={stats.total} />
        <Stat label="Активных" value={stats.active} />
        <Stat label="Скрытых" value={stats.hidden} />
      </div>

      <div style={{ marginTop: 16, display: "grid", gap: 12 }}>
        {isLoading || isFetching ? (
          <Card padded>
            <div style={{ color: "var(--muted)" }}>Загружаем услуги...</div>
          </Card>
        ) : isError ? (
          <Card padded>
            <div style={{ color: "var(--danger)" }}>Не удалось загрузить услуги. Проверьте подключение и повторите попытку.</div>
          </Card>
        ) : services.length === 0 ? (
          <Card padded>
            <div style={{ color: "var(--muted)" }}>Услуг пока нет.</div>
          </Card>
        ) : (
          services
            .slice()
            .sort((a: Service, b: Service) => a.order - b.order)
            .map((svc: Service, idx: number) => (
              <Card key={svc.id} padded>
                <div style={{ display: "flex", gap: 12 }}>
                  <div
                    style={{
                      width: 72,
                      height: 72,
                      borderRadius: 12,
                      background: svc.imageUrl ? `url(${svc.imageUrl}) center/cover` : "var(--border)"
                    }}
                  />
                  <div style={{ flex: 1, display: "grid", gap: 6 }}>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <div>
                        <div style={{ fontWeight: 700 }}>{svc.title}</div>
                        <div style={{ color: "var(--muted)", fontSize: 14 }}>{svc.description}</div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        {svc.price ? (
                          <div style={{ fontWeight: 600 }}>{svc.price} ₽</div>
                        ) : (
                          <div style={{ color: "var(--muted)" }}>Без цены</div>
                        )}
                        {svc.duration ? (
                          <div style={{ color: "var(--muted)", fontSize: 13 }}>{svc.duration} мин</div>
                        ) : null}
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <button
                        type="button"
                        onClick={() => router.push(`/admin/services/${svc.id}`)}
                        style={btn("var(--card)", "var(--text)", "var(--border)")}
                      >
                        Редактировать
                      </button>
                      <button
                        type="button"
                        onClick={() => updateMutation.mutate({ id: svc.id, payload: { isActive: !svc.isActive } })}
                        style={btn(
                          svc.isActive ? "var(--card)" : "var(--border)",
                          "var(--text)",
                          "var(--border)",
                          updateMutation.isPending
                        )}
                      >
                        {svc.isActive ? "Скрыть" : "Показать"}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteMutation.mutate(svc.id)}
                        style={btn("var(--border)", "var(--danger)", "var(--border)", deleteMutation.isPending)}
                      >
                        Удалить
                      </button>
                      <button
                        type="button"
                        disabled={idx === 0 || reorderMutation.isPending}
                        onClick={() => reorderMutation.mutate({ id: svc.id, order: idx - 1 })}
                        style={btn(
                          "var(--card)",
                          "var(--text)",
                          "var(--border)",
                          idx === 0 || reorderMutation.isPending
                        )}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        disabled={idx === services.length - 1 || reorderMutation.isPending}
                        onClick={() => reorderMutation.mutate({ id: svc.id, order: idx + 1 })}
                        style={btn(
                          "var(--card)",
                          "var(--text)",
                          "var(--border)",
                          idx === services.length - 1 || reorderMutation.isPending
                        )}
                      >
                        ↓
                      </button>
                    </div>
                  </div>
                </div>
              </Card>
            ))
        )}
      </div>
    </SafeArea>
  );
}

function Stat({ label, value }: { label: string; value: number }): JSX.Element {
  return (
    <Card padded>
      <div style={{ fontSize: 12, color: "var(--muted)" }}>{label}</div>
      <div style={{ fontSize: 20, fontWeight: 700 }}>{value}</div>
    </Card>
  );
}

function btn(bg: string, color: string, border: string, disabled = false): CSSProperties {
  return {
    padding: "8px 12px",
    borderRadius: 12,
    border: `1px solid ${border}`,
    background: bg,
    color,
    cursor: disabled ? "not-allowed" : "pointer",
    opacity: disabled ? 0.5 : 1
  };
}

