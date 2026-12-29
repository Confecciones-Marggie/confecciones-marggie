import "server-only";

import { correoAprobado, correoSolicitud, cuentaIncompleta, fotoValida, listaCorreos, nombreValido } from "@/lib/ingreso";
import { SEXOS, TIPOS_CUENTA, isOneOf } from "@/lib/personal";
import { selectAllRows } from "@/lib/supabase/select-all";
import { createClient } from "@/lib/supabase/server";
import { correoConectado, enviarCorreos, type Correo } from "@/services/correo";
import { cleanCuenta, cleanEmpleado, cleanPago, cleanPersona, friendly } from "@/services/personal";
import type { Database } from "@/types/database";
import type { EmpleadoInput, PagoInput } from "@/types/personal";
import type { Solicitud, SolicitudInput } from "@/types/solicitudes";

/**
 * Ingreso de personal: la persona nueva envía su solicitud sin entrar a la
 * app (la RLS solo la deja insertar) y quien tiene Planilla la aprueba.
 */

type Row = Omit<Database["public"]["Tables"]["solicitudes_ingreso"]["Row"], "foto_cedula" | "resuelta_por">;

// Sin la foto: pesa, y solo hace falta al abrir una solicitud.
const COLUMNAS =
  "id, nombre, apellido, cedula, fecha_nacimiento, sexo, telefono, correo, direccion, emergencia_nombre, emergencia_parentesco, emergencia_telefono, jubilado, banco, tipo_cuenta, numero_cuenta, estado, empleado_id, resuelta_at, resuelta_por_nombre, created_at";

function clara(error: { code?: string; message: string }): Error {
  if (error.message.includes("INGRESO_TOPE")) return new Error("Hoy ya se recibieron muchas solicitudes. Avísale a la oficina e intenta mañana");
  if (error.message.includes("INGRESO_RESUELTA")) return new Error("Esta solicitud ya la aprobó o la rechazó otra persona");
  if (error.message.includes("INGRESO_YA_ACTIVO")) return new Error("Esa cédula ya está activa en Personal");
  return friendly(error);
}

/** Guarda la solicitud y devuelve el nombre ya limpio (para el aviso). */
export async function enviarSolicitud(input: SolicitudInput): Promise<string> {
  const persona = cleanPersona(input);
  if (!nombreValido(persona.nombre) || !nombreValido(persona.apellido)) throw new Error("El nombre y el apellido solo llevan letras");
  const { fecha_nacimiento, telefono, direccion, emergencia_nombre, emergencia_telefono } = persona;
  if (!fecha_nacimiento || !telefono || !direccion || !emergencia_nombre || !emergencia_telefono) throw new Error("Faltan datos obligatorios");
  if (cuentaIncompleta(input)) throw new Error("Escoge el banco y el tipo de cuenta");
  if (!fotoValida(input.foto)) throw new Error("Falta la foto de la cédula");
  const supabase = await createClient();
  const { error } = await supabase
    .from("solicitudes_ingreso")
    .insert({ id: input.id, ...persona, fecha_nacimiento, telefono, direccion, emergencia_nombre, emergencia_telefono, ...cleanCuenta(input), foto_cedula: input.foto });
  // 23505: es el mismo envío, que ya había llegado.
  if (error && error.code !== "23505") throw clara(error);
  return `${persona.nombre} ${persona.apellido}`;
}

export async function getSolicitudes(): Promise<Solicitud[]> {
  const supabase = await createClient();
  const rows = await selectAllRows<Row>((from, to) => supabase.from("solicitudes_ingreso").select(COLUMNAS).order("created_at", { ascending: false }).order("id").range(from, to));
  return rows.map((r) => ({
    id: r.id,
    estado: r.estado as Solicitud["estado"],
    nombre: r.nombre,
    apellido: r.apellido,
    cedula: r.cedula,
    fechaNacimiento: r.fecha_nacimiento,
    sexo: isOneOf(SEXOS, r.sexo) ? r.sexo : "",
    telefono: r.telefono,
    correo: r.correo ?? "",
    direccion: r.direccion,
    emergenciaNombre: r.emergencia_nombre,
    emergenciaParentesco: r.emergencia_parentesco ?? "",
    emergenciaTelefono: r.emergencia_telefono,
    jubilado: r.jubilado,
    banco: r.banco ?? "",
    tipoCuenta: isOneOf(TIPOS_CUENTA, r.tipo_cuenta) ? r.tipo_cuenta : "",
    numeroCuenta: r.numero_cuenta ?? "",
    empleadoId: r.empleado_id,
    creadaAt: r.created_at,
    resueltaAt: r.resuelta_at,
    resueltaPor: r.resuelta_por_nombre,
  }));
}

/** Para el indicador del menú. Si falla, el menú sale sin número: no tumba la app. */
export async function contarPendientes(): Promise<number> {
  const supabase = await createClient();
  const { count } = await supabase.from("solicitudes_ingreso").select("id", { count: "exact", head: true }).eq("estado", "pendiente");
  return count ?? 0;
}

export async function getFotoCedula(id: string): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("solicitudes_ingreso").select("foto_cedula").eq("id", id).maybeSingle();
  if (error) throw clara(error);
  return data?.foto_cedula ?? null;
}

/** Crea (o reactiva) la ficha con su pago. Devuelve el id de la ficha. */
export async function aprobarSolicitud(id: string, empleado: EmpleadoInput, pago: PagoInput): Promise<string> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("aprobar_solicitud", { p_id: id, p_empleado: cleanEmpleado({ ...empleado, activo: true }), p_pago: cleanPago(pago) });
  if (error) throw clara(error);
  return data;
}

export async function rechazarSolicitud(id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("solicitudes_ingreso").update({ estado: "rechazada" }).eq("id", id);
  if (error) throw clara(error);
}

// ---------------------------------------------------------------- Avisos por correo

// En una variable y no en la lista de usuarios: el formulario es público y no
// puede leer correos; además puede avisar a quien no usa la app.
const destinatarios = () => listaCorreos(process.env.AVISOS_INGRESO);
export const avisosConectados = () => correoConectado() && destinatarios().length > 0;

/** Un aviso que falla no deshace nada: devuelve false y queda en el registro del servidor. */
async function avisar(correo: Omit<Correo, "to">): Promise<boolean> {
  if (!avisosConectados()) return false;
  try {
    await enviarCorreos([{ to: destinatarios(), ...correo }]);
    return true;
  } catch (err) {
    console.error("Aviso de ingreso no enviado:", err);
    return false;
  }
}

export const avisarSolicitud = (nombre: string) => avisar(correoSolicitud(nombre));
export const avisarAprobado = (p: Parameters<typeof correoAprobado>[0]) => avisar(correoAprobado(p));
