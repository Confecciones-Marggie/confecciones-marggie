import { requireModule } from "@/lib/auth/dal";
import { getFeriados } from "@/services/feriados";
import { FeriadosClient } from "./feriados-client";

// Settings → Feriados: el calendario de días libres pagados. Lo lleva quien tiene Planilla.
export const dynamic = "force-dynamic";

export default async function FeriadosPage() {
  await requireModule("planilla");
  return <FeriadosClient feriados={await getFeriados()} />;
}
