import { filasComprobante, periodoComprobante, type FilaComprobante } from "@/lib/comprobante";
import { formatDateCompact } from "@/lib/format";
import { strings } from "@/lib/i18n";
import { formatMoney } from "@/lib/personal";
import type { Linea, PlanillaDetalle } from "@/services/planilla";

const s = strings.planilla;

function Fila({ fila: [label, cents], className = "" }: { fila: FilaComprobante; className?: string }) {
  return (
    <p className={`flex justify-between gap-3 ${className}`}>
      <span>{label}</span>
      <span className="tabular-nums">{formatMoney(cents)}</span>
    </p>
  );
}

/** Los comprobantes en papel, dos por fila para cortar. Solo existe al imprimir; en español, como el del correo. */
export function ComprobantesImpresion({ planilla: p, lineas }: { planilla: PlanillaDetalle; lineas: Linea[] }) {
  return (
    <div className="hidden grid-cols-2 text-[10px] leading-snug text-black print:grid">
      {lineas.map((l) => {
        const { gana, descuenta } = filasComprobante(p.tipo, l);
        return (
          <section key={l.id} className="break-inside-avoid border border-dashed border-black/40 p-3">
            <p className="text-xs font-semibold">Confecciones Marggie</p>
            <p>
              {s.c_title.es} · {s[`tipo_${p.tipo}`].es}
            </p>
            <p className="mt-1.5 text-xs font-semibold">{l.nombre}</p>
            <p>
              {l.numero != null && `#${l.numero} · `}
              {l.cedula}
            </p>
            <p className="mb-1.5">
              {periodoComprobante(p)} · {s.pago.es} {formatDateCompact("es", p.fechaPago)}
            </p>
            {gana.map((f, i) => (
              <Fila key={i} fila={f} />
            ))}
            <Fila fila={[s.col_bruto.es, l.brutoCents]} className="mb-1 border-t border-black/30 font-semibold" />
            {descuenta.map(([label, cents], i) => (
              <Fila key={i} fila={[label, -cents]} />
            ))}
            <Fila fila={[s.c_neto.es, l.netoCents]} className="mt-1 border-t border-black pt-0.5 text-xs font-semibold" />
          </section>
        );
      })}
    </div>
  );
}
