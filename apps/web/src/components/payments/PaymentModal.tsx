"use client";

import { useState } from "react";
import { BigCTA } from "@linxy/ui/components/BigCTA";
import { Card } from "@linxy/ui/components/Card";
import { useTelegram } from "@/hooks/useTelegram";

type Provider = "telegram" | "yookassa";

type PaymentType =
  | "SUBSCRIPTION"
  | "ADDON_BADGE"
  | "ADDON_BRAND_REMOVAL"
  | "ADDON_ANALYTICS"
  | "TEMPLATE_PURCHASE";

type SubscriptionPlan = "PRO" | "PREMIUM";

type PaymentItem = {
  title: string;
  description?: string;
  amountLabel: string;
  type: PaymentType;
  plan?: SubscriptionPlan;
  landingId?: string;
  templateId?: string;
};

type PaymentModalProps = {
  open: boolean;
  onClose: () => void;
  item: PaymentItem;
};

export function PaymentModal({ open, onClose, item }: PaymentModalProps): JSX.Element | null {
  const { initData, tg } = useTelegram();
  const [loading, setLoading] = useState<Provider | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const createPayment = async (provider: Provider): Promise<void> => {
    if (!initData) {
      setError("Нет данных Telegram. Перезагрузите приложение.");
      return;
    }
    setLoading(provider);
    setError(null);
    try {
      const res = await fetch("/api/payments/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-telegram-init-data": initData
        },
        body: JSON.stringify({
          provider,
          type: item.type,
          plan: item.plan,
          landingId: item.landingId,
          templateId: item.templateId
        })
      });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload?.message ?? "Не удалось создать платёж");
      }
      const payload = (await res.json()) as { url: string; provider: Provider };

      if (payload.provider === "telegram") {
        if (tg?.openInvoice) {
          tg.openInvoice(payload.url);
        } else {
          window.open(payload.url, "_blank", "noopener");
        }
      } else {
        window.location.href = payload.url;
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка оплаты");
    } finally {
      setLoading(null);
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.45)",
        display: "grid",
        placeItems: "center",
        padding: 16,
        zIndex: 1000
      }}
      role="dialog"
      aria-modal="true"
    >
      <div style={{ width: "100%", maxWidth: 420 }}>
        <Card padded>
          <div style={{ display: "grid", gap: 12 }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: 18 }}>{item.title}</div>
              {item.description ? <div style={{ color: "var(--muted)", marginTop: 4 }}>{item.description}</div> : null}
            </div>

            <div style={{ fontWeight: 700 }}>Сумма: {item.amountLabel}</div>

            <div style={{ display: "grid", gap: 8 }}>
              <button
                type="button"
                onClick={() => createPayment("telegram")}
                disabled={loading === "telegram"}
                style={ctaButton()}
              >
                {loading === "telegram" ? "Создаём счёт..." : "Оплатить в Telegram (Stars)"}
              </button>
              <button
                type="button"
                onClick={() => createPayment("yookassa")}
                disabled={loading === "yookassa"}
                style={ghostButton()}
              >
                {loading === "yookassa" ? "Создаём счёт..." : "Оплатить картой (YooKassa)"}
              </button>
            </div>

            {error ? <div style={{ color: "var(--danger)", fontSize: 13 }}>{error}</div> : null}

            <BigCTA onClick={onClose} disabled={loading !== null}>
              Закрыть
            </BigCTA>
          </div>
        </Card>
      </div>
    </div>
  );
}

function ctaButton(): React.CSSProperties {
  return {
    height: 44,
    borderRadius: 12,
    border: "none",
    background: "var(--primary)",
    color: "#fff",
    fontWeight: 700,
    cursor: "pointer"
  };
}

function ghostButton(): React.CSSProperties {
  return {
    height: 44,
    borderRadius: 12,
    border: `1px solid var(--border)`,
    background: "var(--card)",
    color: "var(--text)",
    fontWeight: 700,
    cursor: "pointer"
  };
}


