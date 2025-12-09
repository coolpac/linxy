"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BigCTA, Card, Field, SafeArea, SectionTitle, Switch } from "@linxy/ui";
import { useTelegram } from "@/hooks/useTelegram";

type PartnerPayload = {
  name: string;
  logoUrl?: string | null;
  websiteUrl?: string | null;
  isActive: boolean;
};

export default function PartnerEditPage(): JSX.Element {
  const params = useParams<{ id: string }>();
  const isNew = params.id === "new";
  const router = useRouter();
  const { initData } = useTelegram();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery<{ partner: PartnerPayload }>({
    queryKey: ["partner", params.id],
    queryFn: async () => {
      const res = await fetch(`/api/partners/${params.id}`, {
        headers: { "x-telegram-init-data": initData }
      });
      if (!res.ok) throw new Error("Не удалось загрузить партнёра");
      return res.json();
    },
    enabled: !isNew && Boolean(initData)
  });

  const [name, setName] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    if (!isNew && data?.partner) {
      const p = data.partner;
      setName(p.name);
      setLogoUrl(p.logoUrl ?? "");
      setWebsiteUrl(p.websiteUrl ?? "");
      setIsActive(p.isActive);
    }
  }, [data, isNew]);

  const mutation = useMutation({
    mutationFn: async () => {
      const payload: PartnerPayload = {
        name: name.trim(),
        logoUrl: logoUrl.trim() || undefined,
        websiteUrl: websiteUrl.trim() || undefined,
        isActive
      };
      const url = isNew ? "/api/partners" : `/api/partners/${params.id}`;
      const method = isNew ? "POST" : "PUT";
      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          "x-telegram-init-data": initData
        },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error("Не удалось сохранить партнёра");
      return res.json();
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["partners"] }),
        queryClient.invalidateQueries({ queryKey: ["partner", params.id] })
      ]);
      router.push("/admin/partners");
    }
  });

  const canSave = name.trim().length > 0;

  return (
    <SafeArea>
      <SectionTitle>{isNew ? "Новый партнёр" : "Редактирование партнёра"}</SectionTitle>
      <h1 style={{ marginTop: 4, marginBottom: 16 }}>{isLoading && !isNew ? "Загрузка..." : name || "Без названия"}</h1>

      <div style={{ display: "grid", gap: 12 }}>
        <Card padded>
          <div style={{ display: "grid", gap: 12 }}>
            <Field value={name} onChange={setName} placeholder="Название партнёра" hint="Обязательно" />
            <Field value={logoUrl} onChange={setLogoUrl} placeholder="URL логотипа" />
            <Field value={websiteUrl} onChange={setWebsiteUrl} placeholder="Сайт партнёра" />
          </div>
        </Card>

        <Card padded>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ fontWeight: 600 }}>Активен</div>
              <div style={{ color: "var(--muted)", fontSize: 14 }}>Показывать партнёра в лендинге</div>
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



