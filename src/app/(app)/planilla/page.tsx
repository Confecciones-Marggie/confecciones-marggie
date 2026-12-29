import { requireModule } from "@/lib/auth/dal";
import { hoyPanama } from "@/lib/format";
import { faltaMarcar } from "@/lib/ponchadas";
import { getFeriados, revisarFeriados } from "@/services/feriados";
import { getPlanillas } from "@/services/planilla";
import { PlanillaListClient } from "./planilla-list-client";

// Planilla: la lista de pagos. Todo es dinero: solo el módulo Planilla.
export const dynamic = "force-dynamic";

export default async function PlanillaPage() {
  await requireModule("planilla");
  const [planillas, feriados] = await Promise.all([getPlanillas(), getFeriados()]);
  const revision = await revisarFeriados(feriados);
  const hoy = hoyPanama();
  return <PlanillaListClient planillas={planillas} feriadosPorRevisar={revision.propuestas.length} feriadosSinMarcar={feriados.filter((f) => faltaMarcar(f, hoy)).length} />;
}
