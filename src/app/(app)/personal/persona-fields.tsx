"use client";

import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field } from "@/components/shared/field";
import { FormSection } from "@/components/shared/form-section";
import { ICON } from "@/lib/ui/concepts";
import { useLang } from "@/context/language-context";
import { t, strings } from "@/lib/i18n";
import { SEXOS } from "@/lib/personal";
import type { PersonaInput } from "@/types/personal";
import { sexoLabel } from "./labels";

/**
 * Datos personales, contacto y emergencia: los mismos campos en la ficha y en
 * el formulario público de ingreso. Ahí van en una columna y `completo`: la
 * persona tiene que llenar lo que en la ficha puede quedar para después.
 */
export function PersonaFields({
  form,
  patch,
  error,
  clear,
  autoFocus = false,
  completo = false,
  columnas = true,
}: {
  form: PersonaInput;
  patch: (cambio: Partial<PersonaInput>) => void;
  error: (key: keyof PersonaInput) => string | undefined;
  clear: (key: keyof PersonaInput) => void;
  autoFocus?: boolean;
  completo?: boolean;
  columnas?: boolean;
}) {
  const { lang } = useLang();
  const tt = (k: keyof typeof strings.personal) => t(lang, strings.personal[k]);
  const set = <K extends keyof PersonaInput>(key: K, value: PersonaInput[K]) => {
    patch({ [key]: value } as Partial<PersonaInput>);
    clear(key);
  };
  const grid = columnas ? "grid grid-cols-1 gap-3 min-[480px]:grid-cols-2" : "grid gap-3";
  return (
    <>
      <FormSection icon={ICON.owner} title={tt("sec_person")}>
        <div className={grid}>
          <Field label={tt("f_nombre")} required error={error("nombre")}>
            <Input autoFocus={autoFocus} autoComplete="off" value={form.nombre} onChange={(ev) => set("nombre", ev.target.value)} />
          </Field>
          <Field label={tt("f_apellido")} required error={error("apellido")}>
            <Input autoComplete="off" value={form.apellido} onChange={(ev) => set("apellido", ev.target.value)} />
          </Field>
          <Field label={tt("f_cedula")} icon={ICON.idDoc} required error={error("cedula")} hint={tt("f_cedula_hint")}>
            <Input autoComplete="off" value={form.cedula} onChange={(ev) => set("cedula", ev.target.value)} placeholder="8-123-4567" />
          </Field>
          <Field label={tt("f_nacimiento")} icon={ICON.date} required={completo} error={error("fechaNacimiento")}>
            <Input type="date" value={form.fechaNacimiento} onChange={(ev) => set("fechaNacimiento", ev.target.value)} />
          </Field>
          <Field label={tt("f_sexo")}>
            <Select value={form.sexo || undefined} onValueChange={(v) => set("sexo", v as PersonaInput["sexo"])}>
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
          <Field label={tt("f_telefono")} icon={ICON.phone} required={completo} error={error("telefono")}>
            <Input type="tel" inputMode="tel" autoComplete="off" value={form.telefono} onChange={(ev) => set("telefono", ev.target.value)} placeholder="6123-4567" />
          </Field>
          <Field label={tt("f_correo")} icon={ICON.email} error={error("correo")} hint={tt("f_correo_hint")}>
            <Input type="email" inputMode="email" autoComplete="off" value={form.correo} onChange={(ev) => set("correo", ev.target.value)} />
          </Field>
        </div>
        <Field label={tt("f_direccion")} icon={ICON.location} required={completo} error={error("direccion")}>
          <Input autoComplete="off" value={form.direccion} onChange={(ev) => set("direccion", ev.target.value)} />
        </Field>
      </FormSection>

      <FormSection icon={ICON.emergency} title={tt("sec_emergency")} quiet>
        <div className={columnas ? "grid grid-cols-1 gap-3 min-[480px]:grid-cols-3" : "grid gap-3"}>
          <Field label={tt("f_em_nombre")} required={completo} error={error("emergenciaNombre")}>
            <Input autoComplete="off" value={form.emergenciaNombre} onChange={(ev) => set("emergenciaNombre", ev.target.value)} />
          </Field>
          <Field label={tt("f_em_parentesco")}>
            <Input autoComplete="off" value={form.emergenciaParentesco} onChange={(ev) => set("emergenciaParentesco", ev.target.value)} />
          </Field>
          <Field label={tt("f_em_telefono")} icon={ICON.phone} required={completo} error={error("emergenciaTelefono")}>
            <Input type="tel" inputMode="tel" autoComplete="off" value={form.emergenciaTelefono} onChange={(ev) => set("emergenciaTelefono", ev.target.value)} />
          </Field>
        </div>
      </FormSection>
    </>
  );
}
