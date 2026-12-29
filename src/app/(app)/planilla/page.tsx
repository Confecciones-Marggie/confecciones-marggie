import { requireModule } from "@/lib/auth/dal";
import { getPlanillas } from "@/services/planilla";
import { PlanillaListClient } from "./planilla-list-client";

// Planilla: la lista de pagos. Todo es dinero: solo el módulo Planilla.
export const dynamic = "force-dynamic";

export default async function PlanillaPage() {
  await requireModule("planilla");
  return <PlanillaListClient planillas={await getPlanillas()} />;
}
