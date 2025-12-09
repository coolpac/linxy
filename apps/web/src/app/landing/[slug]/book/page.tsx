import { notFound } from "next/navigation";
import { prisma } from "../../../../../../../packages/db/src/client";
import { BookingForm } from "@/components/booking/BookingForm";

export const dynamic = "force-dynamic";

type Block = { id: string; type: string; enabled?: boolean; data?: Record<string, unknown> };
type ServiceOption = { id: string; title: string };

function readString(value: unknown): string | undefined {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }
  return undefined;
}

function extractServices(blocks: Block[]): ServiceOption[] {
  const services: ServiceOption[] = [];
  blocks.forEach((block) => {
    if (block.type !== "services" || !block.data) return;
    const data = block.data as Record<string, unknown>;
    if (!Array.isArray(data.services)) return;
    data.services.forEach((item) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) return;
      const record = item as Record<string, unknown>;
      const id = readString(record.id) ?? readString(record.title);
      const title = readString(record.title);
      if (!id || !title) return;
      services.push({ id, title });
    });
  });
  return services;
}

type Props = {
  params: { slug: string };
};

export default async function BookingPage({ params }: Props): Promise<JSX.Element> {
  const landing = await prisma.landing.findUnique({
    where: { slug: params.slug },
    select: {
      id: true,
      title: true,
      status: true,
      blocks: true
    }
  });

  if (!landing || landing.status !== "PUBLISHED") {
    notFound();
  }

  const blocks: Block[] = Array.isArray(landing.blocks) ? (landing.blocks as Block[]) : [];
  const services = extractServices(blocks);

  return (
    <main style={{ minHeight: "100vh", background: "var(--page-bg, #0b1220)", color: "var(--text, #e5e7eb)" }}>
      <div style={{ maxWidth: 900, margin: "0 auto", padding: "20px 16px 48px", display: "grid", gap: 16 }}>
        <header style={{ display: "grid", gap: 6 }}>
          <div style={{ fontSize: 13, color: "var(--muted, #94a3b8)" }}>Запись на услуги</div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>{landing.title}</h1>
        </header>
        <BookingForm
          isOpen
          variant="page"
          landingId={landing.id}
          services={services}
          themeVars={{
            "page-bg": "#0b1220",
            "card-bg": "rgba(255,255,255,0.06)",
            "card-border": "rgba(255,255,255,0.12)",
            "accent-from": "#22d3ee",
            "accent-to": "#a855f7",
            "accent-text": "#0b0e14",
            "overlay-bg": "rgba(11,18,32,0.72)",
            text: "#e5e7eb",
            muted: "#94a3b8"
          }}
        />
      </div>
    </main>
  );
}


