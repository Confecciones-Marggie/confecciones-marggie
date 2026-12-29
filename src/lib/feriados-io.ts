import type { FeriadoInput } from "@/services/feriados";

/**
 * feriados.io (https://feriados.io/docs): los feriados de Panamá de un año, el
 * mismo servicio que usa Ebony, con clave propia (`FERIADOS_API_KEY`). Puro:
 * la llamada vive en `services/feriados`.
 */

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/**
 * La respuesta de un año → feriados. `date` es el día que se descansa y
 * `original_date`, si se trasladó, el que se conmemora. Los que no son
 * descanso obligatorio para empresas privadas (ej. 4 de noviembre) no cuentan.
 */
export function leerFeriadosIo(body: unknown, anio: number): FeriadoInput[] {
  const b = body as { success?: boolean; data?: unknown; error?: { message?: string } } | null;
  if (b?.success !== true || !Array.isArray(b.data)) throw new Error(b?.error?.message ?? "Respuesta inesperada de feriados.io");
  return (b.data as Record<string, unknown>[]).flatMap((h) => {
    const { date, name, original_date: original, mandatory_rest: obligatorio } = h ?? {};
    if (typeof date !== "string" || !ISO.test(date) || !date.startsWith(`${anio}-`)) return [];
    if (typeof name !== "string" || !name.trim() || obligatorio === false) return [];
    return [{ fecha: typeof original === "string" && ISO.test(original) ? original : date, nombre: name.trim().slice(0, 80), seDescansa: date }];
  });
}

/** Qué años consultar: el actual y, desde octubre, también el siguiente. */
export function aniosAConsultar(hoy: string): number[] {
  const [y, m] = hoy.split("-").map(Number);
  return m >= 10 ? [y, y + 1] : [y];
}

/** Lo que trae feriados.io y no está en el calendario; con `id`, el que ya está pero se trasladó. */
export type Propuesta = FeriadoInput & { id: string | null };

/** Un día que la empresa ya cambió a mano (`seDescansa` ≠ `fecha`) no se vuelve a proponer. */
export function porRevisar(propios: (FeriadoInput & { id: string })[], fuente: FeriadoInput[]): Propuesta[] {
  return fuente.flatMap((f): Propuesta[] => {
    if (propios.some((p) => p.seDescansa === f.seDescansa)) return [];
    const mismo = propios.find((p) => p.fecha === f.fecha);
    if (!mismo) return [{ ...f, id: null }];
    return mismo.seDescansa === mismo.fecha ? [{ ...f, nombre: mismo.nombre, id: mismo.id }] : [];
  });
}
