import "server-only";

import { createHash } from "node:crypto";

/** Correos de la app, con Resend (el dominio cmarggie.com ya está verificado ahí). */

const FROM = "Confecciones Marggie <no-reply@cmarggie.com>";

const clave = () => process.env.RESEND_API_KEY?.trim();
export const correoConectado = () => !!clave();

export interface Correo {
  to: string[];
  subject: string;
  html: string;
  text: string;
}

/** Hasta 100 por llamada. */
export async function enviarCorreos(correos: Correo[]) {
  const body = JSON.stringify(correos.map((c) => ({ from: FROM, ...c })));
  let res: Response;
  try {
    res = await fetch("https://api.resend.com/emails/batch", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${clave()}`,
        "Content-Type": "application/json",
        // El mismo contenido lleva la misma llave: un doble clic o un reintento no lo manda dos veces (24 h).
        "Idempotency-Key": createHash("sha256").update(body).digest("hex"),
      },
      body,
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new Error("Resend no respondió. Intenta de nuevo: lo que ya salió no se repite");
  }
  if (res.ok) return;
  const { name } = (await res.json().catch(() => ({}))) as { name?: string };
  if (name === "daily_quota_exceeded" || name === "monthly_quota_exceeded") throw new Error("Se llegó al límite de correos de Resend. Intenta mañana o sube el plan");
  throw new Error(`Resend no aceptó los correos (${res.status}${name ? `, ${name}` : ""})`);
}
