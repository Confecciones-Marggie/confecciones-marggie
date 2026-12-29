// El cálculo de la planilla, sin base de datos: períodos, bruto, descuentos
// de ley y los demás descuentos. Reglas: docs/reglas-planilla.md (E–H).
// Todo el dinero va en centavos enteros.

import type { FormaPago, Vinculo } from "./personal";

// ---------------------------------------------------------------- Períodos

/** Cada tipo se arma, revisa y cierra por separado (regla 29-30). */
export const TIPOS_PLANILLA = ["semanal", "quincenal", "mensual", "honorarios"] as const;
export type TipoPlanilla = (typeof TIPOS_PLANILLA)[number];

export interface Periodo {
  desde: string;
  hasta: string;
  fechaPago: string;
}

const iso = (d: Date) => d.toISOString().slice(0, 10);
const utc = (s: string) => new Date(`${s}T00:00:00Z`);
const addDays = (s: string, n: number) => {
  const d = utc(s);
  d.setUTCDate(d.getUTCDate() + n);
  return iso(d);
};
const lastDay = (y: number, m0: number) => new Date(Date.UTC(y, m0 + 1, 0)).getUTCDate();

/** Si cae sábado, domingo o en un día de `libres` (feriados), el día hábil anterior (regla 28). */
export function diaHabilAnterior(s: string, libres: string[] = []): string {
  let d = s;
  while ([0, 6].includes(utc(d).getUTCDay()) || libres.includes(d)) d = addDays(d, -1);
  return d;
}

/**
 * El período que contiene `fecha`:
 * - semanal y honorarios: jueves a miércoles, se paga el viernes siguiente (feriado: el jueves);
 * - quincenal: 1–15 (paga el 15) o 16–fin (paga el 30; en febrero, el último día);
 * - mensual: el mes, se paga el 30 (o el último día).
 * Si el pago cae en fin de semana o en `libres`, el día hábil anterior.
 */
export function periodoDe(tipo: TipoPlanilla, fecha: string, libres: string[] = []): Periodo {
  const d = utc(fecha);
  if (tipo === "semanal" || tipo === "honorarios") {
    const back = (d.getUTCDay() - 4 + 7) % 7; // días desde el jueves
    const desde = addDays(fecha, -back);
    return { desde, hasta: addDays(desde, 6), fechaPago: diaHabilAnterior(addDays(desde, 8), libres) };
  }
  const y = d.getUTCFullYear();
  const m0 = d.getUTCMonth();
  const ym = `${y}-${String(m0 + 1).padStart(2, "0")}`;
  const fin = lastDay(y, m0);
  const dia30 = `${ym}-${String(Math.min(30, fin)).padStart(2, "0")}`;
  if (tipo === "mensual") return { desde: `${ym}-01`, hasta: `${ym}-${fin}`, fechaPago: diaHabilAnterior(dia30, libres) };
  if (d.getUTCDate() <= 15) return { desde: `${ym}-01`, hasta: `${ym}-15`, fechaPago: diaHabilAnterior(`${ym}-15`, libres) };
  return { desde: `${ym}-16`, hasta: `${ym}-${fin}`, fechaPago: diaHabilAnterior(dia30, libres) };
}

/** El período siguiente al dado. */
export function periodoSiguiente(tipo: TipoPlanilla, p: Pick<Periodo, "hasta">, libres: string[] = []): Periodo {
  return periodoDe(tipo, addDays(p.hasta, 1), libres);
}

/**
 * Quinta semana del mes (regla 41): el viernes de pago es el quinto de su
 * mes. Ahí solo se descuentan anticipos (interno) y ahorro navideño.
 */
export function esQuintaSemana(tipo: TipoPlanilla, p: Periodo): boolean {
  return (tipo === "semanal" || tipo === "honorarios") && Number(addDays(p.hasta, 2).slice(8)) >= 29;
}

/** Pagos por año, contando el décimo (13 meses): para proyectar la renta (regla 36-37). */
export function pagosAlAnio(tipo: TipoPlanilla): number {
  if (tipo === "quincenal") return 26;
  if (tipo === "mensual") return 13;
  return (52 * 13) / 12;
}

// ---------------------------------------------------------------- Ley

export const CSS_EMPLEADO = 0.0975;
export const SE_EMPLEADO = 0.0125;
export const CSS_PATRONO = 0.1225;
export const SE_PATRONO = 0.015;
export const RIESGOS_PROFESIONALES = 0.0126;

/** Redondeo al centavo, la mitad hacia arriba. */
export const pct = (cents: number, rate: number) => Math.round(cents * rate);

/** Impuesto sobre la renta anual (tabla de Panamá): 0 hasta 11,000; 15 % hasta 50,000; 5,000 + 25 % de ahí en adelante. */
export function isrAnual(anualCents: number): number {
  if (anualCents <= 1_100_000) return 0;
  if (anualCents <= 5_000_000) return Math.round((anualCents - 1_100_000) * 0.15);
  return 500_000 + Math.round((anualCents - 5_000_000) * 0.25);
}

/** La renta de un pago: se proyecta el año con este pago y se reparte entre los pagos (regla 36). */
export function isrDelPago(tipo: TipoPlanilla, brutoCents: number): number {
  const n = pagosAlAnio(tipo);
  return Math.round(isrAnual(Math.round(brutoCents * n)) / n);
}

// ---------------------------------------------------------------- Descuentos

/** Orden de prioridad (regla 39 y 43). */
export const TIPOS_DESCUENTO = ["interno", "claudin", "hipotecario", "personal", "financiera", "aseguradora", "otro"] as const;
export type TipoDescuento = (typeof TIPOS_DESCUENTO)[number];

export interface DescuentoVigente {
  id: string;
  tipo: TipoDescuento;
  acreedor: string | null;
  montoCents: number;
  /** Solo interno y Claudin. */
  saldoCents: number | null;
  /** Cuotas de pagos anteriores que no alcanzaron (solo los que no llevan saldo). */
  pendienteCents: number;
  /** Para desempatar dentro del mismo tipo: el más antiguo primero. */
  desde: string | null;
  createdAt: string;
}

export interface DescuentoAplicado {
  id: string;
  tipo: TipoDescuento;
  acreedor: string | null;
  /** Lo que tocaba descontar, con lo atrasado. */
  debidoCents: number;
  /** La parte que viene de pagos anteriores. */
  atrasadoCents?: number;
  /** Lo que se descontó (0 si no alcanzó o no toca esta semana). */
  montoCents: number;
  motivo?: "no_alcanzo" | "quinta_semana";
}

function ordenar(ds: DescuentoVigente[]): DescuentoVigente[] {
  const rank = (t: TipoDescuento) => TIPOS_DESCUENTO.indexOf(t);
  return [...ds].sort(
    (a, b) =>
      rank(a.tipo) - rank(b.tipo) ||
      (a.desde ?? a.createdAt.slice(0, 10)).localeCompare(b.desde ?? b.createdAt.slice(0, 10)) ||
      a.createdAt.localeCompare(b.createdAt)
  );
}

/**
 * Descuenta en orden de prioridad mientras alcance el neto. Una cuota que no
 * cabe completa no se hace: queda marcada («no alcanzó») y, al cerrar, pasa al
 * siguiente pago (regla 43). Lo atrasado se cobra junto con la cuota, en
 * cuotas completas. Los de menor prioridad que sí caben se siguen descontando.
 */
export function aplicarDescuentos(disponibleCents: number, ds: DescuentoVigente[], quintaSemana: boolean): DescuentoAplicado[] {
  let libre = Math.max(0, disponibleCents);
  return ordenar(ds).map((d) => {
    const debido = d.saldoCents == null ? d.montoCents : Math.min(d.montoCents, d.saldoCents);
    const atrasado = d.saldoCents == null ? d.pendienteCents : 0;
    const total = debido + atrasado;
    const base = { id: d.id, tipo: d.tipo, acreedor: d.acreedor, debidoCents: total, ...(atrasado > 0 && { atrasadoCents: atrasado }) };
    if (quintaSemana && d.tipo !== "interno") return { ...base, montoCents: 0, motivo: "quinta_semana" as const };
    const monto = total <= libre ? total : Math.floor(libre / debido) * debido;
    libre -= monto;
    return monto === total ? { ...base, montoCents: monto } : { ...base, montoCents: monto, motivo: "no_alcanzo" as const };
  });
}

// ---------------------------------------------------------------- Una línea

export interface LineaInput {
  tipo: TipoPlanilla;
  vinculo: Vinculo;
  formaPago: FormaPago;
  tarifaHoraCents: number | null;
  sueldoMensualCents: number | null;
  /** Horas pagadas en el período (por hora). */
  horas: number;
  /** Días sin justificar que se descuentan (sueldo fijo): sueldo ÷ 30 cada uno. */
  diasDescontados: number;
  /** Ajuste a mano, con signo (suma o resta al bruto). */
  ajusteCents: number;
  descuentos: DescuentoVigente[];
  quintaSemana: boolean;
}

export interface LineaCalculada {
  brutoCents: number;
  cssCents: number;
  seCents: number;
  isrCents: number;
  descuentos: DescuentoAplicado[];
  descuentosCents: number;
  netoCents: number;
}

/** El sueldo fijo de un pago: la mitad en la quincena, todo en el mes, sueldo × 12 ÷ 52 en la semana. */
export function sueldoDelPago(tipo: TipoPlanilla, mensualCents: number): number {
  if (tipo === "quincenal") return Math.round(mensualCents / 2);
  if (tipo === "mensual") return mensualCents;
  return Math.round((mensualCents * 12) / 52);
}

export function calcularLinea(i: LineaInput): LineaCalculada {
  const base =
    i.formaPago === "hora"
      ? Math.round((i.tarifaHoraCents ?? 0) * i.horas)
      : sueldoDelPago(i.tipo, i.sueldoMensualCents ?? 0) - Math.round(((i.sueldoMensualCents ?? 0) / 30) * i.diasDescontados);
  const bruto = Math.max(0, base + i.ajusteCents);
  const deLey = i.vinculo === "planilla";
  const css = deLey ? pct(bruto, CSS_EMPLEADO) : 0;
  const se = deLey ? pct(bruto, SE_EMPLEADO) : 0;
  const isr = deLey ? isrDelPago(i.tipo, bruto) : 0;
  const descuentos = aplicarDescuentos(bruto - css - se - isr, i.descuentos, i.quintaSemana);
  const descuentosCents = descuentos.reduce((s, d) => s + d.montoCents, 0);
  return { brutoCents: bruto, cssCents: css, seCents: se, isrCents: isr, descuentos, descuentosCents, netoCents: bruto - css - se - isr - descuentosCents };
}

/** Quién entra en cada tipo de planilla. */
export function entraEnPlanilla(tipo: TipoPlanilla, e: { vinculo: Vinculo; frecuencia: "semanal" | "quincenal" | "mensual" }): boolean {
  if (tipo === "honorarios") return e.vinculo === "honorarios" && e.frecuencia === "semanal";
  if (tipo === "mensual") return e.frecuencia === "mensual";
  return e.vinculo === "planilla" && e.frecuencia === tipo;
}
