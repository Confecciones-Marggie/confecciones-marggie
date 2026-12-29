import { requireModule } from "@/lib/auth/dal";
import { getCargos, getEmpleados } from "@/services/personal";
import { avisosConectados, getSolicitudes } from "@/services/solicitudes";
import { SolicitudesClient } from "./solicitudes-client";

// Bandeja de entrada del personal nuevo. Trae cuenta de banco y pone la
// tarifa: solo Planilla.
export const dynamic = "force-dynamic";

export default async function SolicitudesPage() {
  await requireModule("planilla");
  const [solicitudes, cargos, empleados] = await Promise.all([getSolicitudes(), getCargos(), getEmpleados()]);
  const fichas = empleados.map(({ id, cedula, activo, numero, fechaSalida }) => ({ id, cedula, activo, numero, fechaSalida }));
  return <SolicitudesClient solicitudes={solicitudes} cargos={cargos} fichas={fichas} avisos={avisosConectados()} />;
}
