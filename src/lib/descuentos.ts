import { ISO_DATE_RE, parseMoneyToCents } from "@/lib/personal";
import { TIPOS_DESCUENTO, type TipoDescuento } from "@/lib/planilla";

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
