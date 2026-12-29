import "server-only";

import { limpiarDescuento, type Descuento, type DescuentoInput } from "@/lib/descuentos";
import type { TipoDescuento } from "@/lib/planilla";
import { selectAllRows } from "@/lib/supabase/select-all";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

/** Préstamos y descuentos que no son de ley. La RLS exige el módulo Planilla. */

type Row = Database["public"]["Tables"]["descuentos"]["Row"] & {
  empleados: { nombre: string; apellido: string } | null;
  descuento_pagos: { monto_cents: number }[];
};

/** Todos, o los de una persona. */
export async function getDescuentos(empleadoId?: string): Promise<Descuento[]> {
  const supabase = await createClient();
  const rows = await selectAllRows<Row>((from, to) => {
    const q = supabase.from("descuentos").select("*, empleados(nombre, apellido), descuento_pagos(monto_cents)");
    return (empleadoId ? q.eq("empleado_id", empleadoId) : q).order("id").range(from, to);
  });
  return rows
    .map((d) => ({
      id: d.id,
      empleadoId: d.empleado_id,
      empleadoNombre: d.empleados ? `${d.empleados.apellido}, ${d.empleados.nombre}` : "",
      tipo: d.tipo as TipoDescuento,
      acreedor: d.acreedor,
      montoCents: d.monto_cents,
      saldoCents: d.saldo_cents,
      pendienteCents: d.pendiente_cents,
      desde: d.desde,
      terminadoEl: d.terminado_el,
      notas: d.notas,
      descontadoCents: d.descuento_pagos.reduce((s, p) => s + p.monto_cents, 0),
      updatedAt: d.updated_at,
    }))
    .sort((a, b) => a.empleadoNombre.localeCompare(b.empleadoNombre, "es") || a.id.localeCompare(b.id));
}

const CAMBIO = "Este descuento cambió mientras lo editabas: cierra y vuelve a abrirlo";

export async function createDescuento(empleadoId: string, input: DescuentoInput): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("descuentos").insert({ ...limpiarDescuento(input), empleado_id: empleadoId });
  if (error) throw new Error(error.message);
}

export async function updateDescuento(id: string, updatedAt: string, input: DescuentoInput): Promise<void> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("descuentos").update(limpiarDescuento(input)).eq("id", id).eq("updated_at", updatedAt).select("id");
  if (error) throw new Error(error.message);
  if (data.length === 0) throw new Error(CAMBIO);
}

/** Solo uno que nunca se ha descontado: borrar otro se llevaría su historial de pagos. */
export async function deleteDescuento(id: string): Promise<void> {
  const supabase = await createClient();
  const { count, error: e1 } = await supabase.from("descuento_pagos").select("*", { count: "exact", head: true }).eq("descuento_id", id);
  if (e1) throw new Error(e1.message);
  if (count) throw new Error("Ya se le ha descontado: ponle la fecha en que terminó en vez de borrarlo");
  const { error } = await supabase.from("descuentos").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
