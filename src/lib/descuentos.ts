import { ISO_DATE_RE, parseMoneyToCents } from "@/lib/personal";
import { esQuintaSemana, periodoSiguiente, TIPOS_DESCUENTO, type Periodo, type TipoDescuento, type TipoPlanilla } from "@/lib/planilla";

/** Lo que se descuenta en un pago: ya cerrado o por venir. */
export interface Cuota extends Periodo {
  montoCents: number;
}

/** Un préstamo o descuento de una persona, con lo que ya se le ha descontado (reglas H). */
export interface Descuento {
  id: string;
  empleadoId: string;
  empleadoNombre: string;
  tipo: TipoDescuento;
  acreedor: string | null;
  montoCents: number;
  saldoCents: number | null;
  /** Lo que no alcanzó en pagos anteriores: se suma al próximo. */
  pendienteCents: number;
  desde: string | null;
  terminadoEl: string | null;
  notas: string | null;
  /** Suma de los pagos cerrados: para cuadrar con el acreedor. */
  descontadoCents: number;
  /** Lo descontado en cada planilla cerrada, del más viejo al más nuevo. */
  pagos: Cuota[];
  /** En qué pagos se descuenta lo que falta; sin saldo conocido, solo el próximo. */
  porVenir: Cuota[];
  /** Para no pisar un cambio hecho mientras se editaba (ej. cerrar una planilla baja el saldo). */
  updatedAt: string;
}

/** Lo que manda el formulario (textos tal cual). */
export interface DescuentoInput {
  tipo: TipoDescuento;
  acreedor: string;
  monto: string;
  saldo: string;
  /** Vacío = nada atrasado. Solo los que no llevan saldo. */
  pendiente: string;
  desde: string;
  terminadoEl: string;
  notas: string;
}

/** Regla 40: solo de estos se conoce lo que falta; los demás terminan con el paz y salvo. */
export const llevaSaldo = (tipo: TipoDescuento) => tipo === "interno" || tipo === "claudin";

export const estaTerminado = (d: Pick<Descuento, "terminadoEl" | "saldoCents">, hoy: string) =>
  d.saldoCents === 0 || (d.terminadoEl != null && d.terminadoEl <= hoy);

/** Más de esto no se lista (casi 10 años de semanas): el fin queda sin calcular. */
const MAX_CUOTAS = 500;

/**
 * Los pagos en que se va a descontar lo que falta, si el neto alcanza (reglas
 * 40 y 41). `ultimo` es el último período ya cerrado de su planilla.
 */
export function cuotasPorVenir(
  d: Pick<Descuento, "tipo" | "montoCents" | "saldoCents" | "pendienteCents" | "desde" | "terminadoEl">,
  tipo: TipoPlanilla,
  ultimo: Pick<Periodo, "hasta">,
  libres: string[] = []
): Cuota[] {
  const cuotas: Cuota[] = [];
  let falta = d.saldoCents ?? d.montoCents + d.pendienteCents;
  let p = periodoSiguiente(tipo, ultimo, libres);
  while (d.desde && p.fechaPago < d.desde) p = periodoSiguiente(tipo, p, libres);
  for (; falta > 0 && cuotas.length < MAX_CUOTAS; p = periodoSiguiente(tipo, p, libres)) {
    if (d.terminadoEl && p.fechaPago >= d.terminadoEl) break;
    if (d.tipo !== "interno" && esQuintaSemana(tipo, p)) continue;
    const montoCents = d.saldoCents == null ? falta : Math.min(d.montoCents, falta);
    cuotas.push({ ...p, montoCents });
    falta -= montoCents;
  }
  return cuotas;
}

/** Cuánto va pagado de lo que se debía, de 0 a 100. Null si no se conoce el saldo o ya terminó. */
export function avance(d: Pick<Descuento, "saldoCents" | "descontadoCents">): number | null {
  if (!d.saldoCents) return null;
  return Math.floor((d.descontadoCents / (d.descontadoCents + d.saldoCents)) * 100);
}

/** Limpia y valida lo mismo que exige la base; lanza un mensaje para la persona. */
export function limpiarDescuento(input: DescuentoInput) {
  if (!TIPOS_DESCUENTO.includes(input.tipo)) throw new Error("Escoge el tipo de descuento");
  const texto = (s: string) => s.trim().replace(/\s+/g, " ");
  const fecha = (s: string) => {
    if (s && !ISO_DATE_RE.test(s)) throw new Error("La fecha no es válida");
    return s || null;
  };
  const acreedor = texto(input.acreedor) || null;
  if (!acreedor && input.tipo !== "interno") throw new Error("Pon a quién se le paga");
  if (acreedor && acreedor.length > 80) throw new Error("El nombre del acreedor es muy largo");
  const monto = parseMoneyToCents(input.monto);
  if (!monto || monto >= 10_000_000) throw new Error("Pon cuánto se descuenta en cada pago");
  const terminadoEl = fecha(input.terminadoEl);
  let saldo: number | null = null;
  if (llevaSaldo(input.tipo)) {
    saldo = parseMoneyToCents(input.saldo);
    // Uno ya terminado puede quedar en cero; uno vigente sin saldo se descontaría sin fin.
    if (!saldo && terminadoEl && /^0*(\.0*)?$/.test(input.saldo.trim())) saldo = 0;
    if (saldo == null || saldo >= 1_000_000_000) throw new Error("Pon cuánto debe en total");
  }
  const pendienteTexto = llevaSaldo(input.tipo) ? "" : input.pendiente.trim();
  const pendiente = /^0*(\.0*)?$/.test(pendienteTexto) ? 0 : parseMoneyToCents(pendienteTexto);
  if (pendiente == null || pendiente >= 100_000_000) throw new Error("Lo atrasado no es válido");
  return {
    tipo: input.tipo,
    acreedor,
    monto_cents: monto,
    saldo_cents: saldo,
    pendiente_cents: pendiente,
    desde: fecha(input.desde),
    terminado_el: terminadoEl,
    notas: input.notas.trim().slice(0, 500) || null,
  };
}
