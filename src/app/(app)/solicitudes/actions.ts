"use server";

import { revalidatePath } from "next/cache";

import { requireModule } from "@/lib/auth/dal";
import { parseNumeroEmpleado } from "@/lib/personal";
import { getEmpleado } from "@/services/personal";
import * as solicitudes from "@/services/solicitudes";
import type { EmpleadoInput, PagoInput } from "@/types/personal";
import type { ActionResult } from "../personal/actions";

const message = (err: unknown) => (err instanceof Error ? err.message : "Error");

export async function getFotoCedulaAction(id: string): Promise<string | null> {
  await requireModule("planilla");
  return solicitudes.getFotoCedula(id);
}

/** `avisado` = false: quedó aprobada, pero el correo a los demás no salió. */
export async function aprobarSolicitudAction(id: string, empleado: EmpleadoInput, pago: PagoInput): Promise<{ ok: true; avisado: boolean } | { ok: false; error: string }> {
  const profile = await requireModule("planilla");
  let fichaId: string;
  try {
    fichaId = await solicitudes.aprobarSolicitud(id, empleado, pago);
  } catch (err) {
    return { ok: false, error: message(err) };
  }
  revalidatePath("/", "layout");
  const ficha = await getEmpleado(fichaId).catch(() => null);
  const avisado = await solicitudes.avisarAprobado({
    id: fichaId,
    nombre: ficha ? `${ficha.nombre} ${ficha.apellido}` : `${empleado.nombre} ${empleado.apellido}`,
    cargo: ficha?.cargoNombre ?? "",
    fechaIngreso: empleado.fechaIngreso,
    numero: ficha?.numero ?? parseNumeroEmpleado(empleado.numero),
    aprobo: profile.full_name || profile.email,
    reingreso: !!ficha?.notas?.startsWith("Reingreso:"),
  });
  return { ok: true, avisado };
}

export async function rechazarSolicitudAction(id: string): Promise<ActionResult> {
  await requireModule("planilla");
  try {
    await solicitudes.rechazarSolicitud(id);
  } catch (err) {
    return { ok: false, error: message(err) };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}
