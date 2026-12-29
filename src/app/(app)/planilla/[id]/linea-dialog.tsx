"use client";

import * as React from "react";
import { Printer } from "lucide-react";
import toast from "react-hot-toast";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/shared/field";
import { FormSection } from "@/components/shared/form-section";
import { useDiscardGuard, useFormBaseline } from "@/components/shared/discard-guard";
import { useLang } from "@/context/language-context";
import { llevaComprobante } from "@/lib/comprobante";
import { t, strings } from "@/lib/i18n";
import { centsToInput, formatMoney, parseMoneyToCents } from "@/lib/personal";
import { ICON } from "@/lib/ui/concepts";
import { useFormErrors } from "@/lib/ui/use-form-errors";
import type { Linea } from "@/services/planilla";
import { updateLineaAction } from "../actions";

/** "-12.50" → -1250; "" → 0; inválido → null. */
function parseAjuste(raw: string): number | null {
  const s = raw.trim();
  if (!s) return 0;
  const neg = s.startsWith("-") || s.startsWith("−");
  const cents = parseMoneyToCents(neg ? s.slice(1) : s);
  return cents == null ? null : neg ? -cents : cents;
}

const num = (raw: string, max: number) => {
  const n = Number(raw.trim().replace(",", "."));
  return raw.trim() !== "" && Number.isFinite(n) && n >= 0 && n <= max ? n : null;
};

/**
 * Una persona en un pago: horas (por hora) o días sin justificar (sueldo
 * fijo), un ajuste con su motivo, y cómo sale el neto. Cerrada, solo se ve.
 */
export function LineaDialog({ planillaId, linea, readOnly, onOpenChange, onImprimir }: { planillaId: string; linea: Linea | null; readOnly: boolean; onOpenChange: (o: boolean) => void; onImprimir: (l: Linea) => void }) {
  const { lang } = useLang();
  const tt = (k: keyof typeof strings.planilla) => t(lang, strings.planilla[k]);
  const open = linea != null;
  const [form, setForm] = React.useState({ horas: "", dias: "", ajuste: "", motivo: "" });
  const [submitting, setSubmitting] = React.useState(false);
  const { error, validate, clear, reset } = useFormErrors<"horas" | "dias" | "ajuste" | "motivo">();
  const { isDirty, markSeeded } = useFormBaseline(() => JSON.stringify(form));
  const close = React.useCallback(() => onOpenChange(false), [onOpenChange]);
  const { requestClose, dialog: discardDialog } = useDiscardGuard(isDirty, close);

  /* eslint-disable react-hooks/set-state-in-effect -- reset al abrir. */
  React.useEffect(() => {
    if (!linea) return;
    setForm({
      horas: String(linea.horas),
      dias: String(linea.diasDescontados),
      ajuste: linea.ajusteCents ? `${linea.ajusteCents < 0 ? "-" : ""}${centsToInput(Math.abs(linea.ajusteCents))}` : "",
      motivo: linea.ajusteMotivo ?? "",
    });
    reset();
    setSubmitting(false);
    markSeeded();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo al abrir.
  }, [linea]);
  /* eslint-enable react-hooks/set-state-in-effect */

  if (!linea) return null;
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const porHora = linea.formaPago === "hora";

  async function onSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    if (!linea) return;
    const horas = porHora ? num(form.horas, 200) : 0;
    const dias = porHora ? 0 : num(form.dias || "0", 31);
    const ajuste = parseAjuste(form.ajuste);
    if (
      !validate([
        ["horas", horas == null, tt("v_horas")],
        ["dias", dias == null, tt("v_dias")],
        ["ajuste", ajuste == null, tt("f_ajuste_hint")],
        ["motivo", !!ajuste && !form.motivo.trim(), tt("v_motivo")],
      ])
    )
      return;
    setSubmitting(true);
    const res = await updateLineaAction(planillaId, linea.id, { horas: horas!, diasDescontados: dias!, ajusteCents: ajuste!, ajusteMotivo: form.motivo });
    if (!res.ok) {
      toast.error(res.error);
      setSubmitting(false);
      return;
    }
    toast.success(tt("saved"));
    onOpenChange(false);
  }

  const rows: [string, number][] = [
    [tt("col_bruto"), linea.brutoCents],
    ...(linea.vinculo === "planilla"
      ? ([
          [tt("css"), -linea.cssCents],
          [tt("se"), -linea.seCents],
          ...(linea.isrCents ? [[tt("isr"), -linea.isrCents] as [string, number]] : []),
        ] as [string, number][])
      : []),
    ...linea.descuentos.map(
      (d) => [
        [d.acreedor ?? tt(`d_${d.tipo}`), d.atrasadoCents && `${tt("d_atrasado")} ${formatMoney(d.atrasadoCents)}`, d.motivo && `${tt(d.motivo === "quinta_semana" ? "d_quinta" : "no_alcanzo")} (${formatMoney(d.debidoCents)})`].filter(Boolean).join(" · "),
        -d.montoCents,
      ] as [string, number]
    ),
  ];

  return (
    <Dialog open={open} onOpenChange={(o) => !o && void requestClose()}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto" onOpenAutoFocus={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>{linea.nombre}</DialogTitle>
          <DialogDescription>{readOnly ? tt("readonly") : linea.cedula}</DialogDescription>
        </DialogHeader>

        <form className="flex flex-col gap-6" onSubmit={onSubmit} noValidate>
          {!readOnly && (
            <FormSection icon={ICON.schedule} title={tt("col_horas")}>
              <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
                {porHora ? (
                  <Field label={tt("f_horas")} required error={error("horas")} icon={ICON.schedule}>
                    <Input inputMode="decimal" autoComplete="off" value={form.horas} onChange={(e) => { set("horas", e.target.value); clear("horas"); }} />
                  </Field>
                ) : (
                  <Field label={tt("f_dias")} hint={tt("f_dias_hint")} error={error("dias")} icon={ICON.date}>
                    <Input inputMode="decimal" autoComplete="off" value={form.dias} onChange={(e) => { set("dias", e.target.value); clear("dias"); }} />
                  </Field>
                )}
                <Field label={tt("f_ajuste")} icon={ICON.salary} hint={tt("f_ajuste_hint")} error={error("ajuste")}>
                  <Input inputMode="decimal" autoComplete="off" placeholder="0.00" value={form.ajuste} onChange={(e) => { set("ajuste", e.target.value); clear("ajuste"); }} />
                </Field>
              </div>
              {parseAjuste(form.ajuste) ? (
                <Field label={tt("f_motivo")} required error={error("motivo")}>
                  <Input autoComplete="off" maxLength={300} value={form.motivo} onChange={(e) => { set("motivo", e.target.value); clear("motivo"); }} />
                </Field>
              ) : null}
            </FormSection>
          )}

          <FormSection icon={ICON.payroll} title={tt("sec_detalle")}>
            <dl className="flex flex-col gap-1 text-sm">
              {rows.map(([label, cents], i) => (
                <div key={i} className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="tabular-nums">{formatMoney(cents)}</dd>
                </div>
              ))}
              <div className="mt-1 flex justify-between gap-4 border-t border-border pt-2 font-semibold">
                <dt>{tt("col_neto")}</dt>
                <dd className="tabular-nums">{formatMoney(linea.netoCents)}</dd>
              </div>
            </dl>
          </FormSection>

          {readOnly && llevaComprobante(linea) && (
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onImprimir(linea)}>
                <Printer className="size-3.5" />
                {tt("c_print_uno")}
              </Button>
            </DialogFooter>
          )}
          {!readOnly && (
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => void requestClose()} disabled={submitting}>
                {tt("cancel")}
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? tt("saving") : tt("save")}
              </Button>
            </DialogFooter>
          )}
        </form>
      </DialogContent>
      {discardDialog}
    </Dialog>
  );
}
