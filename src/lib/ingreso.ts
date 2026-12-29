import { esc, marcoCorreo } from "@/lib/correo-html";
import { formatDateCompact } from "@/lib/format";
import { normalizeCedula } from "@/lib/personal";

/** Reglas y correos del ingreso de personal (puras: las usan el servidor, el formulario y los tests). */

/** El mismo tope que exige la base (~650 KB de imagen). */
export const FOTO_MAX = 900_000;
export const fotoValida = (x: string) => x.length <= FOTO_MAX && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(x);

/** Solo letras: el nombre lo escribe un desconocido y sale en un correo nuestro (sin enlaces ni teléfonos). */
export const nombreValido = (x: string) => /^[\p{L}\p{M}'’\- ]+$/u.test(x.trim()) && x.trim().length <= 80;

/** Con cuenta hacen falta el banco y el tipo; sin cuenta, nada. */
export const cuentaIncompleta = (c: { banco: string; tipoCuenta: string; numeroCuenta: string }) =>
  !!c.numeroCuenta.trim() && (!c.banco || !c.tipoCuenta);

export type Coincidencia = "nueva" | "reingreso" | "activa";
/** Si la cédula ya tiene ficha: activa (no se puede aprobar) o de alguien que ya salió (reingreso). */
export function buscarFicha<F extends { cedula: string; activo: boolean }>(cedula: string, fichas: F[]): { tipo: Coincidencia; ficha?: F } {
  const c = normalizeCedula(cedula);
  const ficha = fichas.find((f) => f.cedula === c);
  return { tipo: !ficha ? "nueva" : ficha.activo ? "activa" : "reingreso", ficha };
}

/** "a@x.com, b@x.com" → la lista (variable AVISOS_INGRESO). */
export const listaCorreos = (x: string | undefined) => (x ?? "").split(/[,;\s]+/).filter((c) => c.includes("@"));

const APP = "https://admin.cmarggie.com";
const PIE = "Aviso automático del sistema de Marggie.";

// Los avisos no llevan cédula, cuenta ni tarifa: un correo puede llegar a quien no es.
function aviso(subject: string, lineas: string[], boton: string, url: string) {
  const html = marcoCorreo(
    subject,
    `<p style="margin:0 0 12px 0;font-size:20px;font-weight:600;line-height:1.3;">${esc(subject)}</p>
${lineas.map((l) => `<p style="margin:0 0 6px 0;font-size:15px;line-height:1.5;">${esc(l)}</p>`).join("\n")}
<p style="margin:20px 0 0 0;"><a href="${url}" style="display:inline-block;background:#0a0a0a;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:12px 20px;border-radius:10px;">${esc(boton)}</a></p>`,
    PIE
  );
  return { subject, html, text: [subject, "", ...lineas, "", `${boton}: ${url}`, "", PIE].join("\n") };
}

export const correoSolicitud = (nombre: string) =>
  aviso(`Solicitud de ingreso: ${nombre}`, [`${nombre} llenó el formulario de ingreso.`, "Falta revisarlo y aprobarlo. Todavía no se agrega al reloj."], "Revisar la solicitud", `${APP}/solicitudes`);

export const correoAprobado = (p: { id: string; nombre: string; cargo: string; fechaIngreso: string; numero: number | null; aprobo: string; reingreso: boolean }) =>
  aviso(
    `${p.reingreso ? "Reingreso" : "Ingreso"} aprobado: ${p.nombre}`,
    [
      `Cargo: ${p.cargo}`,
      `Fecha de ingreso: ${formatDateCompact("es", p.fechaIngreso)}`,
      `Aprobó: ${p.aprobo}`,
      p.numero ? `Ya se puede agregar al reloj con el número ${p.numero}.` : "Ya se puede agregar al reloj. Después anota su número en la ficha.",
    ],
    "Ver la ficha",
    `${APP}/personal/${p.id}`
  );
