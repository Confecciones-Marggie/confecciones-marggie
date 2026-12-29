"use server";

import { revalidatePath } from "next/cache";

import { requireModule } from "@/lib/auth/dal";
import type { DescuentoInput } from "@/lib/descuentos";
import * as descuentos from "@/services/descuentos";

export type ActionResult = { ok: true } | { ok: false; error: string };

async function run(empleadoId: string, fn: () => Promise<void>): Promise<ActionResult> {
  await requireModule("planilla");
  try {
    await fn();
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Error" };
  }
  revalidatePath("/descuentos");
  revalidatePath(`/personal/${empleadoId}`);
  return { ok: true };
}

export async function createDescuentoAction(empleadoId: string, input: DescuentoInput): Promise<ActionResult> {
  return run(empleadoId, () => descuentos.createDescuento(empleadoId, input));
}

export async function updateDescuentoAction(empleadoId: string, id: string, updatedAt: string, input: DescuentoInput): Promise<ActionResult> {
  return run(empleadoId, () => descuentos.updateDescuento(id, updatedAt, input));
}

export async function deleteDescuentoAction(empleadoId: string, id: string): Promise<ActionResult> {
  return run(empleadoId, () => descuentos.deleteDescuento(id));
}
