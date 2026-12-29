"use server";

import { revalidatePath } from "next/cache";

import { requireModule } from "@/lib/auth/dal";
import type { Ponchada } from "@/lib/ponchadas";
import { enviarComprobantes } from "@/services/comprobantes";
import * as planilla from "@/services/planilla";

// Cada action exige Planilla al entrar (además de la RLS) y devuelve el error
// como dato: en producción Next oculta el mensaje de un error lanzado.

export type ActionResult = { ok: true } | { ok: false; error: string };
export type CreateResult = { ok: true; id: string } | { ok: false; error: string };

const message = (err: unknown) => (err instanceof Error ? err.message : "Error");

async function run(paths: string[], fn: () => Promise<void>): Promise<ActionResult> {
  await requireModule("planilla");
  try {
    await fn();
  } catch (err) {
    return { ok: false, error: message(err) };
  }
  for (const p of paths) revalidatePath(p);
  return { ok: true };
}

export async function crearPlanillaAction(tipo: string, fecha: string): Promise<CreateResult> {
  await requireModule("planilla");
  try {
    const id = await planilla.crearPlanilla(tipo, fecha);
    revalidatePath("/planilla");
    return { ok: true, id };
  } catch (err) {
    return { ok: false, error: message(err) };
  }
}

export async function updateLineaAction(planillaId: string, lineaId: string, input: planilla.LineaInput): Promise<ActionResult> {
  return run([`/planilla/${planillaId}`, "/planilla"], () => planilla.updateLinea(lineaId, input));
}

export async function usarHorasRelojAction(planillaId: string, lineaId: string, horas: number): Promise<ActionResult> {
  return run([`/planilla/${planillaId}`, "/planilla"], () => planilla.usarHorasReloj(lineaId, horas));
}

export async function recalcularAction(id: string): Promise<ActionResult> {
  return run([`/planilla/${id}`, "/planilla"], () => planilla.recalcularPlanilla(id));
}

export async function cerrarAction(id: string): Promise<ActionResult> {
  return run([`/planilla/${id}`, "/planilla"], () => planilla.cerrarPlanilla(id));
}

export type ImportResult = { ok: true; resumen: planilla.ResumenPonchadas } | { ok: false; error: string };

const esPonchada = (x: unknown): x is Ponchada => {
  const o = x as Ponchada;
  return (
    !!o && Number.isInteger(o.numero) && o.numero > 0 && typeof o.nombre === "string" && o.nombre.length <= 200 &&
    typeof o.fecha === "string" && /^\d{4}-\d{2}-\d{2}$/.test(o.fecha) && Number.isInteger(o.minuto) && o.minuto >= 0 && o.minuto < 1440
  );
};

export async function importarPonchadasAction(id: string, ponchadas: unknown): Promise<ImportResult> {
  await requireModule("planilla");
  if (!Array.isArray(ponchadas) || ponchadas.length > 50_000 || !ponchadas.every(esPonchada)) return { ok: false, error: "El archivo no se pudo leer" };
  try {
    const resumen = await planilla.importarPonchadas(id, ponchadas);
    revalidatePath(`/planilla/${id}`);
    revalidatePath("/planilla");
    return { ok: true, resumen };
  } catch (err) {
    return { ok: false, error: message(err) };
  }
}

export async function archivoBancoAction(id: string): Promise<({ ok: true } & Awaited<ReturnType<typeof planilla.getArchivoBanco>>) | { ok: false; error: string }> {
  await requireModule("planilla");
  try {
    return { ok: true, ...(await planilla.getArchivoBanco(id)) };
  } catch (err) {
    return { ok: false, error: message(err) };
  }
}

export async function enviarComprobantesAction(id: string): Promise<{ ok: true; enviados: number } | { ok: false; error: string }> {
  await requireModule("planilla");
  try {
    return { ok: true, enviados: await enviarComprobantes(id) };
  } catch (err) {
    return { ok: false, error: message(err) };
  } finally {
    // También si falla: un lote anterior pudo haber salido.
    revalidatePath(`/planilla/${id}`);
  }
}

export async function eliminarAction(id: string): Promise<ActionResult> {
  return run(["/planilla"], () => planilla.eliminarPlanilla(id));
}
