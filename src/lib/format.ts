import type { Lang } from "@/lib/i18n";

// Formatos de fecha comunes a toda la app (UI-RULES: una sola forma de
// mostrar una fecha). Se arman a mano (sin `toLocaleDateString`) para que el
// servidor y el navegador den el mismo texto y no haya desajustes de
// hidratación. Hora de Panamá.

export const MONTHS_ES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"] as const;
export const MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"] as const;

/** Nombre del mes (1-12) en el idioma dado. */
export function monthName(lang: Lang, month1to12: number): string {
  return (lang === "en" ? MONTHS_EN : MONTHS_ES)[month1to12 - 1] ?? "";
}

/** Nombre corto del mes (1-12), 3 letras, en el idioma dado. */
export function monthShort(lang: Lang, month1to12: number): string {
  return monthName(lang, month1to12).slice(0, 3);
}

const WEEKDAYS = {
  es: ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"],
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
};

/** Día de la semana de una fecha `YYYY-MM-DD`: "Viernes". */
export function weekdayName(lang: Lang, iso: string): string {
  return WEEKDAYS[lang][new Date(`${iso}T00:00:00Z`).getUTCDay()] ?? "";
}

/**
 * Fecha `YYYY-MM-DD` en formato COMPACTO: "8-Ene-25" (ES) / "8-Jan-25"
 * (EN). Día sin cero a la izquierda, mes en 3 letras, año en 2 dígitos.
 */
export function formatDateCompact(lang: Lang, iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day) return iso;
  return `${day}-${monthShort(lang, month)}-${String(year).slice(-2).padStart(2, "0")}`;
}

/**
 * Fecha y hora de un momento (timestamp ISO): "27-Nov-26, 1:09 p. m." (hora de Panamá).
 * La fecha sola va con formatDateCompact.
 */
export function formatDateTimeCompact(lang: Lang, iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const day = d.toLocaleDateString("en-CA", { timeZone: "America/Panama" }); // YYYY-MM-DD
  const time = d.toLocaleTimeString(lang === "en" ? "en-US" : "es-PA", { hour: "numeric", minute: "2-digit", timeZone: "America/Panama" });
  return `${formatDateCompact(lang, day)}, ${time}`;
}

/** Hoy en Panamá, `YYYY-MM-DD`. */
export const hoyPanama = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Panama" });
