import "server-only";

import { createClient } from "@/lib/supabase/server";

/** Calendario de feriados (reglas 25–26). La RLS exige el módulo Planilla. */

export interface Feriado {
  id: string;
  fecha: string;
  nombre: string;
  /** El día que se descansa y se paga: el mismo, o por el que se cambió. */
  seDescansa: string;
}

export type FeriadoInput = Omit<Feriado, "id">;

export async function getFeriados(): Promise<Feriado[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("feriados").select("*").order("fecha");
  if (error) throw new Error(error.message);
  return data.map((f) => ({ id: f.id, fecha: f.fecha, nombre: f.nombre, seDescansa: f.se_descansa }));
}

const esFecha = (s: unknown) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);

export async function saveFeriado(id: string | null, input: FeriadoInput): Promise<void> {
  const nombre = input.nombre.trim();
  if (!esFecha(input.fecha) || !esFecha(input.seDescansa)) throw new Error("Escoge la fecha");
  if (!nombre || nombre.length > 80) throw new Error("Pon el nombre del feriado (hasta 80 letras)");
  const row = { fecha: input.fecha, nombre, se_descansa: input.seDescansa };
  const supabase = await createClient();
  const { error } = id ? await supabase.from("feriados").update(row).eq("id", id) : await supabase.from("feriados").insert(row);
  if (error?.code === "23505") throw new Error("Ya hay un feriado con esa fecha o ese día de descanso");
  if (error) throw new Error(error.message);
}

export async function deleteFeriado(id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("feriados").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
