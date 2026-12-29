import "server-only";

import { unstable_cache } from "next/cache";

import { aniosAConsultar, leerFeriadosIo, porRevisar, type Propuesta } from "@/lib/feriados-io";
import { createClient } from "@/lib/supabase/server";

/** Calendario de feriados (reglas 25–26). La RLS exige el módulo Planilla. */

export interface Feriado {
  id: string;
  fecha: string;
  nombre: string;
  /** El día que se descansa y se paga: el mismo, o por el que se cambió. */
  seDescansa: string;
  /** Quiénes lo cambiaron por `seDescansa`; null = todos los de planilla, nadie de honorarios. */
  cambiaron: string[] | null;
}

/** Sin `cambiaron`, lo anotado queda igual. */
export type FeriadoInput = Omit<Feriado, "id" | "cambiaron"> & Partial<Pick<Feriado, "cambiaron">>;

export async function getFeriados(): Promise<Feriado[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("feriados").select("*").order("fecha");
  if (error) throw new Error(error.message);
  return data.map((f) => ({ id: f.id, fecha: f.fecha, nombre: f.nombre, seDescansa: f.se_descansa, cambiaron: f.cambiaron }));
}

/** Un año de feriados.io, guardado un día: el plan gratis tiene un límite de consultas al mes. Un error no se guarda. */
const consultarFeriadosIo = unstable_cache(
  async (anio: number) => {
    const res = await fetch(`https://api.feriados.io/v1/PA/holidays/${anio}`, {
      headers: { Authorization: `Bearer ${process.env.FERIADOS_API_KEY?.trim()}` },
      cache: "no-store",
      signal: AbortSignal.timeout(5_000),
    });
    if (!res.ok) throw new Error(`feriados.io ${res.status}`);
    return leerFeriadosIo(await res.json(), anio);
  },
  ["feriados-io"],
  { revalidate: 86_400 }
);

export type RevisionFeriados = { estado: "ok"; propuestas: Propuesta[] } | { estado: "sin_clave" | "error"; propuestas: [] };

/** Compara el calendario con feriados.io. Nunca tumba la pantalla: si falla, lo dice. */
export async function revisarFeriados(propios: Feriado[]): Promise<RevisionFeriados> {
  if (!process.env.FERIADOS_API_KEY?.trim()) return { estado: "sin_clave", propuestas: [] };
  try {
    const hoy = new Date().toLocaleDateString("en-CA", { timeZone: "America/Panama" });
    const fuente = (await Promise.all(aniosAConsultar(hoy).map(consultarFeriadosIo))).flat();
    return { estado: "ok", propuestas: porRevisar(propios, fuente).filter((p) => p.seDescansa >= hoy) };
  } catch (err) {
    console.error("feriados.io", err);
    return { estado: "error", propuestas: [] };
  }
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const esFecha = (s: unknown) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);

export async function saveFeriado(id: string | null, input: FeriadoInput): Promise<void> {
  const nombre = input.nombre.trim();
  if (!esFecha(input.fecha) || !esFecha(input.seDescansa)) throw new Error("Escoge la fecha");
  if (!nombre || nombre.length > 80) throw new Error("Pon el nombre del feriado (hasta 80 letras)");
  if (input.cambiaron && (input.cambiaron.length > 1000 || !input.cambiaron.every((x) => UUID.test(x)))) throw new Error("La lista de personas no es válida");
  const row = { fecha: input.fecha, nombre, se_descansa: input.seDescansa, cambiaron: input.fecha === input.seDescansa ? null : input.cambiaron };
  const supabase = await createClient();
  const { error } = id ? await supabase.from("feriados").update(row).eq("id", id) : await supabase.from("feriados").insert(row);
  if (error?.code === "23505") throw new Error("Ya hay un feriado que se descansa ese día");
  if (error) throw new Error(error.message);
}

/** Anota quiénes lo cambiaron, solo si nadie lo marcó antes. */
export async function marcarCambio(id: string, cambiaron: string[]): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("feriados").update({ cambiaron }).eq("id", id).is("cambiaron", null);
  if (error) throw new Error(error.message);
}

export async function deleteFeriado(id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("feriados").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
