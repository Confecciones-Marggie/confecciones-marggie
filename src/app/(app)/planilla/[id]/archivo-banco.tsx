"use client";

import * as React from "react";
import { Download } from "lucide-react";
import toast from "react-hot-toast";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FormSection } from "@/components/shared/form-section";
import { useLang } from "@/context/language-context";
import { celdasAch, type filasAch } from "@/lib/banco";
import { t, strings } from "@/lib/i18n";
import { formatMoney } from "@/lib/personal";
import { ICON } from "@/lib/ui/concepts";
import { archivoBancoAction } from "../actions";

/** «Archivo del banco»: baja el Excel de pago masivo y dice quién quedó fuera. */
export function ArchivoBanco({ planillaId, archivo }: { planillaId: string; archivo: string }) {
  const { lang } = useLang();
  const tt = (k: keyof typeof strings.planilla) => t(lang, strings.planilla[k]);
  const [busy, setBusy] = React.useState(false);
  const [r, setR] = React.useState<ReturnType<typeof filasAch> | null>(null);

  async function bajar() {
    setBusy(true);
    try {
      const res = await archivoBancoAction(planillaId);
      if (!res.ok) return void toast.error(res.error);
      if (res.filas.length > 0) {
        const { default: writeExcelFile } = await import("write-excel-file/browser");
        await writeExcelFile(celdasAch(res.filas), { sheet: "TR_ACH" }).toFile(archivo);
      }
      setR(res);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button size="sm" disabled={busy} onClick={() => void bajar()}>
        <Download className="size-3.5" />
        {busy ? tt("bank_busy") : tt("bank")}
      </Button>
      <Dialog open={r != null} onOpenChange={(o) => !o && setR(null)}>
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{tt("bank")}</DialogTitle>
            <DialogDescription>{r?.filas.length ? tt("bank_desc") : tt("bank_none")}</DialogDescription>
          </DialogHeader>
          {r && (
            <div className="flex flex-col gap-6 text-sm">
              <p>
                <span className="font-medium tabular-nums">{r.filas.length}</span> {tt("bank_pagos")} ·{" "}
                <span className="font-medium tabular-nums">{formatMoney(r.filas.reduce((s, f) => s + f.montoCents, 0))}</span>
              </p>
              {r.fuera.length > 0 && (
                <FormSection icon={ICON.bank} title={`${tt("bank_fuera")} (${r.fuera.length})`} note={tt("bank_fuera_hint")}>
                  <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border">
                    {r.fuera.map((f, i) => (
                      <li key={i} className="flex flex-wrap justify-between gap-x-3 px-3 py-2">
                        <span className="font-medium">{f.nombre}</span>
                        <span className="text-muted-foreground tabular-nums">
                          {tt(`b_${f.motivo}`)} · {formatMoney(f.montoCents)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </FormSection>
              )}
            </div>
          )}
          <DialogFooter>
            <Button onClick={() => setR(null)}>{tt("ok")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
