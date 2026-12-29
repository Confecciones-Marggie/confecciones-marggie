import { formatDateCompact } from "@/lib/format";
import { t, strings, type Lang } from "@/lib/i18n";
import { formatMoney } from "@/lib/personal";
import type { Linea, PlanillaDetalle } from "@/services/planilla";
import { periodoLabel, tipoLabel } from "../labels";

/** La hoja que firma el Sr. Henry (regla 52). Solo existe al imprimir. */
export function HojaImpresion({ lang, planilla: p }: { lang: Lang; planilla: PlanillaDetalle }) {
  const tt = (k: keyof typeof strings.planilla) => t(lang, strings.planilla[k]);
  const montos: [string, (l: Linea) => number][] = [
    [tt("col_bruto"), (l) => l.brutoCents],
    [tt("p_css"), (l) => l.cssCents],
    [tt("p_se"), (l) => l.seCents],
    [tt("p_isr"), (l) => l.isrCents],
    [tt("col_desc"), (l) => l.descuentosCents],
    [tt("col_neto"), (l) => l.netoCents],
  ];
  const num = "py-0.5 pl-2 text-right tabular-nums";
  return (
    <div className="hidden text-[9px] leading-tight text-black print:block">
      <p className="text-sm font-semibold">
        Confecciones Marggie · {tt("title")} · {tipoLabel(lang, p.tipo)}
      </p>
      <p className="mb-2 text-xs">
        {periodoLabel(lang, p)} · {tt("pago")} {formatDateCompact(lang, p.fechaPago)} · {p.lineas.length} {tt("personas")} · {tt(p.estado)}
      </p>
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b border-black text-left">
            <th className="py-0.5">{tt("col_person")}</th>
            <th className={num}>{tt("col_horas")}</th>
            {montos.map(([label]) => (
              <th key={label} className={num}>
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {p.lineas.map((l) => (
            <tr key={l.id} className="break-inside-avoid border-b border-black/20">
              <td className="py-0.5">
                {l.nombre}
                {l.ajusteCents !== 0 && (
                  <span className="block">
                    {tt("p_ajuste")} {formatMoney(l.ajusteCents)}: {l.ajusteMotivo}
                  </span>
                )}
              </td>
              <td className={num}>{l.formaPago === "hora" ? `${l.horas} h` : l.diasDescontados ? `−${l.diasDescontados} d` : tt("sueldo_fijo")}</td>
              {montos.map(([label, f]) => (
                <td key={label} className={num}>
                  {formatMoney(f(l))}
                </td>
              ))}
            </tr>
          ))}
          <tr className="border-t border-black font-semibold">
            <td className="py-1">{tt("total")}</td>
            <td />
            {montos.map(([label, f]) => (
              <td key={label} className={num}>
                {formatMoney(p.lineas.reduce((s, l) => s + f(l), 0))}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      <div className="mt-14 flex break-inside-avoid gap-12 text-xs">
        <p className="w-60 border-t border-black pt-1">{tt("p_preparado")}</p>
        <p className="w-60 border-t border-black pt-1">{tt("p_aprobado")}</p>
      </div>
    </div>
  );
}
