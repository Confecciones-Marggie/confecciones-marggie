"use client";

import * as React from "react";
import toast from "react-hot-toast";

import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field } from "@/components/shared/field";
import { FormSection } from "@/components/shared/form-section";
import { useDiscardGuard, useFormBaseline } from "@/components/shared/discard-guard";
import { useFormErrors } from "@/lib/ui/use-form-errors";
import { ICON } from "@/lib/ui/concepts";
import { useLang } from "@/context/language-context";
import { t, strings } from "@/lib/i18n";
import { BANCOS, FORMAS_PAGO, TIPOS_CUENTA, cedulaSinGuiones, centsToInput, normalizeCuenta, parseMoneyToCents, type FormaPago } from "@/lib/personal";
import type { Empleado, EmpleadoPago, PagoInput } from "@/types/personal";
import { savePagoAction } from "../actions";
import { formaPagoLabel, tipoCuentaLabel } from "../labels";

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
  const [form, setForm] = React.useState<PagoInput>({ formaPago: "hora", tarifaHora: "", sueldoMensual: "", banco: "", tipoCuenta: "", numeroCuenta: "", idBeneficiario: "" });
  const [submitting, setSubmitting] = React.useState(false);
  const { error, validate, clear, reset } = useFormErrors<"tarifa" | "sueldo" | "cuenta">();
  const { isDirty, markSeeded } = useFormBaseline(() => JSON.stringify(form));
  const close = React.useCallback(() => onOpenChange(false), [onOpenChange]);
  const { requestClose, dialog: discardDialog } = useDiscardGuard(isDirty, close);

  /* eslint-disable react-hooks/set-state-in-effect -- reset al abrir. */
  React.useEffect(() => {
    if (!open) return;
    setForm({
      formaPago: pago?.formaPago ?? (empleado.frecuencia === "quincenal" ? "fijo" : "hora"),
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

  const set = <K extends keyof PagoInput>(key: K, value: PagoInput[K]) => setForm((f) => ({ ...f, [key]: value }));
  // Un banco que no está en la lista (dato viejo) se sigue ofreciendo.
  const bancos: string[] = form.banco && !(BANCOS as readonly string[]).includes(form.banco) ? [form.banco, ...BANCOS] : [...BANCOS];

  async function onSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    if (
      !validate([
        ["tarifa", form.formaPago === "hora" && !parseMoneyToCents(form.tarifaHora), tt("v_tarifa")],
        ["sueldo", form.formaPago === "fijo" && !parseMoneyToCents(form.sueldoMensual), tt("v_sueldo")],
        ["cuenta", !!form.numeroCuenta.trim() && !normalizeCuenta(form.numeroCuenta), tt("v_cuenta")],
      ])
    )
      return;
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
          <FormSection icon={ICON.salary} title={tt("sec_pay")}>
            <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
              <Field label={tt("f_forma_pago")} required>
                <Select value={form.formaPago} onValueChange={(v) => set("formaPago", v as FormaPago)}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {FORMAS_PAGO.map((f) => (
                      <SelectItem key={f} value={f}>
                        {formaPagoLabel(lang, f)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              {form.formaPago === "hora" ? (
                <Field label={tt("f_tarifa")} required error={error("tarifa")}>
                  <MoneyInput value={form.tarifaHora} onValueChange={(v) => { set("tarifaHora", v); clear("tarifa"); }} />
                </Field>
              ) : (
                <Field label={tt("f_sueldo")} required error={error("sueldo")}>
                  <MoneyInput value={form.sueldoMensual} onValueChange={(v) => { set("sueldoMensual", v); clear("sueldo"); }} />
                </Field>
              )}
            </div>
          </FormSection>

          <FormSection icon={ICON.bank} title={tt("f_banco")}>
            <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
              <Field label={tt("f_banco")} icon={ICON.bank}>
                <Select value={form.banco || undefined} onValueChange={(v) => set("banco", v)}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={tt("choose")} />
                  </SelectTrigger>
                  <SelectContent>
                    {bancos.map((b) => (
                      <SelectItem key={b} value={b}>
                        {b}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label={tt("f_tipo_cuenta")}>
                <Select value={form.tipoCuenta || undefined} onValueChange={(v) => set("tipoCuenta", v as PagoInput["tipoCuenta"])}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={tt("choose")} />
                  </SelectTrigger>
                  <SelectContent>
                    {TIPOS_CUENTA.map((c) => (
                      <SelectItem key={c} value={c}>
                        {tipoCuentaLabel(lang, c)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label={tt("f_cuenta")} icon={ICON.unit} error={error("cuenta")}>
                <Input inputMode="numeric" autoComplete="off" value={form.numeroCuenta} onChange={(ev) => { set("numeroCuenta", ev.target.value); clear("cuenta"); }} />
              </Field>
              <Field label={tt("f_beneficiario")} icon={ICON.idDoc} hint={tt("f_beneficiario_hint")}>
                <Input autoComplete="off" value={form.idBeneficiario} onChange={(ev) => set("idBeneficiario", ev.target.value)} placeholder={cedulaSinGuiones(empleado.cedula)} />
              </Field>
            </div>
          </FormSection>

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
