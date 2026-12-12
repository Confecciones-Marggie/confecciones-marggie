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
  SEXOS,
  TIPOS_CONTRATO,
  VINCULOS,
  normalizeCedula,
  parseNumeroEmpleado,
  type Frecuencia,
  type Horario,
} from "@/lib/personal";
import type { Cargo, Empleado, EmpleadoInput } from "@/types/personal";
import { createEmpleadoAction, updateEmpleadoAction } from "./actions";
import { areaLabel, contratoLabel, frecuenciaLabel, horarioHint, horarioLabel, sexoLabel, vinculoLabel } from "./labels";

const EMPTY: EmpleadoInput = {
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

type Key = "nombre" | "apellido" | "cedula" | "numero" | "correo" | "ingreso" | "salida" | "cargo" | "horario" | "frecuencia";

/**
 * Agregar a una persona o editar su ficha (sin dinero: eso va en el diálogo
 * de Pago, solo Planilla). Al escoger el cargo se pone su horario; en una
 * persona nueva, también la frecuencia (Administración quincenal, el resto
 * semanal). Las dos se pueden cambiar.
 */
export function EmpleadoFormDialog({
  empleado,
  cargos,
  open,
  onOpenChange,
}: {
  /** Sin empleado = agregar. */
  empleado?: Empleado;
  cargos: Cargo[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { lang } = useLang();
  const router = useRouter();
  const tt = (k: keyof typeof strings.personal) => t(lang, strings.personal[k]);
  const isNew = !empleado;
  const [form, setForm] = React.useState<EmpleadoInput>(EMPTY);
  const [submitting, setSubmitting] = React.useState(false);
  const { error, validate, clear, reset } = useFormErrors<Key>();
  const { isDirty, markSeeded } = useFormBaseline(() => JSON.stringify(form));
  const close = React.useCallback(() => onOpenChange(false), [onOpenChange]);
  const { requestClose, dialog: discardDialog } = useDiscardGuard(isDirty, close);

  /* eslint-disable react-hooks/set-state-in-effect -- reset al abrir. */
  React.useEffect(() => {
    if (!open) return;
    setForm(empleado ? fromEmpleado(empleado) : EMPTY);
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
      ])
    )
      return;
    setSubmitting(true);
    if (isNew) {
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
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto" onOpenAutoFocus={(e) => !isNew && e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>{isNew ? tt("dlg_new") : `${tt("dlg_edit")} ${empleado.nombre} ${empleado.apellido}`}</DialogTitle>
          <DialogDescription>{isNew ? tt("dlg_new_desc") : empleado.cedula}</DialogDescription>
        </DialogHeader>

        <form className="flex flex-col gap-6" onSubmit={onSubmit} noValidate>
          <FormSection icon={ICON.owner} title={tt("sec_person")}>
            <div className={grid}>
              <Field label={tt("f_nombre")} required error={error("nombre")}>
                <Input autoFocus={isNew} autoComplete="off" value={form.nombre} onChange={(ev) => set("nombre", ev.target.value, "nombre")} />
              </Field>
              <Field label={tt("f_apellido")} required error={error("apellido")}>
                <Input autoComplete="off" value={form.apellido} onChange={(ev) => set("apellido", ev.target.value, "apellido")} />
              </Field>
              <Field label={tt("f_cedula")} icon={ICON.idDoc} required error={error("cedula")} hint={tt("f_cedula_hint")}>
                <Input autoComplete="off" value={form.cedula} onChange={(ev) => set("cedula", ev.target.value, "cedula")} placeholder="8-123-4567" />
              </Field>
              <Field label={tt("f_nacimiento")} icon={ICON.date}>
                <Input type="date" value={form.fechaNacimiento} onChange={(ev) => set("fechaNacimiento", ev.target.value)} />
              </Field>
              <Field label={tt("f_sexo")}>
                <Select value={form.sexo || undefined} onValueChange={(v) => set("sexo", v as EmpleadoInput["sexo"])}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={tt("choose")} />
                  </SelectTrigger>
                  <SelectContent>
                    {SEXOS.map((s) => (
                      <SelectItem key={s} value={s}>
                        {sexoLabel(lang, s)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>
          </FormSection>

          <FormSection icon={ICON.phone} title={tt("sec_contact")}>
            <div className={grid}>
              <Field label={tt("f_telefono")} icon={ICON.phone}>
                <Input type="tel" inputMode="tel" autoComplete="off" value={form.telefono} onChange={(ev) => set("telefono", ev.target.value)} placeholder="6123-4567" />
              </Field>
              <Field label={tt("f_correo")} icon={ICON.email} error={error("correo")} hint={tt("f_correo_hint")}>
                <Input type="email" inputMode="email" autoComplete="off" value={form.correo} onChange={(ev) => set("correo", ev.target.value, "correo")} />
              </Field>
            </div>
            <Field label={tt("f_direccion")} icon={ICON.location}>
              <Input autoComplete="off" value={form.direccion} onChange={(ev) => set("direccion", ev.target.value)} />
            </Field>
          </FormSection>

          <FormSection icon={ICON.emergency} title={tt("sec_emergency")} quiet>
            <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-3">
              <Field label={tt("f_em_nombre")}>
                <Input autoComplete="off" value={form.emergenciaNombre} onChange={(ev) => set("emergenciaNombre", ev.target.value)} />
              </Field>
              <Field label={tt("f_em_parentesco")}>
                <Input autoComplete="off" value={form.emergenciaParentesco} onChange={(ev) => set("emergenciaParentesco", ev.target.value)} />
              </Field>
              <Field label={tt("f_em_telefono")} icon={ICON.phone}>
                <Input type="tel" inputMode="tel" autoComplete="off" value={form.emergenciaTelefono} onChange={(ev) => set("emergenciaTelefono", ev.target.value)} />
              </Field>
            </div>
          </FormSection>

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

          <Field label={tt("f_notas")}>
            <Textarea value={form.notas} onChange={(ev) => set("notas", ev.target.value)} rows={3} />
          </Field>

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
