import "server-only";

import { correoComprobante, porEnviar } from "@/lib/comprobante";
import { createClient } from "@/lib/supabase/server";
import { correoConectado, enviarCorreos } from "@/services/correo";
import { getPlanilla } from "@/services/planilla";

/** Comprobantes de pago por correo. */

/** Resend acepta 100 por llamada; de a 50 se pierde menos si se llega al límite del día. */
const LOTE = 50;

/** Manda los que faltan de una planilla cerrada; cada lote queda anotado al salir. */
export async function enviarComprobantes(planillaId: string): Promise<number> {
  if (!correoConectado()) throw new Error("Falta conectar el correo (RESEND_API_KEY)");
  const p = await getPlanilla(planillaId);
  if (!p || p.estado !== "cerrada") throw new Error("Cierra la planilla antes de mandar los comprobantes");
  const faltan = p.lineas.filter(porEnviar);
  const supabase = await createClient();
  for (let i = 0; i < faltan.length; i += LOTE) {
    const lote = faltan.slice(i, i + LOTE);
    await enviarCorreos(lote.map((l) => ({ to: [l.correo!], ...correoComprobante(p, l) })));
    const { error } = await supabase
      .from("comprobante_envios")
      .upsert(lote.map((l) => ({ linea_id: l.id, correo: l.correo!, enviado_at: new Date().toISOString() })), { onConflict: "linea_id" });
    if (error) throw new Error(error.message);
  }
  return faltan.length;
}
