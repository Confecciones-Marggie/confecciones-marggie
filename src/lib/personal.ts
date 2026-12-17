// Personal — listas fijas y reglas puras (sin Supabase ni React): las usan
// el servidor (services/personal.ts), los formularios y los tests. Los
// valores son los mismos `check` de la migración
// supabase/migrations/20261212120000_personal.sql.

export const AREAS = ["administracion", "taller", "tienda"] as const;
export type Area = (typeof AREAS)[number];

/** Los cuatro horarios (ver docs/reglas-planilla.md). El detalle de horas lo usa Asistencia. */
export const HORARIOS = ["taller_40", "taller_48", "tienda", "administracion"] as const;
export type Horario = (typeof HORARIOS)[number];

export const VINCULOS = ["planilla", "honorarios"] as const;
export type Vinculo = (typeof VINCULOS)[number];

export const FRECUENCIAS = ["semanal", "quincenal", "mensual"] as const;
export type Frecuencia = (typeof FRECUENCIAS)[number];

export const TIPOS_CONTRATO = ["indefinido", "definido", "por_obra"] as const;
export type TipoContrato = (typeof TIPOS_CONTRATO)[number];

export const SEXOS = ["F", "M"] as const;
export type Sexo = (typeof SEXOS)[number];

export const FORMAS_PAGO = ["hora", "fijo"] as const;
export type FormaPago = (typeof FORMAS_PAGO)[number];

export const TIPOS_CUENTA = ["ahorros", "corriente"] as const;
export type TipoCuenta = (typeof TIPOS_CUENTA)[number];

/** Bancos de Panamá más comunes para el ACH. Se guarda el nombre. */
export const BANCOS = [
  "Banco General",
  "Banco Nacional",
  "Caja de Ahorros",
  "Banistmo",
  "BAC",
  "Banesco",
  "Global Bank",
  "Multibank",
  "Credicorp Bank",
  "St. Georges Bank",
  "Banco Aliado",
  "Towerbank",
  "Davivienda",
  "Canal Bank",
  "Banco Delta",
  "Mercantil Banco",
] as const;

export function isOneOf<T extends string>(list: readonly T[], value: unknown): value is T {
  return typeof value === "string" && (list as readonly string[]).includes(value);
}

/**
 * Cédula en la forma que se guarda: mayúsculas, sin espacios, partes separadas
 * por un guion ("8-123-4567", "PE-12-345", "E-8-12345"). Acepta espacios,
 * puntos o guiones repetidos como separador. Vacío o con otros caracteres → null.
 */
export function normalizeCedula(raw: string | null | undefined): string | null {
  const parts = (raw ?? "")
    .toUpperCase()
    .trim()
    .split(/[\s.\-–—_/]+/)
    .filter(Boolean);
  if (parts.length === 0) return null;
  if (!parts.every((p) => /^[A-Z0-9]+$/.test(p))) return null;
  const out = parts.join("-");
  return out.length <= 20 ? out : null;
}

/** La cédula sin guiones: así va como ID del beneficiario en el archivo de Banco General. */
export function cedulaSinGuiones(cedula: string): string {
  return cedula.replace(/-/g, "");
}

/** Número de cuenta: solo los dígitos (los guiones que traen los papeles se quitan). */
export function normalizeCuenta(raw: string | null | undefined): string | null {
  const digits = (raw ?? "").replace(/\D/g, "");
  return digits.length >= 4 && digits.length <= 20 ? digits : null;
}

/** "3.25" → 325. Más de dos decimales, negativo, cero o texto → null. */
export function parseMoneyToCents(raw: string | null | undefined): number | null {
  const s = (raw ?? "").trim().replace(/,/g, "");
  if (!/^\d+(\.\d{0,2})?$/.test(s)) return null;
  const [int, dec = ""] = s.split(".");
  const cents = Number(int) * 100 + Number(dec.padEnd(2, "0"));
  return cents > 0 && Number.isSafeInteger(cents) ? cents : null;
}

/** 325 → "3.25" (para llenar un MoneyInput). */
export function centsToInput(cents: number | null | undefined): string {
  if (cents == null) return "";
  return (cents / 100).toFixed(2);
}

/** 123450 → "$1,234.50". */
export function formatMoney(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  const int = Math.floor(abs / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${sign}$${int}.${String(abs % 100).padStart(2, "0")}`;
}

/** Número de empleado (= el del reloj): entero positivo, o null si está vacío. NaN si no es válido. */
export function parseNumeroEmpleado(raw: string | null | undefined): number | null {
  const s = (raw ?? "").trim();
  if (!s) return null;
  return /^\d{1,6}$/.test(s) && Number(s) > 0 ? Number(s) : Number.NaN;
}

/** Nombre propio con mayúscula inicial en cada palabra: "maría  DEL carmen" → "María del Carmen". */
export function titleCaseName(raw: string | null | undefined): string {
  const lower = new Set(["de", "del", "la", "las", "los", "y"]);
  return (raw ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("es")
    .split(" ")
    .map((w, i) => (i > 0 && lower.has(w) ? w : w.charAt(0).toLocaleUpperCase("es") + w.slice(1)))
    .join(" ");
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
