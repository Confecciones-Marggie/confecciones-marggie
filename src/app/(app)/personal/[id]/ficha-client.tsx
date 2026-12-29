"use client";

import * as React from "react";
import { Pencil } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FormSection } from "@/components/shared/form-section";
import { EmptyState, PAGE_CLASS, PageHeader } from "@/components/shared/page-header";
import { useLang } from "@/context/language-context";
import { formatDateCompact } from "@/lib/format";
import { t, strings } from "@/lib/i18n";
import { cedulaSinGuiones, formatMoney } from "@/lib/personal";
import { ICON } from "@/lib/ui/concepts";
import type { Cargo, Empleado, EmpleadoPago } from "@/types/personal";
import { EmpleadoFormDialog } from "../empleado-form-dialog";
import { areaLabel, contratoLabel, formaPagoLabel, frecuenciaLabel, horarioHint, horarioLabel, sexoLabel, tipoCuentaLabel, vinculoLabel } from "../labels";
import { PagoDialog } from "./pago-dialog";

/** Un dato de la ficha: título chico arriba, valor abajo; vacío = «—». */
function Item({ label, children, wide = false }: { label: string; children: React.ReactNode; wide?: boolean }) {
  const empty = children == null || children === "";
  return (
    <div className={wide ? "min-[480px]:col-span-2" : undefined}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm break-words text-foreground">{empty ? "—" : children}</dd>
    </div>
  );
}

const GRID = "grid grid-cols-1 gap-x-6 gap-y-3 min-[480px]:grid-cols-2";

export function FichaClient({ empleado: e, cargos, pago, canPay }: { empleado: Empleado; cargos: Cargo[]; pago: EmpleadoPago | null; canPay: boolean }) {
  const { lang } = useLang();
  const tt = (k: keyof typeof strings.personal) => t(lang, strings.personal[k]);
  const date = (iso: string | null) => (iso ? formatDateCompact(lang, iso) : null);
  const [editing, setEditing] = React.useState(false);
  const [editingPay, setEditingPay] = React.useState(false);
  const yesNo = (v: boolean) => (v ? tt("yes") : tt("no"));

  return (
    <div className={PAGE_CLASS}>
      <PageHeader
        back={{ href: "/personal", label: tt("back") }}
        title={`${e.nombre} ${e.apellido}`}
        meta={
          <span className="flex items-center gap-1.5">
            {e.numero != null && <span className="tabular-nums">#{e.numero}</span>}
            {!e.activo && <Badge variant="outline">{tt("inactive")}</Badge>}
          </span>
        }
        action={
          <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
            <Pencil className="size-3.5" />
            {tt("edit")}
          </Button>
        }
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-6 rounded-lg border border-border bg-card p-4">
          <FormSection icon={ICON.owner} title={tt("sec_person")}>
            <dl className={GRID}>
              <Item label={tt("f_cedula")}>{e.cedula}</Item>
              <Item label={tt("f_nacimiento")}>{date(e.fechaNacimiento)}</Item>
              <Item label={tt("f_sexo")}>{e.sexo ? sexoLabel(lang, e.sexo) : null}</Item>
              <Item label={tt("f_jubilado")}>{yesNo(e.jubilado)}</Item>
            </dl>
          </FormSection>
          <FormSection icon={ICON.phone} title={tt("sec_contact")}>
            <dl className={GRID}>
              <Item label={tt("f_telefono")}>{e.telefono && <a className="text-primary hover:underline" href={`tel:${e.telefono}`}>{e.telefono}</a>}</Item>
              <Item label={tt("f_correo")}>{e.correo && <a className="text-primary hover:underline" href={`mailto:${e.correo}`}>{e.correo}</a>}</Item>
              <Item label={tt("f_direccion")} wide>{e.direccion}</Item>
            </dl>
          </FormSection>
          <FormSection icon={ICON.emergency} title={tt("sec_emergency")}>
            <dl className={GRID}>
              <Item label={tt("f_em_nombre")}>{e.emergenciaNombre && `${e.emergenciaNombre}${e.emergenciaParentesco ? ` (${e.emergenciaParentesco})` : ""}`}</Item>
              <Item label={tt("f_em_telefono")}>{e.emergenciaTelefono && <a className="text-primary hover:underline" href={`tel:${e.emergenciaTelefono}`}>{e.emergenciaTelefono}</a>}</Item>
            </dl>
          </FormSection>
        </div>

        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-6 rounded-lg border border-border bg-card p-4">
            <FormSection icon={ICON.cargo} title={tt("sec_work")}>
              <dl className={GRID}>
                <Item label={tt("f_cargo")}>{e.cargoNombre}</Item>
                <Item label={tt("f_area")}>{areaLabel(lang, e.area)}</Item>
                <Item label={tt("f_horario")}>
                  {horarioLabel(lang, e.horario)}
                  <span className="block text-xs text-muted-foreground">{horarioHint(lang, e.horario)}</span>
                </Item>
                <Item label={tt("f_ingreso")}>{date(e.fechaIngreso)}</Item>
                <Item label={tt("f_vinculo")}>{vinculoLabel(lang, e.vinculo)}</Item>
                <Item label={tt("f_frecuencia")}>{frecuenciaLabel(lang, e.frecuencia)}</Item>
                <Item label={tt("f_contrato")}>{e.tipoContrato ? contratoLabel(lang, e.tipoContrato) : null}</Item>
                {!e.activo && <Item label={tt("f_salida")}>{date(e.fechaSalida)}</Item>}
              </dl>
            </FormSection>
            {e.notas && (
              <FormSection icon={ICON.notes} title={tt("sec_notes")}>
                <p className="text-sm whitespace-pre-wrap text-foreground">{e.notas}</p>
              </FormSection>
            )}
          </div>

          {canPay && (
            <div className="rounded-lg border border-border bg-card p-4">
              <FormSection
                icon={ICON.salary}
                title={tt("sec_pay")}
                note={tt("sec_pay_note")}
                action={
                  <Button size="sm" variant="ghost" className="h-7" onClick={() => setEditingPay(true)}>
                    <Pencil className="size-3.5" />
                    {pago ? tt("edit") : tt("set_pay")}
                  </Button>
                }
              >
                {pago ? (
                  <dl className={GRID}>
                    <Item label={tt("f_forma_pago")}>{formaPagoLabel(lang, pago.formaPago)}</Item>
                    <Item label={pago.formaPago === "hora" ? tt("f_tarifa") : tt("f_sueldo")}>
                      {pago.formaPago === "hora"
                        ? pago.tarifaHoraCents != null && `${formatMoney(pago.tarifaHoraCents)} ${tt("per_hour")}`
                        : pago.sueldoMensualCents != null && `${formatMoney(pago.sueldoMensualCents)} ${tt("per_month")}`}
                    </Item>
                    <Item label={tt("f_banco")}>{pago.banco}</Item>
                    <Item label={tt("f_tipo_cuenta")}>{pago.tipoCuenta ? tipoCuentaLabel(lang, pago.tipoCuenta) : null}</Item>
                    <Item label={tt("f_cuenta")}>{pago.numeroCuenta && <span className="tabular-nums">{pago.numeroCuenta}</span>}</Item>
                    <Item label={tt("f_beneficiario")}>{pago.idBeneficiario ?? cedulaSinGuiones(e.cedula)}</Item>
                  </dl>
                ) : (
                  <EmptyState>{tt("no_pay")}</EmptyState>
                )}
              </FormSection>
            </div>
          )}
        </div>
      </div>

      <EmpleadoFormDialog empleado={e} cargos={cargos} open={editing} onOpenChange={setEditing} />
      {canPay && <PagoDialog empleado={e} pago={pago} open={editingPay} onOpenChange={setEditingPay} />}
    </div>
  );
}
