import { requireModule } from "@/lib/auth/dal";
import { getEmpleados } from "@/services/personal";
import { getFeriados, revisarFeriados } from "@/services/feriados";
import { FeriadosClient } from "./feriados-client";

// Settings → Feriados: el calendario de días libres pagados. Lo lleva quien tiene Planilla.
export const dynamic = "force-dynamic";

export default async function FeriadosPage() {
  await requireModule("planilla");
  const [feriados, empleados] = await Promise.all([getFeriados(), getEmpleados()]);
  const personas = empleados
    .filter((e) => e.activo && e.frecuencia === "semanal")
    .map((e) => ({ id: e.id, nombre: `${e.apellido}, ${e.nombre}`, vinculo: e.vinculo, fechaIngreso: e.fechaIngreso }));
  return <FeriadosClient feriados={feriados} personas={personas} revision={await revisarFeriados(feriados)} />;
}
