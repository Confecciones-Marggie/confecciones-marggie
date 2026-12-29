import type { Feriado } from "@/services/feriados";
import type { Horario } from "./personal";

/**
 * Las ponchadas del reloj ZKTeco → horas pagadas, con las reglas de
 * docs/reglas-planilla.md (sección C). Puro: sin base ni red.
 *
 * El reloj exporta una hoja con: Número, Nombre, Tiempo ("11/26/2026 7:32:58 a. m."),
 * Estado (Entrada/Salida), Dispositivos, Tipo de Registro.
 */

export interface Ponchada {
  numero: number;
  nombre: string;
  /** `YYYY-MM-DD`. */
  fecha: string;
  /** Minutos desde la medianoche (los segundos no cuentan: 7:30:58 es 7:30). */
  minuto: number;
}

/** "11/26/2026 7:32:58 a. m." (mes/día/año, 12 h) → fecha y minuto; null si no se entiende. */
export function parseTiempo(raw: string): { fecha: string; minuto: number } | null {
  const s = raw.replace(/\s+/g, " ").trim().toLowerCase();
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4}) (\d{1,2}):(\d{2})(?::\d{2})? ?([ap])\.? ?m\.?$/.exec(s);
  if (!m) return null;
  const [, mes, dia, anio, h, min, ap] = m;
  let hora = Number(h) % 12;
  if (ap === "p") hora += 12;
  if (Number(mes) > 12 || Number(dia) > 31 || Number(min) > 59) return null;
  return { fecha: `${anio}-${mes.padStart(2, "0")}-${dia.padStart(2, "0")}`, minuto: hora * 60 + Number(min) };
}

/** Las filas de la hoja (con encabezado) → ponchadas; las filas que no se entienden se cuentan aparte. */
export function leerHoja(rows: unknown[][]): { ponchadas: Ponchada[]; ilegibles: number } {
  const head = (rows[0] ?? []).map((c) => String(c ?? "").trim().toLowerCase());
  const iNum = head.findIndex((h) => h.startsWith("n") && h.includes("mero"));
  const iNom = head.indexOf("nombre");
  const iTie = head.indexOf("tiempo");
  if (iNum < 0 || iTie < 0) throw new Error("El archivo no parece del reloj: faltan las columnas «Número» y «Tiempo»");
  const ponchadas: Ponchada[] = [];
  let ilegibles = 0;
  for (const r of rows.slice(1)) {
    if (r.every((c) => c == null || String(c).trim() === "")) continue;
    const numero = Number(String(r[iNum] ?? "").trim());
    const t = parseTiempo(String(r[iTie] ?? ""));
    if (!Number.isInteger(numero) || numero <= 0 || !t) {
      ilegibles++;
      continue;
    }
    ponchadas.push({ numero, nombre: String(r[iNom] ?? "").trim(), ...t });
  }
  return { ponchadas, ilegibles };
}

/** El horario de un día: entrada, salida y almuerzo (minutos); null si ese día no se trabaja. */
export interface Turno {
  entrada: number;
  salida: number;
  almuerzo: [number, number] | null;
}

const hm = (h: number, m = 0) => h * 60 + m;
const TALLER_ALMUERZO: [number, number] = [hm(12, 30), hm(13)];

/** Día de la semana de una fecha `YYYY-MM-DD` (0 = domingo). */
const diaSemana = (fecha: string) => new Date(`${fecha}T12:00:00Z`).getUTCDay();

/** Regla 11: el horario de cada cargo. Administración no poncha. */
export function turnoDe(horario: Horario, fecha: string): Turno | null {
  const d = diaSemana(fecha);
  if (d === 0) return null;
  switch (horario) {
    case "taller_40":
      return d <= 5 ? { entrada: hm(7, 30), salida: hm(16), almuerzo: TALLER_ALMUERZO } : null;
    case "taller_48":
      if (d <= 4) return { entrada: hm(7, 30), salida: hm(16, 30), almuerzo: TALLER_ALMUERZO };
      if (d === 5) return { entrada: hm(7, 30), salida: hm(16), almuerzo: TALLER_ALMUERZO };
      return { entrada: hm(7, 30), salida: hm(13, 30), almuerzo: null };
    case "tienda":
      // 1 hora de almuerzo por turnos: se resta una hora, sin ventana fija.
      return d <= 5 ? { entrada: hm(8, 30), salida: hm(18), almuerzo: [0, 60] } : { entrada: hm(8, 30), salida: hm(14), almuerzo: null };
    case "administracion":
      return null;
  }
}

export type MotivoRevisar = "falta_ponchada" | "salida_tarde" | "dia_libre" | "feriado";

export interface DiaCalculado {
  fecha: string;
  /** Primera y última ponchada del día (minutos). */
  entrada: number;
  salida: number;
  horas: number;
  revisar?: MotivoRevisar;
}

/** Ponchadas a menos de esto se toman como la misma (marcó dos veces seguidas). */
const REPETIDA = 10;

/**
 * Un día de una persona (reglas 15–22). Si queda «por revisar», `horas` es lo
 * que se puede contar sin adivinar: 0 si falta una ponchada o no le tocaba
 * trabajar; hasta su hora de salida si salió 30 min o más tarde.
 */
export function calcularDia(horario: Horario, fecha: string, minutos: number[]): DiaCalculado {
  const ms = [...minutos].sort((a, b) => a - b);
  const entrada = ms[0];
  const salida = ms[ms.length - 1];
  const base = { fecha, entrada, salida };
  const turno = turnoDe(horario, fecha);
  if (!turno) return { ...base, horas: 0, revisar: "dia_libre" };
  if (salida - entrada < REPETIDA) return { ...base, horas: 0, revisar: "falta_ponchada" };

  // Llegar antes no suma; tarde, al cuarto de hora hacia arriba.
  const desde = entrada <= turno.entrada ? turno.entrada : Math.ceil(entrada / 15) * 15;
  // Salir tarde no suma; temprano, al cuarto de hora hacia abajo.
  const hasta = salida >= turno.salida ? turno.salida : Math.floor(salida / 15) * 15;
  let min = Math.max(0, hasta - desde);
  if (turno.almuerzo) {
    const [a, b] = turno.almuerzo;
    // Tienda: una hora corrida si trabajó más de medio día; taller: lo que se cruce con 12:30–1:00.
    min -= a === 0 ? (min > 5 * 60 ? b : 0) : Math.max(0, Math.min(hasta, b) - Math.max(desde, a));
  }
  const horas = Math.max(0, min) / 60;
  return salida >= turno.salida + 30 ? { ...base, horas, revisar: "salida_tarde" } : { ...base, horas };
}

/** Las horas completas que tocan un día según el horario (0 si no se trabaja). */
export function horasDelDia(horario: Horario, fecha: string): number {
  const t = turnoDe(horario, fecha);
  return t ? calcularDia(horario, fecha, [t.entrada, t.salida]).horas : 0;
}

/** Se trabaja y se descansa otro día. Si cayó domingo no es un cambio: el lunes es de todos. */
export const esCambio = (f: Pick<Feriado, "fecha" | "seDescansa">) => !!f.fecha && !!f.seDescansa && f.fecha !== f.seDescansa && diaSemana(f.fecha) !== 0;

/** Ya pasó el feriado y falta marcar quiénes lo cambiaron: antes no se sabe quién lo va a trabajar. */
export const faltaMarcar = (f: Pick<Feriado, "fecha" | "seDescansa" | "cambiaron">, hoy: string) => esCambio(f) && !f.cambiaron && f.fecha < hoy;

/**
 * Quiénes trabajaron un feriado cambiado, según el reloj: ese es el cambio.
 * Venir en un día que no le toca (40 h un sábado) no cuenta: es hora extra.
 */
export const trabajaronFeriado = (fecha: string, ponchadas: Pick<Ponchada, "numero" | "fecha">[], personas: { id: string; numero: number | null; horario: Horario }[]): string[] => {
  const vino = new Set(ponchadas.filter((p) => p.fecha === fecha).map((p) => p.numero));
  return personas.filter((e) => e.numero != null && vino.has(e.numero) && horasDelDia(e.horario, fecha) > 0).map((e) => e.id);
};

/** Quién cambió un feriado: los anotados; sin anotar, todos los de planilla y nadie de honorarios (regla 26). */
export const loCambio = (f: Pick<Feriado, "cambiaron">, e: { id: string; vinculo: string }) => f.cambiaron?.includes(e.id) ?? e.vinculo !== "honorarios";

/**
 * Los días del período que se le pagan a una persona por feriado: el que se
 * descansa si lo cambió, o el feriado mismo si no. Honorarios solo cobra los
 * que cambió, y quien entró después del feriado no lo cobra. Un feriado que da
 * dos días libres sale dos veces: a quien no lo cambió se le paga una.
 */
export function feriadosDe(
  fs: Pick<Feriado, "fecha" | "seDescansa" | "cambiaron">[],
  e: { id: string; vinculo: string; fechaIngreso: string },
  p: { desde: string; hasta: string }
): string[] {
  const dias = fs.flatMap((f) => {
    if (f.fecha < e.fechaIngreso) return [];
    if (f.fecha !== f.seDescansa && loCambio(f, e)) return [f.seDescansa];
    return e.vinculo === "honorarios" ? [] : [f.fecha];
  });
  return [...new Set(dias)].filter((d) => d >= p.desde && d <= p.hasta);
}

/** Las horas de los feriados del período: cada uno como un día completo (regla 25). */
export const horasFeriados = (horario: Horario, feriados: string[]) => feriados.reduce((s, f) => s + horasDelDia(horario, f), 0);

/**
 * Todas las ponchadas de una persona en un período → sus días y el total de
 * horas, con los `feriados` (los días que se descansan y se pagan). Si
 * ponchó en uno, se cuenta solo el feriado y queda por revisar.
 */
export function calcularPersona(horario: Horario, ponchadas: Pick<Ponchada, "fecha" | "minuto">[], feriados: string[] = []): { dias: DiaCalculado[]; horas: number } {
  const porDia = new Map<string, number[]>();
  for (const p of ponchadas) porDia.set(p.fecha, [...(porDia.get(p.fecha) ?? []), p.minuto]);
  const dias = [...porDia]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([f, ms]): DiaCalculado => {
      const d = calcularDia(horario, f, ms);
      return feriados.includes(f) ? { ...d, horas: horasDelDia(horario, f), revisar: "feriado" } : d;
    });
  const sinPonchar = feriados.filter((f) => !porDia.has(f));
  const horas = dias.reduce((s, d) => s + d.horas, horasFeriados(horario, sinPonchar));
  return { dias, horas: Math.round(horas * 100) / 100 };
}

/** 452 → "7:32". */
export const horaTexto = (min: number) => `${Math.floor(min / 60)}:${String(min % 60).padStart(2, "0")}`;

/**
 * Qué hacer con las horas de una línea al cargar ponchadas: lo corregido a
 * mano no se pisa, y si el reloj dice otra cosa se avisa.
 */
export function alCargar(l: { horas: number; aMano: boolean }, reloj: number): "cargar" | "igual" | "respetar" {
  if (!l.aMano) return "cargar";
  return l.horas === reloj ? "igual" : "respetar";
}
