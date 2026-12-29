"use client";

import * as React from "react";

import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field } from "@/components/shared/field";
import { FormSection } from "@/components/shared/form-section";
import { ICON } from "@/lib/ui/concepts";
import { useLang } from "@/context/language-context";
import { t, strings } from "@/lib/i18n";
import { BANCOS, FORMAS_PAGO, TIPOS_CUENTA, cedulaSinGuiones, normalizeCuenta, parseMoneyToCents, type FormaPago } from "@/lib/personal";
import type { CuentaInput, PagoInput } from "@/types/personal";
import { formaPagoLabel, tipoCuentaLabel } from "./labels";

export type PagoKey = "tarifa" | "sueldo" | "cuenta" | "banco";
type Errores = { error: (key: PagoKey) => string | undefined; clear: (key: PagoKey) => void };

export const PAGO_VACIO: PagoInput = { formaPago: "hora", tarifaHora: "", sueldoMensual: "", banco: "", tipoCuenta: "", numeroCuenta: "", idBeneficiario: "" };

/** Las reglas del pago, para `validate` (el servidor exige lo mismo). */
export const reglasPago = (form: PagoInput, tt: (k: "v_tarifa" | "v_sueldo" | "v_cuenta") => string) =>
  [
    ["tarifa", form.formaPago === "hora" && !parseMoneyToCents(form.tarifaHora), tt("v_tarifa")],
    ["sueldo", form.formaPago === "fijo" && !parseMoneyToCents(form.sueldoMensual), tt("v_sueldo")],
    ["cuenta", !!form.numeroCuenta.trim() && !normalizeCuenta(form.numeroCuenta), tt("v_cuenta")],
  ] as const;

/** Banco, tipo y número: también los llena la persona en /ingreso. */
export function CuentaFields({ form, patch, error, clear }: { form: CuentaInput; patch: (cambio: Partial<CuentaInput>) => void } & Errores) {
  const { lang } = useLang();
  const tt = (k: keyof typeof strings.personal) => t(lang, strings.personal[k]);
  // Un banco que no está en la lista (dato viejo) se sigue ofreciendo.
  const bancos: string[] = form.banco && !(BANCOS as readonly string[]).includes(form.banco) ? [form.banco, ...BANCOS] : [...BANCOS];
  return (
    <>
      <Field label={tt("f_banco")} icon={ICON.bank} error={error("banco")}>
        <Select value={form.banco || undefined} onValueChange={(v) => { patch({ banco: v }); clear("banco"); }}>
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
        <Select value={form.tipoCuenta || undefined} onValueChange={(v) => { patch({ tipoCuenta: v as CuentaInput["tipoCuenta"] }); clear("banco"); }}>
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
        <Input inputMode="numeric" autoComplete="off" value={form.numeroCuenta} onChange={(ev) => { patch({ numeroCuenta: ev.target.value }); clear("cuenta"); }} />
      </Field>
    </>
  );
}

/** Cuánto se le paga y a qué cuenta: en su ficha y al aprobar una solicitud. */
export function PagoFields({ form, setForm, error, clear, cedula }: { form: PagoInput; setForm: React.Dispatch<React.SetStateAction<PagoInput>>; cedula: string } & Errores) {
  const { lang } = useLang();
  const tt = (k: keyof typeof strings.personal) => t(lang, strings.personal[k]);
  const set = <K extends keyof PagoInput>(key: K, value: PagoInput[K]) => setForm((f) => ({ ...f, [key]: value }));
  return (
    <>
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
          <CuentaFields form={form} patch={(c) => setForm((f) => ({ ...f, ...c }))} error={error} clear={clear} />
          <Field label={tt("f_beneficiario")} icon={ICON.idDoc} hint={tt("f_beneficiario_hint")}>
            <Input autoComplete="off" value={form.idBeneficiario} onChange={(ev) => set("idBeneficiario", ev.target.value)} placeholder={cedulaSinGuiones(cedula)} />
          </Field>
        </div>
      </FormSection>
    </>
  );
}
