import "server-only";

import { cuotasPorVenir, estaTerminado, limpiarDescuento, type Descuento, type DescuentoInput } from "@/lib/descuentos";
import { hoyPanama } from "@/lib/format";
import { entraEnPlanilla, TIPOS_PLANILLA, type TipoDescuento, type TipoPlanilla } from "@/lib/planilla";
import type { Vinculo } from "@/lib/personal";
import { selectAllRows } from "@/lib/supabase/select-all";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";
import { getFeriados } from "./feriados";

/** Préstamos y descuentos que no son de ley. La RLS exige el módulo Planilla. */

type Row = Database["public"]["Tables"]["descuentos"]["Row"] & {
  empleados: { nombre: string; apellido: string; vinculo: string; frecuencia: string; activo: boolean } | null;
  descuento_pagos: { monto_cents: number; planillas: { desde: string; hasta: string; fecha_pago: string } | null }[];
};

/** La planilla se lleva en la app desde el 1 de enero de 2027: lo anterior salió del sistema viejo. */
const ANTES_DE_LA_APP = "2026-12-31";

/** Todos, o los de una persona. */
export async function getDescuentos(empleadoId?: string): Promise<Descuento[]> {
  const supabase = await createClient();
  const [rows, feriados, cerradas] = await Promise.all([
    selectAllRows<Row>((from, to) => {
      const q = supabase.from("descuentos").select("*, empleados(nombre, apellido, vinculo, frecuencia, activo), descuento_pagos(monto_cents, planillas(desde, hasta, fecha_pago))");
      return (empleadoId ? q.eq("empleado_id", empleadoId) : q).order("id").range(from, to);
    }),
    getFeriados(),
    supabase.from("planillas").select("tipo, hasta").eq("estado", "cerrada").order("hasta", { ascending: false }).limit(200),
  ]);
  if (cerradas.error) throw new Error(cerradas.error.message);
  const libres = feriados.flatMap((f) => [f.fecha, f.seDescansa]);
  const hoy = hoyPanama();
  const ultimo = (tipo: TipoPlanilla) => ({ hasta: cerradas.data.find((p) => p.tipo === tipo)?.hasta ?? ANTES_DE_LA_APP });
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
      pagos: d.descuento_pagos
        .flatMap((p) => (p.planillas ? [{ desde: p.planillas.desde, hasta: p.planillas.hasta, fechaPago: p.planillas.fecha_pago, montoCents: p.monto_cents }] : []))
        .sort((a, b) => a.fechaPago.localeCompare(b.fechaPago)),
      porVenir: [],
      updatedAt: d.updated_at,
      empleado: d.empleados,
    }))
    .map(({ empleado: e, ...d }): Descuento => {
      const tipo = e?.activo && !estaTerminado(d, hoy) && TIPOS_PLANILLA.find((x) => entraEnPlanilla(x, { vinculo: e.vinculo as Vinculo, frecuencia: e.frecuencia as "semanal" }));
      return tipo ? { ...d, porVenir: cuotasPorVenir(d, tipo, ultimo(tipo), libres) } : d;
    })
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
