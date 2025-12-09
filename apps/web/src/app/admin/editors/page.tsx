"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { BigCTA, Card, Field, SafeArea, SectionTitle, Switch } from "@linxy/ui";
import { useTelegram } from "@/hooks/useTelegram";

type Permissions = {
  canEditContent: boolean;
  canEditServices: boolean;
  canEditSchedule: boolean;
};

type Invite = {
  id: string;
  inviteCode: string;
  link: string;
  permissions: Permissions;
  status: "pending" | "accepted" | "revoked";
  createdAt: string;
  acceptedAt?: string | null;
  revokedAt?: string | null;
  invitedUserId?: string | null;
  invitedUser?: { username: string | null; firstName: string | null; lastName: string | null } | null;
};

type InvitesResponse =
  | { ok: true; invites: Invite[] }
  | { message: string; status?: number; upgrade?: true };

export default function EditorsPage(): JSX.Element {
  const { initData, isReady } = useTelegram();
  const queryClient = useQueryClient();

  const [permissions, setPermissions] = useState<Permissions>({
    canEditContent: true,
    canEditServices: true,
    canEditSchedule: false
  });
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);

  const { data, isLoading, isError, error } = useQuery<InvitesResponse>({
    queryKey: ["editor-invites"],
    enabled: isReady && Boolean(initData),
    queryFn: async () => {
      const res = await fetch("/api/editors", {
        headers: { "x-telegram-init-data": initData }
      });
      if (res.status === 402) {
        return { message: "Upgrade required", upgrade: true } as InvitesResponse;
      }
      if (!res.ok) throw new Error("failed");
      return res.json();
    }
  });

  const createInvite = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/editors", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-telegram-init-data": initData
        },
        body: JSON.stringify({ permissions })
      });
      if (!res.ok) {
        if (res.status === 402) throw new Error("upgrade");
        throw new Error("failed");
      }
      return res.json() as Promise<{ ok: true; invite: Invite }>;
    },
    onSuccess: (payload) => {
      setGeneratedLink(payload.invite.link);
      queryClient.invalidateQueries({ queryKey: ["editor-invites"] });
    }
  });

  const revokeInvite = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/editors/${id}/revoke`, {
        method: "POST",
        headers: { "x-telegram-init-data": initData }
      });
      if (!res.ok) throw new Error("failed");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["editor-invites"] });
    }
  });

  const invites = useMemo(() => (data && "invites" in data ? data.invites : []), [data]);

  if (!isReady) {
    return (
      <SafeArea>
        <Card padded>
          <div style={{ color: "var(--muted)" }}>Ожидаем данные Telegram...</div>
        </Card>
      </SafeArea>
    );
  }

  if (isLoading) {
    return (
      <SafeArea>
        <SectionTitle>Редакторы</SectionTitle>
        <Card padded>
          <div style={{ color: "var(--muted)" }}>Загружаем приглашения...</div>
        </Card>
      </SafeArea>
    );
  }

  if (isError) {
    return (
      <SafeArea>
        <SectionTitle>Редакторы</SectionTitle>
        <Card padded>
          <div style={{ color: "var(--danger)" }}>Не удалось загрузить данные.</div>
          {error instanceof Error ? <div style={{ color: "var(--muted)", marginTop: 4 }}>{error.message}</div> : null}
        </Card>
      </SafeArea>
    );
  }

  if (data && "upgrade" in data) {
    return (
      <SafeArea>
        <SectionTitle>Редакторы</SectionTitle>
        <Card padded>
          <div style={{ fontWeight: 700, marginBottom: 6 }}>Доступно в Premium</div>
          <div style={{ color: "var(--muted)" }}>
            Редакторы доступны только на тарифе Premium. Улучшите тариф, чтобы приглашать помощников.
          </div>
          <div style={{ height: 12 }} />
          <BigCTA onClick={() => openPremium()}>
            Перейти на Premium
          </BigCTA>
        </Card>
      </SafeArea>
    );
  }

  return (
    <SafeArea>
      <SectionTitle>Редакторы</SectionTitle>

      <Card padded>
        <div style={{ display: "grid", gap: 10 }}>
          <div>
            <div style={{ fontWeight: 700, marginBottom: 4 }}>Права доступа</div>
            <div style={{ color: "var(--muted)", fontSize: 13 }}>Выберите, что сможет делать редактор.</div>
          </div>

          <PermissionRow
            label="Редактировать контент"
            checked={permissions.canEditContent}
            onCheckedChange={(v) => setPermissions((p) => ({ ...p, canEditContent: Boolean(v) }))}
          />
          <PermissionRow
            label="Редактировать услуги"
            checked={permissions.canEditServices}
            onCheckedChange={(v) => setPermissions((p) => ({ ...p, canEditServices: Boolean(v) }))}
          />
          <PermissionRow
            label="Управлять расписанием"
            checked={permissions.canEditSchedule}
            onCheckedChange={(v) => setPermissions((p) => ({ ...p, canEditSchedule: Boolean(v) }))}
          />

          <BigCTA disabled={createInvite.isPending} onClick={() => createInvite.mutate()}>
            {createInvite.isPending ? "Создаём ссылку..." : "Сгенерировать приглашение"}
          </BigCTA>

          {generatedLink ? (
            <div
              style={{
                border: "1px solid var(--border)",
                borderRadius: 10,
                padding: "10px 12px",
                background: "var(--card)"
              }}
            >
              <div style={{ fontWeight: 600, marginBottom: 6 }}>Ссылка для редактора</div>
              <div style={{ wordBreak: "break-all" }}>{generatedLink}</div>
              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                <button type="button" style={button()} onClick={() => copy(generatedLink)}>
                  Скопировать
                </button>
                <button type="button" style={button()} onClick={() => share(generatedLink)}>
                  Поделиться
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </Card>

      <div style={{ height: 12 }} />
      <SectionTitle>Текущие приглашения</SectionTitle>
      <div style={{ display: "grid", gap: 10 }}>
        {invites.length === 0 ? (
          <Card padded>
            <div style={{ color: "var(--muted)" }}>Приглашений пока нет.</div>
          </Card>
        ) : (
          invites.map((invite) => (
            <Card key={invite.id} padded>
              <div style={{ display: "grid", gap: 6 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ fontWeight: 700 }}>{statusLabel(invite.status)}</div>
                  {invite.status === "pending" ? (
                    <button
                      type="button"
                      style={button("var(--danger)", "#fff")}
                      onClick={() => revokeInvite.mutate(invite.id)}
                      disabled={revokeInvite.isPending}
                    >
                      Отозвать
                    </button>
                  ) : null}
                </div>
                <div style={{ color: "var(--muted)", fontSize: 13 }}>
                  Права: {permLabel(invite.permissions)}
                </div>
                <Field
                  value={invite.link}
                  onChange={() => {}}
                  readOnly
                  hint="Скопируйте и отправьте редактору"
                />
                <div style={{ display: "flex", gap: 8 }}>
                  <button type="button" style={button()} onClick={() => copy(invite.link)}>
                    Копировать
                  </button>
                  <button type="button" style={button()} onClick={() => share(invite.link)}>
                    Поделиться
                  </button>
                </div>
                {invite.invitedUser ? (
                  <div style={{ color: "var(--muted)", fontSize: 13 }}>
                    Пользователь: {displayUser(invite.invitedUser)}
                  </div>
                ) : null}
              </div>
            </Card>
          ))
        )}
      </div>
    </SafeArea>
  );
}

function PermissionRow({
  label,
  checked,
  onCheckedChange
}: {
  label: string;
  checked: boolean;
  onCheckedChange: (v: boolean | string) => void;
}): JSX.Element {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <span>{label}</span>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}

function statusLabel(status: Invite["status"]): string {
  switch (status) {
    case "pending":
      return "Ожидает";
    case "accepted":
      return "Принято";
    case "revoked":
      return "Отозвано";
    default:
      return status;
  }
}

function permLabel(permissions: Permissions): string {
  const parts = [];
  if (permissions.canEditContent) parts.push("Контент");
  if (permissions.canEditServices) parts.push("Услуги");
  if (permissions.canEditSchedule) parts.push("Расписание");
  return parts.length > 0 ? parts.join(", ") : "Нет прав";
}

function displayUser(user: Invite["invitedUser"]): string {
  if (!user) return "";
  if (user.username) return `@${user.username}`;
  const parts = [user.firstName, user.lastName].filter(Boolean).join(" ");
  return parts || "Без имени";
}

function button(bg = "var(--card)", color = "var(--text)"): CSSProperties {
  return {
    padding: "8px 12px",
    borderRadius: 10,
    border: "1px solid var(--border)",
    background: bg,
    color,
    cursor: "pointer"
  };
}

async function copy(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // silent fail
  }
}

function share(text: string): void {
  if (navigator.share) {
    navigator
      .share({ title: "Приглашение редактора", text, url: text })
      .catch(() => {});
  } else {
    void copy(text);
  }
}

function openPremium(): void {
  if (typeof window === "undefined") return;
  window.location.href = "/admin/plans";
}



