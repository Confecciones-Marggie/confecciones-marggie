"use client";

import * as React from "react";
import toast from "react-hot-toast";

import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useDiscardGuard, useFormBaseline } from "@/components/shared/discard-guard";
import { useFormErrors } from "@/lib/ui/use-form-errors";
import { useLang } from "@/context/language-context";
import { t, strings } from "@/lib/i18n";
import { centsToInput } from "@/lib/personal";
import type { Empleado, EmpleadoPago, PagoInput } from "@/types/personal";
import { savePagoAction } from "../actions";
import { PAGO_VACIO, PagoFields, reglasPago, type PagoKey } from "../pago-fields";

/**
 * El dinero de una persona (solo Planilla): por hora (tarifa) o sueldo fijo
 * (mensual), y la cuenta a la que va el ACH. Quincenales y administración
 * suelen ser sueldo fijo; el taller, por hora.
 */
export function PagoDialog({
  empleado,
  pago,
  open,
  onOpenChange,
}: {
  empleado: Empleado;
  pago: EmpleadoPago | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { lang } = useLang();
  const tt = (k: keyof typeof strings.personal) => t(lang, strings.personal[k]);
  const [form, setForm] = React.useState<PagoInput>(PAGO_VACIO);
  const [submitting, setSubmitting] = React.useState(false);
  const { error, validate, clear, reset } = useFormErrors<PagoKey>();
  const { isDirty, markSeeded } = useFormBaseline(() => JSON.stringify(form));
  const close = React.useCallback(() => onOpenChange(false), [onOpenChange]);
  const { requestClose, dialog: discardDialog } = useDiscardGuard(isDirty, close);

  /* eslint-disable react-hooks/set-state-in-effect -- reset al abrir. */
  React.useEffect(() => {
    if (!open) return;
    setForm({
      formaPago: pago?.formaPago ?? (empleado.frecuencia === "semanal" ? "hora" : "fijo"),
      tarifaHora: centsToInput(pago?.tarifaHoraCents),
      sueldoMensual: centsToInput(pago?.sueldoMensualCents),
      banco: pago?.banco ?? "",
      tipoCuenta: pago?.tipoCuenta ?? "",
      numeroCuenta: pago?.numeroCuenta ?? "",
      idBeneficiario: pago?.idBeneficiario ?? "",
    });
    reset();
    setSubmitting(false);
    markSeeded();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo al abrir.
  }, [open, pago, empleado]);
  /* eslint-enable react-hooks/set-state-in-effect */


  async function onSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    if (!validate(reglasPago(form, tt))) return;
    setSubmitting(true);
    const res = await savePagoAction(empleado.id, form);
    if (!res.ok) {
      toast.error(res.error);
      setSubmitting(false);
      return;
    }
    toast.success(tt("saved"));
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && void requestClose()}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto" onOpenAutoFocus={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>
            {tt("dlg_pay")} {empleado.nombre} {empleado.apellido}
          </DialogTitle>
          <DialogDescription>{tt("dlg_pay_desc")}</DialogDescription>
        </DialogHeader>

        <form className="flex flex-col gap-6" onSubmit={onSubmit} noValidate>
          <PagoFields form={form} setForm={setForm} error={error} clear={clear} cedula={empleado.cedula} />

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => void requestClose()} disabled={submitting}>
              {tt("cancel")}
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? tt("saving") : tt("save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
      {discardDialog}
    </Dialog>
  );
}
