"use client";

import { useMemo, type CSSProperties } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card } from "@linxy/ui/components/Card";
import { SafeArea } from "@linxy/ui/components/SafeArea";
import { useTelegram } from "@/hooks/useTelegram";
import { useRouter } from "next/navigation";

type Product = {
  id: string;
  title: string;
  description?: string | null;
  imageUrl?: string | null;
  price?: number | null;
  oldPrice?: number | null;
  currency: string;
  ctaText: string;
  ctaUrl: string;
  isActive: boolean;
  type: "PHYSICAL" | "DIGITAL";
  digitalDelivery?: "LINK" | "MANUAL" | null;
  digitalUrl?: string | null;
  digitalInstruction?: string | null;
  order: number;
};

export default function ProductsPage(): JSX.Element {
  const { initData } = useTelegram();
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data, isLoading, isFetching, isError } = useQuery<{ products: Product[] }>({
    queryKey: ["products"],
    queryFn: async () => {
      const res = await fetch("/api/products", { headers: { "x-telegram-init-data": initData } });
      if (!res.ok) throw new Error("Не удалось загрузить продукты");
      return res.json();
    },
    enabled: Boolean(initData)
  });

  const products = useMemo(() => data?.products ?? [], [data]);

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/products/${id}`, {
        method: "DELETE",
        headers: { "x-telegram-init-data": initData }
      });
      if (!res.ok) throw new Error("Не удалось удалить продукт");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["products"] })
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const res = await fetch(`/api/products/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-telegram-init-data": initData
        },
        body: JSON.stringify({ isActive })
      });
      if (!res.ok) throw new Error("Не удалось обновить продукт");
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["products"] })
  });

  const reorderMutation = useMutation({
    mutationFn: async ({ id, order }: { id: string; order: number }) => {
      const res = await fetch(`/api/products/${id}/order`, {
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
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["products"] })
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
        <h1 style={{ margin: 0, fontSize: 24 }}>Мои продукты</h1>
        <button type="button" onClick={() => router.push("/admin/products/new")} style={primaryBtn()}>
          Добавить продукт
        </button>
      </div>

      <div style={{ marginTop: 16, display: "grid", gap: 12 }}>
        {isLoading || isFetching ? (
          <Card padded>
            <div style={{ color: "var(--muted)" }}>Загружаем продукты...</div>
          </Card>
        ) : isError ? (
          <Card padded>
            <div style={{ color: "var(--danger)" }}>Не удалось загрузить продукты. Проверьте подключение и повторите попытку.</div>
          </Card>
        ) : products.length === 0 ? (
          <Card padded>
            <div style={{ color: "var(--muted)" }}>Продуктов пока нет</div>
          </Card>
        ) : (
          products
            .slice()
            .sort((a: Product, b: Product) => a.order - b.order)
            .map((p: Product, idx: number) => (
              <Card key={p.id} padded>
                <div style={{ display: "flex", gap: 12 }}>
                  <div
                    style={{
                      width: 80,
                      height: 80,
                      borderRadius: 12,
                      background: p.imageUrl ? `url(${p.imageUrl}) center/cover` : "var(--border)"
                    }}
                  />
                  <div style={{ flex: 1, display: "grid", gap: 6 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                      <div>
                        <div style={{ fontWeight: 700 }}>{p.title}</div>
                        <div style={{ color: "var(--muted)", fontSize: 14 }}>{p.description}</div>
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 4, fontSize: 12 }}>
                          <span
                            style={{
                              padding: "2px 6px",
                              borderRadius: 6,
                              background: "var(--border)",
                              color: "var(--text)"
                            }}
                          >
                            {p.type === "DIGITAL" ? "Цифровой" : "Физический"}
                          </span>
                          {p.type === "DIGITAL" && p.digitalDelivery ? (
                            <span style={{ color: "var(--muted)" }}>
                              Доставка: {p.digitalDelivery === "LINK" ? "ссылка" : "вручную"}
                            </span>
                          ) : null}
                        </div>
                        {p.type === "DIGITAL" && p.digitalDelivery === "LINK" && p.digitalUrl ? (
                          <div style={{ color: "var(--muted)", fontSize: 12, marginTop: 4, wordBreak: "break-all" }}>
                            Ссылка: {p.digitalUrl}
                          </div>
                        ) : null}
                      </div>
                      <div style={{ textAlign: "right" }}>
                        {p.price ? (
                          <div style={{ fontWeight: 700 }}>{p.price} ₽</div>
                        ) : (
                          <div style={{ color: "var(--muted)" }}>Цена не указана</div>
                        )}
                        {p.oldPrice ? (
                          <div style={{ color: "var(--muted)", textDecoration: "line-through" }}>{p.oldPrice} ₽</div>
                        ) : null}
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      <button type="button" onClick={() => router.push(`/admin/products/${p.id}`)} style={ghostBtn()}>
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
                        disabled={idx === products.length - 1 || reorderMutation.isPending}
                        onClick={() => reorderMutation.mutate({ id: p.id, order: idx + 1 })}
                        style={ghostBtn(idx === products.length - 1 || reorderMutation.isPending)}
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

