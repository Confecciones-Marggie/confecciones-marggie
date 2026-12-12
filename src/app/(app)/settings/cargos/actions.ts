"use server";

import { revalidatePath } from "next/cache";

import { requireModule } from "@/lib/auth/dal";
import * as personal from "@/services/personal";
import type { CargoInput } from "@/types/personal";

export type ActionResult = { ok: true } | { ok: false; error: string };

/** Agregar (sin id) o cambiar un cargo. Lo puede hacer quien tiene Personal. */
export async function saveCargoAction(id: string | null, input: CargoInput): Promise<ActionResult> {
  await requireModule("personal");
  try {
    if (id) await personal.updateCargo(id, input);
    else await personal.createCargo(input);
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Error" };
  }
  revalidatePath("/settings/cargos");
  revalidatePath("/personal");
  return { ok: true };
}
