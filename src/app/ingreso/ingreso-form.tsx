"use client";

import * as React from "react";
import toast from "react-hot-toast";

import { AuthShell } from "@/components/brand/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/shared/field";
import { FormSection } from "@/components/shared/form-section";
import { useLang } from "@/context/language-context";
import { t, strings } from "@/lib/i18n";
import { FOTO_MAX, cuentaIncompleta, nombreValido } from "@/lib/ingreso";
import { EMAIL_RE, normalizeCedula, normalizeCuenta } from "@/lib/personal";
import { ICON } from "@/lib/ui/concepts";
import { useFormErrors } from "@/lib/ui/use-form-errors";
import type { PersonaInput } from "@/types/personal";
import type { SolicitudInput } from "@/types/solicitudes";
import { CuentaFields, type PagoKey } from "../(app)/personal/pago-fields";
import { PersonaFields } from "../(app)/personal/persona-fields";
import { enviarSolicitudAction } from "./actions";

const VACIO: Omit<SolicitudInput, "id"> = {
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
  jubilado: false,
  banco: "",
  tipoCuenta: "",
  numeroCuenta: "",
  foto: "",
};

/** La foto del teléfono (3 a 8 MB) baja a unos cientos de KB: legible, y no gasta los datos de la persona. */
async function reducirFoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    for (const [lado, calidad] of [[1600, 0.75], [1600, 0.5], [1100, 0.5]]) {
      const escala = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.naturalWidth * escala);
      canvas.height = Math.round(img.naturalHeight * escala);
      canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL("image/jpeg", calidad);
      if (data.length <= FOTO_MAX) return data;
    }
    throw new Error("foto muy grande");
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Lo que llena la persona nueva desde el enlace de WhatsApp. Sin tarifa: eso lo pone la oficina al aprobar. */
export function IngresoForm() {
  const { lang } = useLang();
  const tt = (k: keyof typeof strings.ingreso) => t(lang, strings.ingreso[k]);
  const tp = (k: keyof typeof strings.personal) => t(lang, strings.personal[k]);
  const [form, setForm] = React.useState(VACIO);
  const [sending, setSending] = React.useState(false);
  const [done, setDone] = React.useState(false);
  // El mismo id en cada intento: si se cae el internet y reintenta, no llega dos veces.
  const id = React.useRef("");
  const { error, validate, clear } = useFormErrors<keyof PersonaInput | PagoKey | "foto">();
  const patch = (cambio: Partial<typeof VACIO>) => setForm((f) => ({ ...f, ...cambio }));

  async function onFoto(file: File | undefined) {
    clear("foto");
    patch({ foto: "" });
    if (!file) return;
    try {
      patch({ foto: await reducirFoto(file) });
    } catch {
      toast.error(tt("v_foto_mala"));
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const correo = form.correo.trim();
    if (
      !validate([
        ["nombre", !nombreValido(form.nombre), form.nombre.trim() ? tt("v_letras") : tp("v_nombre")],
        ["apellido", !nombreValido(form.apellido), form.apellido.trim() ? tt("v_letras") : tp("v_apellido")],
        ["cedula", !normalizeCedula(form.cedula), tp("v_cedula")],
        ["fechaNacimiento", !form.fechaNacimiento, tt("v_falta")],
        ["telefono", !form.telefono.trim(), tt("v_falta")],
        ["correo", !!correo && !EMAIL_RE.test(correo), tp("v_correo")],
        ["direccion", !form.direccion.trim(), tt("v_falta")],
        ["emergenciaNombre", !form.emergenciaNombre.trim(), tt("v_falta")],
        ["emergenciaTelefono", !form.emergenciaTelefono.trim(), tt("v_falta")],
        ["banco", cuentaIncompleta(form), tt("v_cuenta")],
        ["cuenta", !!form.numeroCuenta.trim() && !normalizeCuenta(form.numeroCuenta), tp("v_cuenta")],
        ["foto", !form.foto, tt("v_foto")],
      ])
    )
      return;
    setSending(true);
    id.current ||= crypto.randomUUID();
    const res = await enviarSolicitudAction({ ...form, id: id.current }).catch(() => ({ ok: false as const, error: tt("send_failed") }));
    if (res.ok) {
      setDone(true);
      window.scrollTo(0, 0);
    } else {
      toast.error(res.error);
      setSending(false);
    }
  }

  if (done)
    return (
      <AuthShell title={tt("done_title")}>
        <p className="text-sm text-foreground">{tt("done_body")}</p>
      </AuthShell>
    );

  return (
    <AuthShell logo="wordmark" title={tt("title")} subtitle={tt("subtitle")}>
      <form className="flex flex-col gap-7" onSubmit={onSubmit} noValidate>
        <PersonaFields form={form} patch={patch} error={error} clear={clear} completo columnas={false} />

        <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
          <input type="checkbox" className="size-4 accent-primary" checked={form.jubilado} onChange={(ev) => patch({ jubilado: ev.target.checked })} />
          {tt("jubilado")}
        </label>

        <FormSection icon={ICON.bank} title={tt("sec_cuenta")} note={tt("sec_cuenta_note")}>
          <CuentaFields form={form} patch={patch} error={error} clear={clear} />
        </FormSection>

        <FormSection icon={ICON.idDoc} title={tp("f_cedula")}>
          <Field label={tt("foto")} required error={error("foto")} hint={tt("foto_hint")}>
            <Input type="file" accept="image/*" onChange={(ev) => void onFoto(ev.target.files?.[0])} />
          </Field>
          {/* eslint-disable-next-line @next/next/no-img-element -- es una foto local, sin subir todavía. */}
          {form.foto && <img src={form.foto} alt={tt("foto")} className="max-h-56 w-full rounded-lg border border-border bg-muted object-contain" />}
        </FormSection>

        <div className="flex flex-col gap-3">
          <p className="text-xs text-muted-foreground">{tt("privacy")}</p>
          <Button type="submit" className="h-11 w-full" disabled={sending}>
            {sending ? tt("sending") : tt("send")}
          </Button>
        </div>
      </form>
    </AuthShell>
  );
}
