"use client";

import * as React from "react";
import { FileUp } from "lucide-react";
import toast from "react-hot-toast";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FormSection } from "@/components/shared/form-section";
import { useLang } from "@/context/language-context";
import { formatDateCompact, weekdayName } from "@/lib/format";
import { t, strings } from "@/lib/i18n";
import { horaTexto, leerHoja } from "@/lib/ponchadas";
import { ICON } from "@/lib/ui/concepts";
import type { ResumenPonchadas } from "@/services/planilla";
import { importarPonchadasAction, usarHorasRelojAction } from "../actions";

/**
 * «Cargar ponchadas»: el archivo que se baja del reloj (Excel) se lee aquí en
 * el navegador y al servidor van solo las ponchadas; él calcula las horas.
 */
export function ImportarPonchadas({ planillaId, disabled }: { planillaId: string; disabled?: boolean }) {
  const { lang } = useLang();
  const tt = (k: keyof typeof strings.planilla) => t(lang, strings.planilla[k]);
  const input = React.useRef<HTMLInputElement>(null);
  const [busy, setBusy] = React.useState(false);
  const [resumen, setResumen] = React.useState<(ResumenPonchadas & { ilegibles: number }) | null>(null);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    try {
      const { readSheet } = await import("read-excel-file/browser");
      const { ponchadas, ilegibles } = leerHoja((await readSheet(file)) as unknown[][]);
      const res = await importarPonchadasAction(planillaId, ponchadas);
      if (res.ok) setResumen({ ...res.resumen, ilegibles });
      else toast.error(res.error);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  async function usarReloj(x: ResumenPonchadas["respetadas"][number]) {
    setBusy(true);
    const res = await usarHorasRelojAction(planillaId, x.lineaId, x.reloj);
    setBusy(false);
    if (!res.ok) return void toast.error(res.error);
    setResumen((v) => v && { ...v, respetadas: v.respetadas.filter((y) => y.lineaId !== x.lineaId) });
    toast.success(tt("saved"));
  }

  const r = resumen;
  return (
    <>
      <input ref={input} type="file" accept=".xls,.xlsx" className="hidden" onChange={(e) => void onFile(e.target.files?.[0])} />
      <Button size="sm" variant="outline" disabled={disabled || busy} onClick={() => input.current?.click()}>
        <FileUp className="size-3.5" />
        {busy ? tt("importing") : tt("import")}
      </Button>

      <Dialog open={r != null} onOpenChange={(o) => !o && setResumen(null)}>
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{tt("import_title")}</DialogTitle>
            <DialogDescription>{tt("import_desc")}</DialogDescription>
          </DialogHeader>
          {r && (
            <div className="flex flex-col gap-6 text-sm">
              <ul className="flex flex-col gap-0.5">
                <li>
                  <span className="font-medium tabular-nums">{r.actualizadas}</span> {tt("import_updated")}
                </li>
                {r.fueraDelPeriodo > 0 && (
                  <li className="text-muted-foreground">
                    {r.fueraDelPeriodo} {tt("import_outside")}
                  </li>
                )}
                {r.ilegibles > 0 && (
                  <li className="text-destructive">
                    {r.ilegibles} {tt("import_unreadable")}
                  </li>
                )}
              </ul>

              {r.cambios.length > 0 && (
                <FormSection icon={ICON.holiday} title={tt("import_cambios")} note={tt("import_cambios_hint")}>
                  <ul className="flex flex-col gap-0.5">
                    {r.cambios.map((x) => (
                      <li key={x.nombre + x.fecha}>
                        {x.nombre}, {formatDateCompact(lang, x.fecha)}: <span className="font-medium tabular-nums">{x.personas}</span> {tt("personas")}
                      </li>
                    ))}
                  </ul>
                </FormSection>
              )}

              {r.respetadas.length > 0 && (
                <FormSection icon={ICON.notes} title={`${tt("import_respetadas")} (${r.respetadas.length})`} note={tt("import_respetadas_hint")}>
                  <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border">
                    {r.respetadas.map((x) => (
                      <li key={x.lineaId} className="flex items-center justify-between gap-3 px-3 py-2">
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{x.nombre}</span>
                          <span className="block text-xs text-muted-foreground tabular-nums">
                            {tt("import_a_mano")}: {x.horas} {tt("horas")} · {tt("import_reloj")}: {x.reloj} {tt("horas")}
                          </span>
                        </span>
                        <Button size="sm" variant="outline" disabled={busy} onClick={() => void usarReloj(x)}>
                          {tt("import_usar_reloj")}
                        </Button>
                      </li>
                    ))}
                  </ul>
                </FormSection>
              )}

              {r.revisar.length > 0 && (
                <FormSection icon={ICON.schedule} title={`${tt("import_revisar")} (${r.revisar.length})`}>
                  <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border">
                    {r.revisar.map((d, i) => (
                      <li key={i} className="flex flex-col gap-1 px-3 py-2">
                        <span className="flex justify-between gap-3">
                          <span className="min-w-0 truncate font-medium">{d.nombre}</span>
                          <span className="shrink-0 tabular-nums">
                            {d.horas} {tt("horas")}
                          </span>
                        </span>
                        <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-muted-foreground">
                          <span>
                            {weekdayName(lang, d.fecha)} {formatDateCompact(lang, d.fecha)} · {d.entrada === d.salida ? horaTexto(d.entrada) : `${horaTexto(d.entrada)}–${horaTexto(d.salida)}`}
                          </span>
                          <Badge variant="warning" className="font-normal">
                            {tt(`m_${d.motivo}`)}
                          </Badge>
                        </span>
                      </li>
                    ))}
                  </ul>
                </FormSection>
              )}

              {r.sinFicha.length > 0 && (
                <FormSection icon={ICON.unit} title={`${tt("import_sin_ficha")} (${r.sinFicha.length})`} note={tt("import_sin_ficha_hint")}>
                  <ul className="flex flex-col gap-0.5">
                    {r.sinFicha.map((x) => (
                      <li key={x.numero}>
                        <span className="text-muted-foreground tabular-nums">#{x.numero}</span> {x.nombre}
                      </li>
                    ))}
                  </ul>
                </FormSection>
              )}

              {r.sinPonchadas.length > 0 && (
                <FormSection icon={ICON.staff} title={`${tt("import_sin_ponchadas")} (${r.sinPonchadas.length})`}>
                  <ul className="flex flex-col gap-0.5">
                    {r.sinPonchadas.map((n) => (
                      <li key={n}>{n}</li>
                    ))}
                  </ul>
                </FormSection>
              )}
            </div>
          )}
          <DialogFooter>
            <Button onClick={() => setResumen(null)}>{tt("ok")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
