import "server-only";

import { createHash } from "node:crypto";

import { correoComprobante, porEnviar } from "@/lib/comprobante";
import { createClient } from "@/lib/supabase/server";
import { getPlanilla } from "@/services/planilla";

/** Comprobantes de pago por correo, con Resend (el dominio cmarggie.com ya está verificado ahí). */

const FROM = "Confecciones Marggie <no-reply@cmarggie.com>";
/** Resend acepta 100 por llamada; de a 50 se pierde menos si se llega al límite del día. */
const LOTE = 50;

const clave = () => process.env.RESEND_API_KEY?.trim();
export const correoConectado = () => !!clave();

async function enviarLote(emails: { from: string; to: string[]; subject: string; html: string; text: string }[]) {
  const body = JSON.stringify(emails);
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

/** Manda los que faltan de una planilla cerrada; cada lote queda anotado al salir. */
export async function enviarComprobantes(planillaId: string): Promise<number> {
  if (!correoConectado()) throw new Error("Falta conectar el correo (RESEND_API_KEY)");
  const p = await getPlanilla(planillaId);
  if (!p || p.estado !== "cerrada") throw new Error("Cierra la planilla antes de mandar los comprobantes");
  const faltan = p.lineas.filter(porEnviar);
  const supabase = await createClient();
  for (let i = 0; i < faltan.length; i += LOTE) {
    const lote = faltan.slice(i, i + LOTE);
    await enviarLote(lote.map((l) => ({ from: FROM, to: [l.correo!], ...correoComprobante(p, l) })));
    const { error } = await supabase
      .from("comprobante_envios")
      .upsert(lote.map((l) => ({ linea_id: l.id, correo: l.correo!, enviado_at: new Date().toISOString() })), { onConflict: "linea_id" });
    if (error) throw new Error(error.message);
  }
  return faltan.length;
}
