"use server";

import { revalidatePath } from "next/cache";

import { requireModule } from "@/lib/auth/dal";
import * as feriados from "@/services/feriados";

export type ActionResult = { ok: true } | { ok: false; error: string };

async function run(fn: () => Promise<void>): Promise<ActionResult> {
  await requireModule("planilla");
  try {
    await fn();
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Error" };
  }
  revalidatePath("/settings/feriados");
  return { ok: true };
}

export async function saveFeriadoAction(id: string | null, input: feriados.FeriadoInput): Promise<ActionResult> {
  return run(() => feriados.saveFeriado(id, input));
}

export async function deleteFeriadoAction(id: string): Promise<ActionResult> {
  return run(() => feriados.deleteFeriado(id));
}
