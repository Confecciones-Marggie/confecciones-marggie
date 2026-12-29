"use client";

import * as React from "react";
import { Pencil, Plus } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FormSection } from "@/components/shared/form-section";
import { BackLink, EmptyState, PAGE_CLASS, ShowToggle } from "@/components/shared/page-header";
import { useLang } from "@/context/language-context";
import { estaTerminado, type Descuento } from "@/lib/descuentos";
import { formatDateCompact, hoyPanama } from "@/lib/format";
import { t, strings } from "@/lib/i18n";
import { cedulaSinGuiones, formatMoney } from "@/lib/personal";
import { ICON } from "@/lib/ui/concepts";
import { cn } from "@/lib/utils";
import type { Cargo, Empleado, EmpleadoPago } from "@/types/personal";
import { DescuentoDialog } from "../../descuentos/descuento-dialog";
import { DescuentosLista } from "../../descuentos/descuentos-lista";
import { EmpleadoFormDialog } from "../empleado-form-dialog";
import { areaLabel, contratoLabel, formaPagoLabel, frecuenciaLabel, horarioHint, horarioLabel, sexoLabel, tipoCuentaLabel, vinculoLabel } from "../labels";
import { PagoDialog } from "./pago-dialog";

/** Un dato de la ficha: título chico arriba, valor abajo; lo que falta se ve tenue. */
function Item({ label, children }: { label: string; children: React.ReactNode }) {
  const { lang } = useLang();
  const empty = children == null || children === "" || children === false;
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={cn("text-sm break-words", empty ? "text-muted-foreground/70" : "text-foreground")}>{empty ? t(lang, strings.personal.not_set) : children}</dd>
    </div>
  );
}

const GRID = "grid grid-cols-1 gap-x-8 gap-y-4 min-[480px]:grid-cols-2 lg:grid-cols-3";
const CARD = "rounded-lg border border-border bg-card p-4";
const LINK = "text-primary hover:underline";

export function FichaClient({ empleado: e, cargos, pago, descuentos, canPay }: { empleado: Empleado; cargos: Cargo[]; pago: EmpleadoPago | null; descuentos: Descuento[]; canPay: boolean }) {
  const { lang } = useLang();
  const tt = (k: keyof typeof strings.personal) => t(lang, strings.personal[k]);
  const date = (iso: string | null) => (iso ? formatDateCompact(lang, iso) : null);
  const [editing, setEditing] = React.useState(false);
  const [editingPay, setEditingPay] = React.useState(false);
  const monto = pago && (pago.formaPago === "hora" ? pago.tarifaHoraCents : pago.sueldoMensualCents);

  return (
    <div className={PAGE_CLASS}>
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <BackLink href="/personal" label={tt("back")} />
          <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
            <Pencil className="size-3.5" />
            {tt("edit")}
          </Button>
        </div>

        {/* Quién es, qué hace y cuánto gana: lo primero que se busca. */}
        <div className={cn(CARD, "flex items-start gap-4")}>
          <Avatar className="size-14">
            <AvatarFallback className="text-lg">{`${e.nombre[0] ?? ""}${e.apellido[0] ?? ""}`.toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
            <div className="min-w-0">
              <h1 className="flex flex-wrap items-center gap-2 text-xl font-semibold text-foreground">
                {e.nombre} {e.apellido}
                {!e.activo && <Badge variant="outline">{tt("inactive")}</Badge>}
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                <span>{e.cargoNombre}</span>
                <Badge variant="outline">{areaLabel(lang, e.area)}</Badge>
                {e.vinculo === "honorarios" && <Badge variant="warning">{vinculoLabel(lang, e.vinculo)}</Badge>}
              </div>
            </div>
            {pago && monto != null && (
              <div className="sm:text-right">
                <p className="text-xs text-muted-foreground">{pago.formaPago === "hora" ? tt("f_tarifa") : tt("f_sueldo")}</p>
                <p className="text-2xl font-semibold text-foreground tabular-nums">{formatMoney(monto)}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {e.notas && (
        <div className={CARD}>
          <FormSection icon={ICON.notes} title={tt("sec_notes")}>
            <p className="text-sm whitespace-pre-wrap text-foreground">{e.notas}</p>
          </FormSection>
        </div>
      )}

      <div className={CARD}>
        <FormSection icon={ICON.cargo} title={tt("sec_work")}>
          <dl className={GRID}>
            <Item label={tt("f_numero")}>{e.numero != null && <span className="tabular-nums">{e.numero}</span>}</Item>
            <Item label={tt("f_ingreso")}>{date(e.fechaIngreso)}</Item>
            {!e.activo && <Item label={tt("f_salida")}>{date(e.fechaSalida)}</Item>}
            <Item label={tt("f_horario")}>
              {horarioLabel(lang, e.horario)}
              <span className="block text-xs text-muted-foreground">{horarioHint(lang, e.horario)}</span>
            </Item>
            <Item label={tt("f_vinculo")}>{vinculoLabel(lang, e.vinculo)}</Item>
            <Item label={tt("f_contrato")}>{e.tipoContrato && contratoLabel(lang, e.tipoContrato)}</Item>
            <Item label={tt("f_frecuencia")}>{frecuenciaLabel(lang, e.frecuencia)}</Item>
          </dl>
        </FormSection>
      </div>

      {canPay && (
        <div className={CARD}>
          <FormSection
            icon={ICON.salary}
            title={tt("sec_pay")}
            note={tt("sec_pay_note")}
            action={
              <Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => setEditingPay(true)}>
                <Pencil className="size-3.5" />
                {pago ? tt("edit") : tt("set_pay")}
              </Button>
            }
          >
            {pago ? (
              <dl className={GRID}>
                <Item label={tt("f_forma_pago")}>{formaPagoLabel(lang, pago.formaPago)}</Item>
                <Item label={tt("f_cuenta_banco")}>
                  {[pago.banco, pago.tipoCuenta && tipoCuentaLabel(lang, pago.tipoCuenta), pago.numeroCuenta].filter(Boolean).join(" · ")}
                </Item>
                <Item label={tt("f_beneficiario")}>{pago.idBeneficiario ?? cedulaSinGuiones(e.cedula)}</Item>
              </dl>
            ) : (
              <EmptyState>{tt("no_pay")}</EmptyState>
            )}
          </FormSection>
        </div>
      )}

      {canPay && <DescuentosBloque empleado={e} descuentos={descuentos} />}

      <div className={CARD}>
        <FormSection icon={ICON.owner} title={tt("sec_person")}>
          <dl className={GRID}>
            <Item label={tt("f_cedula")}>{e.cedula}</Item>
            <Item label={tt("f_nacimiento")}>{date(e.fechaNacimiento)}</Item>
            <Item label={tt("f_sexo")}>{e.sexo && sexoLabel(lang, e.sexo)}</Item>
            <Item label={tt("f_telefono")}>{e.telefono && <a className={LINK} href={`tel:${e.telefono}`}>{e.telefono}</a>}</Item>
            <Item label={tt("f_correo")}>{e.correo && <a className={LINK} href={`mailto:${e.correo}`}>{e.correo}</a>}</Item>
            <Item label={tt("f_jubilado")}>{e.jubilado ? tt("yes") : tt("no")}</Item>
            <Item label={tt("f_direccion")}>{e.direccion}</Item>
            <Item label={tt("sec_emergency")}>
              {(e.emergenciaNombre || e.emergenciaTelefono) && (
                <>
                  {e.emergenciaNombre}
                  {e.emergenciaParentesco && ` (${e.emergenciaParentesco})`}
                  {e.emergenciaTelefono && <a className={cn(LINK, "block")} href={`tel:${e.emergenciaTelefono}`}>{e.emergenciaTelefono}</a>}
                </>
              )}
            </Item>
          </dl>
        </FormSection>
      </div>

      <EmpleadoFormDialog empleado={e} cargos={cargos} open={editing} onOpenChange={setEditing} />
      {canPay && <PagoDialog empleado={e} pago={pago} open={editingPay} onOpenChange={setEditingPay} />}
    </div>
  );
}

/** Lo que se le descuenta en cada pago: lo vigente; lo terminado, solo si se pide. */
function DescuentosBloque({ empleado: e, descuentos }: { empleado: Empleado; descuentos: Descuento[] }) {
  const { lang } = useLang();
  const tt = (k: keyof typeof strings.descuentos) => t(lang, strings.descuentos[k]);
  const [adding, setAdding] = React.useState(false);
  const [terminados, setTerminados] = React.useState(false);
  const vigentes = descuentos.filter((d) => !estaTerminado(d, hoyPanama()));
  const rows = terminados ? descuentos : vigentes;
  return (
    <div className={CARD}>
      <FormSection
        icon={ICON.deduction}
        title={tt("title")}
        action={
          <Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => setAdding(true)}>
            <Plus className="size-3.5" />
            {tt("add_short")}
          </Button>
        }
      >
        {rows.length === 0 ? <EmptyState>{tt("empty_person")}</EmptyState> : <DescuentosLista descuentos={rows} />}
        {vigentes.length < descuentos.length && <ShowToggle checked={terminados} onChange={setTerminados} label={tt("show_terminados")} />}
      </FormSection>
      {adding && <DescuentoDialog persona={{ id: e.id, nombre: `${e.nombre} ${e.apellido}` }} onClose={() => setAdding(false)} />}
    </div>
  );
}
