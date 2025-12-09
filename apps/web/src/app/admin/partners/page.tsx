"use client";

import { useMemo, type CSSProperties } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card } from "@linxy/ui/components/Card";
import { SafeArea } from "@linxy/ui/components/SafeArea";
import { useTelegram } from "@/hooks/useTelegram";
import { useRouter } from "next/navigation";

type Partner = {
  id: string;
  name: string;
  logoUrl?: string | null;
  websiteUrl?: string | null;
  isActive: boolean;
  order: number;
};

export default function PartnersPage(): JSX.Element {
  const { initData } = useTelegram();
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data, isLoading, isFetching, isError } = useQuery<{ partners: Partner[] }>({
    queryKey: ["partners"],
    queryFn: async () => {
      const res = await fetch("/api/partners", { headers: { "x-telegram-init-data": initData } });
      if (!res.ok) throw new Error("Не удалось загрузить партнёров");
      return res.json();
    },
    enabled: Boolean(initData)
  });

  const partners = useMemo(() => data?.partners ?? [], [data]);

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/partners/${id}`, {
        method: "DELETE",
        headers: { "x-telegram-init-data": initData }
      });
      if (!res.ok) throw new Error("Не удалось удалить партнёра");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["partners"] })
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const res = await fetch(`/api/partners/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-telegram-init-data": initData
        },
        body: JSON.stringify({ isActive })
      });
      if (!res.ok) throw new Error("Не удалось обновить партнёра");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["partners"] })
  });

  const reorderMutation = useMutation({
    mutationFn: async ({ id, order }: { id: string; order: number }) => {
      const res = await fetch(`/api/partners/${id}/order`, {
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
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["partners"] })
  });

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
        <h1 style={{ margin: 0, fontSize: 24 }}>Партнёры</h1>
        <button
          type="button"
          onClick={() => router.push("/admin/partners/new")}
          style={primaryBtn()}
        >
          Добавить партнёра
        </button>
      </div>

      <div style={{ marginTop: 16, display: "grid", gap: 12 }}>
        {isLoading || isFetching ? (
          <Card padded>
            <div style={{ color: "var(--muted)" }}>Загружаем партнёров...</div>
          </Card>
        ) : isError ? (
          <Card padded>
            <div style={{ color: "var(--danger)" }}>Не удалось загрузить партнёров. Проверьте подключение и повторите попытку.</div>
          </Card>
        ) : partners.length === 0 ? (
          <Card padded>
            <div style={{ color: "var(--muted)" }}>Партнёров пока нет</div>
          </Card>
        ) : (
          partners
            .slice()
            .sort((a: Partner, b: Partner) => a.order - b.order)
            .map((p: Partner, idx: number) => (
              <Card key={p.id} padded>
                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <div
                    style={{
                      width: 64,
                      height: 64,
                      borderRadius: 12,
                      background: p.logoUrl ? `url(${p.logoUrl}) center/cover` : "var(--border)"
                    }}
                  />
                  <div style={{ flex: 1, display: "grid", gap: 4 }}>
                    <div style={{ fontWeight: 700 }}>{p.name}</div>
                    {p.websiteUrl ? (
                      <a
                        href={p.websiteUrl}
                        target="_blank"
                        rel="noreferrer"
                        style={{ color: "var(--primary)", fontSize: 14 }}
                      >
                        {p.websiteUrl}
                      </a>
                    ) : (
                      <div style={{ color: "var(--muted)", fontSize: 14 }}>Ссылка не указана</div>
                    )}
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
                    <button type="button" onClick={() => router.push(`/admin/partners/${p.id}`)} style={ghostBtn()}>
                      Редактировать
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleMutation.mutate({ id: p.id, isActive: !p.isActive })}
                      style={ghostBtn()}
                    >
                      {p.isActive ? "Скрыть" : "Показать"}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteMutation.mutate(p.id)}
                      style={dangerBtn(deleteMutation.isPending)}
                    >
                      Удалить
                    </button>
                    <button
                      type="button"
                      disabled={idx === 0 || reorderMutation.isPending}
                      onClick={() => reorderMutation.mutate({ id: p.id, order: idx - 1 })}
                      style={ghostBtn(idx === 0 || reorderMutation.isPending)}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      disabled={idx === partners.length - 1 || reorderMutation.isPending}
                      onClick={() => reorderMutation.mutate({ id: p.id, order: idx + 1 })}
                      style={ghostBtn(idx === partners.length - 1 || reorderMutation.isPending)}
                    >
                      ↓
                    </button>
                  </div>
                </div>
              </Card>
            ))
        )}
      </div>
    </SafeArea>
  );
}

function primaryBtn(): CSSProperties {
  return {
    height: 40,
    padding: "0 14px",
    borderRadius: 12,
    border: "none",
    background: "var(--primary)",
    color: "#fff",
    cursor: "pointer"
  };
}

function ghostBtn(disabled = false): CSSProperties {
  return {
    padding: "8px 12px",
    borderRadius: 12,
    border: `1px solid var(--border)`,
    background: "var(--card)",
    color: "var(--text)",
    cursor: disabled ? "not-allowed" : "pointer",
    opacity: disabled ? 0.5 : 1
  };
}

function dangerBtn(disabled = false): CSSProperties {
  return {
    padding: "8px 12px",
    borderRadius: 12,
    border: `1px solid var(--border)`,
    background: disabled ? "var(--border)" : "var(--card)",
    color: disabled ? "var(--muted)" : "var(--danger)",
    cursor: disabled ? "not-allowed" : "pointer"
  };
}

