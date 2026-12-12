"use server";

import { revalidatePath } from "next/cache";

import { requireModule } from "@/lib/auth/dal";
import * as personal from "@/services/personal";
import type { EmpleadoInput, PagoInput } from "@/types/personal";

// Cada action exige su módulo al entrar (además de la RLS). Devuelven el
// error como dato: en producción Next oculta el mensaje de un error lanzado.

export type ActionResult = { ok: true } | { ok: false; error: string };
export type CreateResult = { ok: true; id: string } | { ok: false; error: string };

function message(err: unknown): string {
  return err instanceof Error ? err.message : "Error";
}

export async function createEmpleadoAction(input: EmpleadoInput): Promise<CreateResult> {
  await requireModule("personal");
  try {
    const id = await personal.createEmpleado(input);
    revalidatePath("/personal");
    return { ok: true, id };
  } catch (err) {
    return { ok: false, error: message(err) };
  }
}

export async function updateEmpleadoAction(id: string, input: EmpleadoInput): Promise<ActionResult> {
  await requireModule("personal");
  try {
    await personal.updateEmpleado(id, input);
  } catch (err) {
    return { ok: false, error: message(err) };
  }
  revalidatePath("/personal");
  revalidatePath(`/personal/${id}`);
  return { ok: true };
}

export async function savePagoAction(id: string, input: PagoInput): Promise<ActionResult> {
  await requireModule("planilla");
  try {
    await personal.savePago(id, input);
  } catch (err) {
    return { ok: false, error: message(err) };
  }
  revalidatePath(`/personal/${id}`);
  return { ok: true };
}
