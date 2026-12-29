"use client";

import * as React from "react";

import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useLang } from "@/context/language-context";
import { avance, estaTerminado, type Descuento } from "@/lib/descuentos";
import { formatDateCompact, hoyPanama } from "@/lib/format";
import { t, strings } from "@/lib/i18n";
import { formatMoney } from "@/lib/personal";
import { cn } from "@/lib/utils";
import { DescuentoDialog } from "./descuento-dialog";

/** Las filas de descuentos (la lista general y la ficha). Tocar una la abre para editarla. */
export function DescuentosLista({ descuentos, conPersona = false, className }: { descuentos: Descuento[]; conPersona?: boolean; className?: string }) {
  const { lang } = useLang();
  const tt = (k: keyof typeof strings.descuentos) => t(lang, strings.descuentos[k]);
  const [editing, setEditing] = React.useState<Descuento | null>(null);
  const hoy = hoyPanama();

  return (
    <>
      <ul className="divide-y divide-border">
        {descuentos.map((d) => {
          const terminado = estaTerminado(d, hoy);
          const que = [t(lang, strings.planilla[`d_${d.tipo}`]), d.acreedor].filter((x, i, a) => x && a.indexOf(x) === i).join(" · ");
          const detalle = [
            conPersona && que,
            d.desde && d.desde > hoy && `${tt("desde")} ${formatDateCompact(lang, d.desde)}`,
            !terminado && d.terminadoEl && `${tt("hasta")} ${formatDateCompact(lang, d.terminadoEl)}`,
            d.descontadoCents > 0 && `${tt("descontado")} ${formatMoney(d.descontadoCents)}`,
          ].filter(Boolean);
          const pct = terminado ? null : avance(d);
          const proxima = d.porVenir[0];
          const ultima = d.porVenir[d.porVenir.length - 1];
          const calculado = d.porVenir.reduce((s, c) => s + c.montoCents, 0) === d.saldoCents;
          return (
            <li key={d.id}>
              <button
                type="button"
                onClick={() => setEditing(d)}
                className={cn("flex w-full items-center gap-4 py-3 text-left transition-colors hover:bg-muted/40", terminado && "opacity-60", className)}
              >
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium text-foreground">
                    {conPersona ? d.empleadoNombre : que}
                    {terminado && (
                      <Badge variant="outline" className="font-normal">
                        {tt("terminado")}
                        {d.terminadoEl && ` ${formatDateCompact(lang, d.terminadoEl)}`}
                      </Badge>
                    )}
                    {!terminado && d.pendienteCents > 0 && (
                      <Badge variant="destructive" className="font-normal">
                        {tt("f_pendiente")} {formatMoney(d.pendienteCents)}
                      </Badge>
                    )}
                  </span>
                  {detalle.length > 0 && <span className="block text-xs text-muted-foreground">{detalle.join(" · ")}</span>}
                  {pct != null && (
                    <span className="mt-1.5 block text-xs text-muted-foreground">
                      <span className="flex max-w-sm items-center gap-2">
                        <Progress value={pct} aria-label={tt("avance")} className="h-1.5" />
                        <span className="shrink-0 tabular-nums">{calculado ? `${d.pagos.length} ${tt("de")} ${d.pagos.length + d.porVenir.length}` : `${pct} %`}</span>
                      </span>
                      {proxima && (
                        <span className="mt-1 block">
                          {tt("proxima")} {formatDateCompact(lang, proxima.fechaPago)}: {formatMoney(proxima.montoCents)}
                          {calculado && ` · ${tt("termina")} ${formatDateCompact(lang, ultima.fechaPago)}`}
                        </span>
                      )}
                    </span>
                  )}
                </span>
                <span className="shrink-0 text-right">
                  <span className="block text-sm font-medium text-foreground tabular-nums">{formatMoney(d.montoCents)}</span>
                  <span className="block text-xs text-muted-foreground tabular-nums">
                    {d.saldoCents == null ? tt("por_pago") : `${tt("debe")} ${formatMoney(d.saldoCents)}`}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {editing && <DescuentoDialog descuento={editing} onClose={() => setEditing(null)} />}
    </>
  );
}
