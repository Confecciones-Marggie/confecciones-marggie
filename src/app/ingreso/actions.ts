"use server";

import { after } from "next/server";

import { avisarSolicitud, enviarSolicitud } from "@/services/solicitudes";
import type { SolicitudInput } from "@/types/solicitudes";

// La única action sin sesión: la llama cualquiera que tenga el enlace. El
// servicio valida todo y la base pone el tope de envíos.
export async function enviarSolicitudAction(input: SolicitudInput): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const nombre = await enviarSolicitud(input);
    after(() => avisarSolicitud(nombre));
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Error" };
  }
}
