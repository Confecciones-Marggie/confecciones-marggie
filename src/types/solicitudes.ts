import type { CuentaInput, PersonaInput } from "@/types/personal";

/** Lo que llena la persona nueva en /ingreso. */
export interface SolicitudInput extends PersonaInput, CuentaInput {
  /** Lo pone el formulario: reintentar no repite la solicitud. */
  id: string;
  /** Foto de la cédula ya reducida: `data:image/jpeg;base64,…`. */
  foto: string;
}

export interface Solicitud extends PersonaInput, CuentaInput {
  id: string;
  estado: "pendiente" | "aprobada" | "rechazada";
  empleadoId: string | null;
  creadaAt: string;
  resueltaAt: string | null;
  resueltaPor: string | null;
}
