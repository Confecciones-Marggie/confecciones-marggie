import { t, strings, type Lang } from "@/lib/i18n";
import type { Area, FormaPago, Frecuencia, Horario, Sexo, TipoContrato, TipoCuenta, Vinculo } from "@/lib/personal";

// El nombre a la vista de cada valor fijo de Personal (los valores de la base
// son claves: "taller_40", "quincenal"…).

const P = strings.personal;

export const areaLabel = (lang: Lang, v: Area) => t(lang, P[`area_${v}`]);
export const horarioLabel = (lang: Lang, v: Horario) => t(lang, P[`horario_${v}`]);
export const horarioHint = (lang: Lang, v: Horario) => t(lang, P[`horario_${v}_hint`]);
export const vinculoLabel = (lang: Lang, v: Vinculo) => t(lang, P[`vinculo_${v}`]);
export const frecuenciaLabel = (lang: Lang, v: Frecuencia) => t(lang, P[`frecuencia_${v}`]);
export const contratoLabel = (lang: Lang, v: TipoContrato) => t(lang, P[`contrato_${v}`]);
export const sexoLabel = (lang: Lang, v: Sexo) => t(lang, P[`sexo_${v}`]);
export const formaPagoLabel = (lang: Lang, v: FormaPago) => t(lang, P[`forma_${v}`]);
export const tipoCuentaLabel = (lang: Lang, v: TipoCuenta) => t(lang, P[`cuenta_${v}`]);
