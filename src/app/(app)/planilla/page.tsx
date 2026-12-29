import { requireModule } from "@/lib/auth/dal";
import { getFeriados, revisarFeriados } from "@/services/feriados";
import { getPlanillas } from "@/services/planilla";
import { PlanillaListClient } from "./planilla-list-client";

// Planilla: la lista de pagos. Todo es dinero: solo el módulo Planilla.
export const dynamic = "force-dynamic";

export default async function PlanillaPage() {
  await requireModule("planilla");
  const [planillas, revision] = await Promise.all([getPlanillas(), getFeriados().then(revisarFeriados)]);
  return <PlanillaListClient planillas={planillas} feriadosPorRevisar={revision.propuestas.length} />;
}
