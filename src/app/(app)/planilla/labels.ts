import { t, strings, type Lang } from "@/lib/i18n";
import type { TipoPlanilla } from "@/lib/planilla";
import { formatDateCompact } from "@/lib/format";

export const tipoLabel = (lang: Lang, tipo: TipoPlanilla) => t(lang, strings.planilla[`tipo_${tipo}`]);

/** «31-Dic-26 al 6-Ene-27». */
export const periodoLabel = (lang: Lang, p: { desde: string; hasta: string }) =>
  `${formatDateCompact(lang, p.desde)} ${lang === "es" ? "al" : "to"} ${formatDateCompact(lang, p.hasta)}`;
