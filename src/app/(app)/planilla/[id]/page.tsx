import { requireModule } from "@/lib/auth/dal";
import { correoConectado } from "@/services/comprobantes";
import { getPlanilla } from "@/services/planilla";
import { PlanillaDetailClient } from "./planilla-detail-client";
import { PlanillaNotFound } from "./not-found-view";

export const dynamic = "force-dynamic";

export default async function PlanillaDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireModule("planilla");
  const { id } = await params;
  const p = /^[0-9a-f-]{36}$/i.test(id) ? await getPlanilla(id) : null;
  return p ? <PlanillaDetailClient planilla={p} correoListo={correoConectado()} /> : <PlanillaNotFound />;
}
