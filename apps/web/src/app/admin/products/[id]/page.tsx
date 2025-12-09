"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, type CSSProperties } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BigCTA, Card, Field, SafeArea, SectionTitle, Switch } from "@linxy/ui";
import { useTelegram } from "@/hooks/useTelegram";
import { ImageUploader } from "@/components/media/ImageUploader";

const priceHints = "Цена в ₽";

type ProductPayload = {
  title: string;
  description?: string | null;
  imageUrl?: string | null;
  price?: number | null;
  oldPrice?: number | null;
  currency?: string;
  ctaText: string;
  ctaUrl: string;
  isActive: boolean;
  type: "PHYSICAL" | "DIGITAL";
  digitalDelivery?: "LINK" | "MANUAL" | null;
  digitalUrl?: string | null;
  digitalInstruction?: string | null;
};

export default function ProductEditPage(): JSX.Element {
  const params = useParams<{ id: string }>();
  const isNew = params.id === "new";
  const router = useRouter();
  const { initData } = useTelegram();
  const queryClient = useQueryClient();

  const { data: landingData } = useQuery<{ landing: { id: string } }>({
    queryKey: ["landing-dashboard"],
    queryFn: async () => {
      const res = await fetch("/api/dashboard", { headers: { "x-telegram-init-data": initData } });
      if (!res.ok) throw new Error("Не удалось загрузить лендинг");
      return res.json();
    },
    enabled: Boolean(initData)
  });

  const { data, isLoading } = useQuery<{ product: ProductPayload }>({
    queryKey: ["product", params.id],
    queryFn: async () => {
      const res = await fetch(`/api/products/${params.id}`, { headers: { "x-telegram-init-data": initData } });
      if (!res.ok) throw new Error("Не удалось загрузить продукт");
      return res.json();
    },
    enabled: !isNew && Boolean(initData)
  });

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [price, setPrice] = useState("");
  const [oldPrice, setOldPrice] = useState("");
  const [ctaText, setCtaText] = useState("Купить");
  const [ctaUrl, setCtaUrl] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [productType, setProductType] = useState<"PHYSICAL" | "DIGITAL">("PHYSICAL");
  const [digitalDelivery, setDigitalDelivery] = useState<"LINK" | "MANUAL">("LINK");
  const [digitalUrl, setDigitalUrl] = useState("");
  const [digitalInstruction, setDigitalInstruction] = useState("");
  const landingId = landingData?.landing.id ?? "";

  useEffect(() => {
    if (!isNew && data?.product) {
      const p = data.product;
      setTitle(p.title);
      setDescription(p.description ?? "");
      setImageUrl(p.imageUrl ?? "");
      setPrice(p.price ? String(p.price) : "");
      setOldPrice(p.oldPrice ? String(p.oldPrice) : "");
      setCtaText(p.ctaText);
      setCtaUrl(p.ctaUrl);
      setIsActive(p.isActive);
      setProductType((p as ProductPayload).type ?? "PHYSICAL");
      setDigitalDelivery(((p as ProductPayload).digitalDelivery as "LINK" | "MANUAL") ?? "LINK");
      setDigitalUrl(((p as ProductPayload).digitalUrl as string) ?? "");
      setDigitalInstruction(((p as ProductPayload).digitalInstruction as string) ?? "");
    }
  }, [data, isNew]);

  const mutation = useMutation({
    mutationFn: async () => {
      const trimmedDigitalUrl = digitalUrl.trim();
      const trimmedInstruction = digitalInstruction.trim();
      const isDigital = productType === "DIGITAL";
      const delivery = isDigital ? digitalDelivery : null;
      const payload: ProductPayload = {
        title: title.trim(),
        description: description.trim() || undefined,
        imageUrl: imageUrl.trim() || undefined,
        price: price ? Number(price) : undefined,
        oldPrice: oldPrice ? Number(oldPrice) : undefined,
        currency: "RUB",
        ctaText: ctaText.trim(),
        ctaUrl: ctaUrl.trim(),
        isActive,
        type: productType,
        digitalDelivery: isDigital ? delivery : null,
        digitalUrl: isDigital && delivery === "LINK" ? trimmedDigitalUrl || null : null,
        digitalInstruction: isDigital ? trimmedInstruction || null : null
      };

      const url = isNew ? "/api/products" : `/api/products/${params.id}`;
      const method = isNew ? "POST" : "PUT";
      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          "x-telegram-init-data": initData
        },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error("Не удалось сохранить продукт");
      return res.json();
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["products"] }),
        queryClient.invalidateQueries({ queryKey: ["product", params.id] })
      ]);
      router.push("/admin/products");
    }
  });

  const canSave =
    title.trim().length > 0 &&
    ctaUrl.trim().length > 0 &&
    (productType !== "DIGITAL" || (digitalDelivery === "LINK" ? digitalUrl.trim().length > 0 : true));

  return (
    <SafeArea>
      <SectionTitle>{isNew ? "Новый продукт" : "Редактирование продукта"}</SectionTitle>
      <h1 style={{ marginTop: 4, marginBottom: 16 }}>{isLoading && !isNew ? "Загрузка..." : title || "Без названия"}</h1>

      <div style={{ display: "grid", gap: 12 }}>
        <Card padded>
          <div style={{ display: "grid", gap: 12 }}>
            <Field value={title} onChange={setTitle} placeholder="Название" hint="Обязательно" />
            <Field
              as="textarea"
              value={description}
              onChange={setDescription}
              placeholder="Описание"
              hint="Кратко опишите продукт"
            />
            <ImageUploader landingId={landingId} type="product" value={imageUrl} onChange={setImageUrl} />
          </div>
        </Card>

        <Card padded>
          <div style={{ display: "grid", gap: 10 }}>
            <SectionTitle>Цена</SectionTitle>
            <Field value={price} onChange={setPrice} placeholder={priceHints} />
            <Field value={oldPrice} onChange={setOldPrice} placeholder="Старая цена (для зачёркивания)" />
          </div>
        </Card>

        <Card padded>
          <div style={{ display: "grid", gap: 10 }}>
            <SectionTitle>Тип товара</SectionTitle>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => setProductType("PHYSICAL")}
                style={pillButton(productType === "PHYSICAL")}
              >
                Физический
              </button>
              <button type="button" onClick={() => setProductType("DIGITAL")} style={pillButton(productType === "DIGITAL")}>
                Цифровой
              </button>
            </div>
            {productType === "DIGITAL" ? (
              <div style={{ display: "grid", gap: 10 }}>
                <div style={{ fontWeight: 600 }}>Выдача цифрового товара</div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    onClick={() => setDigitalDelivery("LINK")}
                    style={pillButton(digitalDelivery === "LINK")}
                  >
                    Ссылка
                  </button>
                  <button
                    type="button"
                    onClick={() => setDigitalDelivery("MANUAL")}
                    style={pillButton(digitalDelivery === "MANUAL")}
                  >
                    Вручную
                  </button>
                </div>
                {digitalDelivery === "LINK" ? (
                  <Field value={digitalUrl} onChange={setDigitalUrl} placeholder="Ссылка на файл/курс" />
                ) : null}
                <Field
                  as="textarea"
                  value={digitalInstruction}
                  onChange={setDigitalInstruction}
                  placeholder="Инструкция для клиента (будет показана после оплаты/по ссылке)"
                />
                <div style={{ color: "var(--muted)", fontSize: 13 }}>
                  Для цифровых товаров CTA может вести на оплату, а ссылка/инструкция помогут выдать доступ.
                </div>
              </div>
            ) : (
              <div style={{ color: "var(--muted)", fontSize: 13 }}>Физический товар — выдача/доставка вне сервиса.</div>
            )}
          </div>
        </Card>

        <Card padded>
          <div style={{ display: "grid", gap: 10 }}>
            <SectionTitle>Кнопка покупки</SectionTitle>
            <Field value={ctaText} onChange={setCtaText} placeholder="Текст кнопки" />
            <Field value={ctaUrl} onChange={setCtaUrl} placeholder="Ссылка на оплату / лендинг курса" hint="Обязательно" />
          </div>
        </Card>

        <Card padded>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ fontWeight: 600 }}>Активен</div>
              <div style={{ color: "var(--muted)", fontSize: 14 }}>Показывать продукт в лендинге</div>
            </div>
            <Switch checked={isActive} onChange={setIsActive} />
          </div>
        </Card>
      </div>

      <div style={{ height: 16 }} />
      <BigCTA disabled={!canSave || mutation.isPending} onClick={() => mutation.mutate()}>
        {mutation.isPending ? "Сохраняем..." : "Сохранить"}
      </BigCTA>
    </SafeArea>
  );
}

function pillButton(active: boolean): CSSProperties {
  return {
    padding: "8px 12px",
    borderRadius: 12,
    border: "1px solid var(--border)",
    background: active ? "var(--primary)" : "var(--card)",
    color: active ? "#fff" : "var(--text)",
    cursor: "pointer"
  };
}

