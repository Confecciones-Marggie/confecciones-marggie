"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Plus } from "lucide-react";
import toast from "react-hot-toast";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field } from "@/components/shared/field";
import { ADD_BUTTON_CLASS, AddLabel, EmptyState, PAGE_CLASS, PageHeader } from "@/components/shared/page-header";
import { RowIcon } from "@/components/shared/row-icon";
import { useLang } from "@/context/language-context";
import { formatDateCompact, hoyPanama } from "@/lib/format";
import { t, strings } from "@/lib/i18n";
import { formatMoney } from "@/lib/personal";
import { TIPOS_PLANILLA, periodoDe, type TipoPlanilla } from "@/lib/planilla";
import { ICON } from "@/lib/ui/concepts";
import { useFormErrors } from "@/lib/ui/use-form-errors";
import type { PlanillaResumen } from "@/services/planilla";
import { crearPlanillaAction } from "./actions";
import { periodoLabel, tipoLabel } from "./labels";

/** La lista de pagos, el más reciente arriba. Cada fila abre su detalle. */
export function PlanillaListClient({ planillas, feriadosPorRevisar, feriadosSinMarcar }: { planillas: PlanillaResumen[]; feriadosPorRevisar: number; feriadosSinMarcar: number }) {
  const { lang } = useLang();
  const tt = (k: keyof typeof strings.planilla) => t(lang, strings.planilla[k]);
  const [adding, setAdding] = React.useState(false);

  return (
    <div className={PAGE_CLASS}>
      <PageHeader
        title={tt("title")}
        subtitle={tt("subtitle")}
        action={
          <Button size="sm" className={ADD_BUTTON_CLASS} onClick={() => setAdding(true)} aria-label={tt("add")}>
            <Plus className="size-4" />
            <AddLabel>{tt("add")}</AddLabel>
          </Button>
        }
      />

      {feriadosSinMarcar > 0 && (
        <Badge asChild variant="warning" className="self-start">
          <Link href="/settings/feriados">
            <ICON.people />
            {tt("feriados_sin_marcar")}: {feriadosSinMarcar}
          </Link>
        </Badge>
      )}
      {feriadosPorRevisar > 0 && (
        <Badge asChild variant="warning" className="self-start">
          <Link href="/settings/feriados">
            <ICON.holiday />
            {tt("feriados_revisar")}: {feriadosPorRevisar}
          </Link>
        </Badge>
      )}

      {planillas.length === 0 ? (
        <EmptyState size="page" icon={ICON.payroll}>
          {tt("empty")}
        </EmptyState>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
          {planillas.map((p) => (
            <li key={p.id}>
              <Link href={`/planilla/${p.id}`} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/40">
                <RowIcon icon={p.estado === "cerrada" ? Lock : ICON.payroll} tone={p.estado === "cerrada" ? "success" : "warning"} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 text-sm font-medium text-foreground">
                    {tipoLabel(lang, p.tipo)}
                    <Badge variant={p.estado === "cerrada" ? "success" : "warning"} className="font-normal">
                      {tt(p.estado)}
                    </Badge>
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    <span className="whitespace-nowrap">{periodoLabel(lang, p)}</span> · <span className="whitespace-nowrap">{tt("pago")} {formatDateCompact(lang, p.fechaPago)}</span>
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block text-sm font-medium text-foreground tabular-nums">{formatMoney(p.netoCents)}</span>
                  <span className="block text-xs text-muted-foreground">
                    {p.personas} {tt("personas")}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <NuevaPlanillaDialog open={adding} onOpenChange={setAdding} />
    </div>
  );
}

function NuevaPlanillaDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { lang } = useLang();
  const tt = (k: keyof typeof strings.planilla) => t(lang, strings.planilla[k]);
  const router = useRouter();
  const [tipo, setTipo] = React.useState<TipoPlanilla>("semanal");
  const [fecha, setFecha] = React.useState(hoyPanama);
  const [submitting, setSubmitting] = React.useState(false);
  const { error, validate, clear } = useFormErrors<"fecha">();

  async function onSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    if (!validate([["fecha", !fecha, tt("f_fecha")]])) return;
    setSubmitting(true);
    const res = await crearPlanillaAction(tipo, fecha);
    setSubmitting(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    onOpenChange(false);
    router.push(`/planilla/${res.id}`);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" onOpenAutoFocus={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>{tt("add")}</DialogTitle>
          <DialogDescription>{tt("dlg_new_desc")}</DialogDescription>
        </DialogHeader>
        <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
          <Field label={tt("f_tipo")} required icon={ICON.payroll}>
            <Select value={tipo} onValueChange={(v) => setTipo(v as TipoPlanilla)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TIPOS_PLANILLA.map((x) => (
                  <SelectItem key={x} value={x}>
                    {tipoLabel(lang, x)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label={tt("f_fecha")} required hint={fecha ? `${tt("f_periodo")}: ${periodoLabel(lang, periodoDe(tipo, fecha))}` : tt("f_fecha_hint")} error={error("fecha")} icon={ICON.date}>
            <Input type="date" value={fecha} onChange={(e) => { setFecha(e.target.value); clear("fecha"); }} />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
              {tt("cancel")}
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? tt("creating") : tt("create")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
