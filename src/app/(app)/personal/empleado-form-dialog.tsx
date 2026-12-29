"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field } from "@/components/shared/field";
import { FormSection } from "@/components/shared/form-section";
import { useDiscardGuard, useFormBaseline } from "@/components/shared/discard-guard";
import { useFormErrors } from "@/lib/ui/use-form-errors";
import { ICON } from "@/lib/ui/concepts";
import { useLang } from "@/context/language-context";
import { t, strings } from "@/lib/i18n";
import {
  EMAIL_RE,
  FRECUENCIAS,
  HORARIOS,
  TIPOS_CONTRATO,
  VINCULOS,
  normalizeCedula,
  parseNumeroEmpleado,
  type Frecuencia,
  type Horario,
} from "@/lib/personal";
import type { Cargo, Empleado, EmpleadoInput, PagoInput, PersonaInput } from "@/types/personal";
import { createEmpleadoAction, updateEmpleadoAction } from "./actions";
import { PAGO_VACIO, PagoFields, reglasPago, type PagoKey } from "./pago-fields";
import { PersonaFields } from "./persona-fields";
import { areaLabel, contratoLabel, frecuenciaLabel, horarioHint, horarioLabel, vinculoLabel } from "./labels";

export const EMPTY: EmpleadoInput = {
  numero: "",
  nombre: "",
  apellido: "",
  cedula: "",
  fechaNacimiento: "",
  sexo: "",
  telefono: "",
  correo: "",
  direccion: "",
  emergenciaNombre: "",
  emergenciaParentesco: "",
  emergenciaTelefono: "",
  fechaIngreso: "",
  cargoId: "",
  horario: "",
  vinculo: "planilla",
  frecuencia: "",
  jubilado: false,
  tipoContrato: "",
  activo: true,
  fechaSalida: "",
  notas: "",
};

function fromEmpleado(e: Empleado): EmpleadoInput {
  return {
    numero: e.numero?.toString() ?? "",
    nombre: e.nombre,
    apellido: e.apellido,
    cedula: e.cedula,
    fechaNacimiento: e.fechaNacimiento ?? "",
    sexo: e.sexo ?? "",
    telefono: e.telefono ?? "",
    correo: e.correo ?? "",
    direccion: e.direccion ?? "",
    emergenciaNombre: e.emergenciaNombre ?? "",
    emergenciaParentesco: e.emergenciaParentesco ?? "",
    emergenciaTelefono: e.emergenciaTelefono ?? "",
    fechaIngreso: e.fechaIngreso,
    cargoId: e.cargoId,
    horario: e.horario,
    vinculo: e.vinculo,
    frecuencia: e.frecuencia,
    jubilado: e.jubilado,
    tipoContrato: e.tipoContrato ?? "",
    activo: e.activo,
    fechaSalida: e.fechaSalida ?? "",
    notas: e.notas ?? "",
  };
}

type Key = keyof PersonaInput | PagoKey | "numero" | "ingreso" | "salida" | "cargo" | "horario" | "frecuencia";

export interface SolicitudEnRevision {
  inicial: EmpleadoInput;
  pago: PagoInput;
  /** Avisos y foto, arriba del formulario. */
  encabezado: React.ReactNode;
  /** Devuelve false si no se pudo (el diálogo sigue abierto). */
  onAprobar: (form: EmpleadoInput, pago: PagoInput) => Promise<boolean>;
  onRechazar: () => Promise<void>;
}

/**
 * Agregar a una persona o editar su ficha (sin dinero: eso va en el diálogo
 * de Pago, solo Planilla). Al escoger el cargo se pone su horario; en una
 * persona nueva, también la frecuencia (Administración quincenal, el resto
 * semanal). Las dos se pueden cambiar.
 *
 * Con `solicitud` revisa a una persona que llenó /ingreso: llega con sus datos
 * puestos, pide también el pago y el botón es Aprobar.
 */
export function EmpleadoFormDialog({
  empleado,
  solicitud,
  cargos,
  open,
  onOpenChange,
}: {
  /** Sin empleado = agregar. */
  empleado?: Empleado;
  solicitud?: SolicitudEnRevision;
  cargos: Cargo[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { lang } = useLang();
  const router = useRouter();
  const tt = (k: keyof typeof strings.personal) => t(lang, strings.personal[k]);
  const isNew = !empleado;
  const [form, setForm] = React.useState<EmpleadoInput>(EMPTY);
  const [pago, setPago] = React.useState<PagoInput>(PAGO_VACIO);
  const [submitting, setSubmitting] = React.useState(false);
  const { error, validate, clear, reset } = useFormErrors<Key>();
  const { isDirty, markSeeded } = useFormBaseline(() => JSON.stringify([form, pago]));
  const close = React.useCallback(() => onOpenChange(false), [onOpenChange]);
  const { requestClose, dialog: discardDialog } = useDiscardGuard(isDirty, close);

  /* eslint-disable react-hooks/set-state-in-effect -- reset al abrir. */
  React.useEffect(() => {
    if (!open) return;
    setForm(solicitud?.inicial ?? (empleado ? fromEmpleado(empleado) : EMPTY));
    setPago(solicitud?.pago ?? PAGO_VACIO);
    reset();
    setSubmitting(false);
    markSeeded();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo al abrir o cambiar de persona.
  }, [open, empleado]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const set = <K extends keyof EmpleadoInput>(key: K, value: EmpleadoInput[K], err?: Key) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (err) clear(err);
  };

  // Los cargos apagados no se ofrecen, salvo el que la persona ya tiene.
  const cargoOptions = cargos.filter((c) => c.activo || c.id === form.cargoId);
  const cargo = cargos.find((c) => c.id === form.cargoId);

  function pickCargo(id: string) {
    const c = cargos.find((x) => x.id === id);
    setForm((f) => ({
      ...f,
      cargoId: id,
      horario: c?.horario ?? f.horario,
      frecuencia: isNew && c ? (c.area === "administracion" ? "quincenal" : "semanal") : f.frecuencia,
    }));
    if (c) setPago((p) => ({ ...p, formaPago: c.area === "administracion" ? "fijo" : "hora" }));
    clear("cargo");
    clear("horario");
    clear("frecuencia");
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const correo = form.correo.trim();
    if (
      !validate([
        ["nombre", !form.nombre.trim(), tt("v_nombre")],
        ["apellido", !form.apellido.trim(), tt("v_apellido")],
        ["cedula", !normalizeCedula(form.cedula), tt("v_cedula")],
        ["numero", Number.isNaN(parseNumeroEmpleado(form.numero)), tt("v_numero")],
        ["correo", !!correo && !EMAIL_RE.test(correo), tt("v_correo")],
        ["ingreso", !form.fechaIngreso, tt("v_ingreso")],
        ["salida", !form.activo && !!form.fechaSalida && !!form.fechaIngreso && form.fechaSalida < form.fechaIngreso, tt("v_salida")],
        ["cargo", !form.cargoId, tt("v_cargo")],
        ["horario", !form.horario, tt("v_horario")],
        ["frecuencia", !form.frecuencia, tt("v_frecuencia")],
        ...(solicitud ? reglasPago(pago, tt) : []),
      ])
    )
      return;
    setSubmitting(true);
    if (solicitud) {
      if (await solicitud.onAprobar(form, pago)) onOpenChange(false);
      else setSubmitting(false);
    } else if (isNew) {
      const res = await createEmpleadoAction(form);
      if (!res.ok) {
        toast.error(res.error);
        setSubmitting(false);
        return;
      }
      toast.success(tt("created"));
      onOpenChange(false);
      router.push(`/personal/${res.id}`);
    } else {
      const res = await updateEmpleadoAction(empleado.id, form);
      if (!res.ok) {
        toast.error(res.error);
        setSubmitting(false);
        return;
      }
      toast.success(tt("saved"));
      onOpenChange(false);
    }
  }

  const grid = "grid grid-cols-1 gap-3 min-[480px]:grid-cols-2";

  return (
    <Dialog open={open} onOpenChange={(o) => !o && void requestClose()}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto" onOpenAutoFocus={(e) => (!isNew || !!solicitud) && e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>{solicitud ? `${tt("dlg_review")} ${solicitud.inicial.nombre} ${solicitud.inicial.apellido}` : isNew ? tt("dlg_new") : `${tt("dlg_edit")} ${empleado.nombre} ${empleado.apellido}`}</DialogTitle>
          <DialogDescription>{solicitud ? tt("dlg_review_desc") : isNew ? tt("dlg_new_desc") : empleado.cedula}</DialogDescription>
        </DialogHeader>

        <form className="flex flex-col gap-6" onSubmit={onSubmit} noValidate>
          {solicitud && solicitud.encabezado}

          <PersonaFields form={form} patch={(c) => setForm((f) => ({ ...f, ...c }))} error={error} clear={clear} autoFocus={isNew && !solicitud} />

          <FormSection icon={ICON.cargo} title={tt("sec_work")}>
            <div className={grid}>
              <Field label={tt("f_cargo")} icon={ICON.cargo} required error={error("cargo")} hint={cargo ? areaLabel(lang, cargo.area) : undefined}>
                <Select value={form.cargoId || undefined} onValueChange={pickCargo}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={tt("choose")} />
                  </SelectTrigger>
                  <SelectContent>
                    {cargoOptions.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label={tt("f_horario")} icon={ICON.schedule} required error={error("horario")} hint={form.horario ? horarioHint(lang, form.horario) : tt("f_horario_hint")}>
                <Select value={form.horario || undefined} onValueChange={(v) => set("horario", v as Horario, "horario")}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={tt("choose")} />
                  </SelectTrigger>
                  <SelectContent>
                    {HORARIOS.map((h) => (
                      <SelectItem key={h} value={h}>
                        {horarioLabel(lang, h)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label={tt("f_numero")} icon={ICON.unit} error={error("numero")} hint={tt("f_numero_hint")}>
                <Input inputMode="numeric" autoComplete="off" value={form.numero} onChange={(ev) => set("numero", ev.target.value, "numero")} placeholder="1001" />
              </Field>
              <Field label={tt("f_ingreso")} icon={ICON.date} required error={error("ingreso")}>
                <Input type="date" value={form.fechaIngreso} onChange={(ev) => set("fechaIngreso", ev.target.value, "ingreso")} />
              </Field>
              <Field label={tt("f_vinculo")} required>
                <Select value={form.vinculo} onValueChange={(v) => set("vinculo", v as EmpleadoInput["vinculo"])}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {VINCULOS.map((v) => (
                      <SelectItem key={v} value={v}>
                        {vinculoLabel(lang, v)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label={tt("f_frecuencia")} required error={error("frecuencia")}>
                <Select value={form.frecuencia || undefined} onValueChange={(v) => set("frecuencia", v as Frecuencia, "frecuencia")}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={tt("choose")} />
                  </SelectTrigger>
                  <SelectContent>
                    {FRECUENCIAS.map((f) => (
                      <SelectItem key={f} value={f}>
                        {frecuenciaLabel(lang, f)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label={tt("f_contrato")}>
                <Select value={form.tipoContrato || undefined} onValueChange={(v) => set("tipoContrato", v as EmpleadoInput["tipoContrato"])}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={tt("choose")} />
                  </SelectTrigger>
                  <SelectContent>
                    {TIPOS_CONTRATO.map((c) => (
                      <SelectItem key={c} value={c}>
                        {contratoLabel(lang, c)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <label className="flex cursor-pointer items-center gap-2 self-end pb-2 text-sm text-foreground">
                <input type="checkbox" className="size-4 accent-primary" checked={form.jubilado} onChange={(ev) => set("jubilado", ev.target.checked)} />
                {tt("f_jubilado")}
              </label>
            </div>
          </FormSection>

          {!isNew && (
            <FormSection icon={ICON.date} title={tt("sec_status")} quiet>
              <div className={grid}>
                <label className="flex cursor-pointer items-center gap-2 self-end pb-2 text-sm text-foreground">
                  <input type="checkbox" className="size-4 accent-primary" checked={form.activo} onChange={(ev) => set("activo", ev.target.checked, "salida")} />
                  {tt("f_activo")}
                </label>
                {!form.activo && (
                  <Field label={tt("f_salida")} icon={ICON.date} error={error("salida")}>
                    <Input type="date" value={form.fechaSalida} onChange={(ev) => set("fechaSalida", ev.target.value, "salida")} />
                  </Field>
                )}
              </div>
            </FormSection>
          )}

          {solicitud && <PagoFields form={pago} setForm={setPago} error={error} clear={clear} cedula={form.cedula} />}

          <Field label={tt("f_notas")}>
            <Textarea value={form.notas} onChange={(ev) => set("notas", ev.target.value)} rows={3} />
          </Field>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => void requestClose()} disabled={submitting}>
              {tt("cancel")}
            </Button>
            {solicitud && (
              <Button type="button" variant="outline" className="text-destructive" onClick={() => void solicitud.onRechazar()} disabled={submitting}>
                {tt("reject")}
              </Button>
            )}
            <Button type="submit" disabled={submitting}>
              {submitting ? tt("saving") : solicitud ? tt("approve") : tt("save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
      {discardDialog}
    </Dialog>
  );
}
