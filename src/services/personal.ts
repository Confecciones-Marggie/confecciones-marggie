import "server-only";

import { createClient } from "@/lib/supabase/server";
import { selectAllRows } from "@/lib/supabase/select-all";
import {
  AREAS,
  EMAIL_RE,
  FORMAS_PAGO,
  FRECUENCIAS,
  HORARIOS,
  ISO_DATE_RE,
  SEXOS,
  TIPOS_CONTRATO,
  TIPOS_CUENTA,
  VINCULOS,
  isOneOf,
  normalizeCedula,
  normalizeCuenta,
  parseMoneyToCents,
  parseNumeroEmpleado,
  titleCaseName,
  type Area,
  type Horario,
} from "@/lib/personal";
import type { Database } from "@/types/database";
import type { Cargo, CargoInput, CuentaInput, Empleado, EmpleadoInput, EmpleadoPago, PagoInput, PersonaInput } from "@/types/personal";

/**
 * Capa de datos de Personal: cargos, empleados y el pago de cada uno. La
 * RLS decide quién ve qué (Personal: empleados y cargos; Planilla: pago).
 * Las funciones de escritura limpian y validan lo mismo que exige la base,
 * para que la persona nunca vea un mensaje técnico.
 */

type EmpleadoRow = Database["public"]["Tables"]["empleados"]["Row"] & {
  cargos: { nombre: string; area: string } | null;
};

const EMPLEADO_SELECT = "*, cargos(nombre, area)";

function toEmpleado(r: EmpleadoRow): Empleado {
  return {
    id: r.id,
    numero: r.numero,
    nombre: r.nombre,
    apellido: r.apellido,
    cedula: r.cedula,
    fechaNacimiento: r.fecha_nacimiento,
    sexo: isOneOf(SEXOS, r.sexo) ? r.sexo : null,
    telefono: r.telefono,
    correo: r.correo,
    direccion: r.direccion,
    emergenciaNombre: r.emergencia_nombre,
    emergenciaParentesco: r.emergencia_parentesco,
    emergenciaTelefono: r.emergencia_telefono,
    fechaIngreso: r.fecha_ingreso,
    cargoId: r.cargo_id,
    cargoNombre: r.cargos?.nombre ?? "",
    area: (r.cargos?.area ?? "taller") as Area,
    horario: r.horario as Horario,
    vinculo: r.vinculo as Empleado["vinculo"],
    frecuencia: r.frecuencia as Empleado["frecuencia"],
    jubilado: r.jubilado,
    tipoContrato: isOneOf(TIPOS_CONTRATO, r.tipo_contrato) ? r.tipo_contrato : null,
    activo: r.activo,
    fechaSalida: r.fecha_salida,
    notas: r.notas,
  };
}

/** Mensaje claro para los choques de unicidad. */
export function friendly(error: { code?: string; message: string }): Error {
  if (error.code === "23505") {
    if (error.message.includes("numero")) return new Error("Ese número de empleado ya lo tiene otra persona");
    if (error.message.includes("cedula")) return new Error("Esa cédula ya está registrada");
    if (error.message.includes("cargos_nombre")) return new Error("Ya hay un cargo con ese nombre");
  }
  if (error.code === "23503") return new Error("Ese cargo tiene personas: apágalo en vez de borrarlo");
  return new Error(error.message);
}

// ---------------------------------------------------------------- Cargos

export async function getCargos(): Promise<Cargo[]> {
  const supabase = await createClient();
  const [{ data, error }, empleados] = await Promise.all([
    supabase.from("cargos").select("*").order("nombre"),
    selectAllRows<{ cargo_id: string }>((from, to) => supabase.from("empleados").select("cargo_id").order("id").range(from, to)),
  ]);
  if (error) throw friendly(error);
  const count = new Map<string, number>();
  for (const e of empleados) count.set(e.cargo_id, (count.get(e.cargo_id) ?? 0) + 1);
  return (data ?? []).map((c) => ({
    id: c.id,
    nombre: c.nombre,
    area: c.area as Area,
    horario: c.horario as Horario,
    activo: c.activo,
    empleados: count.get(c.id) ?? 0,
  }));
}

function cleanCargo(input: CargoInput) {
  const nombre = input.nombre.trim().replace(/\s+/g, " ");
  if (!nombre) throw new Error("Pon el nombre del cargo");
  if (nombre.length > 60) throw new Error("El nombre del cargo es muy largo");
  if (!isOneOf(AREAS, input.area)) throw new Error("Escoge el área");
  if (!isOneOf(HORARIOS, input.horario)) throw new Error("Escoge el horario");
  return { nombre, area: input.area, horario: input.horario, activo: !!input.activo };
}

export async function createCargo(input: CargoInput): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("cargos").insert(cleanCargo(input));
  if (error) throw friendly(error);
}

export async function updateCargo(id: string, input: CargoInput): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("cargos").update(cleanCargo(input)).eq("id", id);
  if (error) throw friendly(error);
}

// ---------------------------------------------------------------- Empleados

export async function getEmpleados(): Promise<Empleado[]> {
  const supabase = await createClient();
  const rows = await selectAllRows<EmpleadoRow>((from, to) =>
    supabase.from("empleados").select(EMPLEADO_SELECT).order("apellido").order("nombre").order("id").range(from, to)
  );
  return rows.map(toEmpleado);
}

export async function getEmpleado(id: string): Promise<Empleado | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("empleados").select(EMPLEADO_SELECT).eq("id", id).maybeSingle();
  if (error) throw friendly(error);
  return data ? toEmpleado(data as EmpleadoRow) : null;
}

const opt = (s: string | null | undefined, max: number, what: string) => {
  const v = (s ?? "").trim().replace(/\s+/g, " ");
  if (v.length > max) throw new Error(`${what}: el texto es muy largo`);
  return v || null;
};
const optDate = (s: string | null | undefined, what: string) => {
  const v = (s ?? "").trim();
  if (!v) return null;
  if (!ISO_DATE_RE.test(v)) throw new Error(`${what}: fecha inválida`);
  return v;
};

/** Lo que la persona sabe de sí misma: lo comparten la ficha y el formulario público de ingreso. */
export function cleanPersona(input: PersonaInput) {
  const nombre = titleCaseName(input.nombre);
  const apellido = titleCaseName(input.apellido);
  if (!nombre || !apellido) throw new Error("Pon el nombre y el apellido");
  const cedula = normalizeCedula(input.cedula);
  if (!cedula) throw new Error("La cédula no es válida");
  const correo = opt(input.correo, 120, "Correo")?.toLowerCase() ?? null;
  if (correo && !EMAIL_RE.test(correo)) throw new Error("El correo no es válido");
  return {
    nombre,
    apellido,
    cedula,
    fecha_nacimiento: optDate(input.fechaNacimiento, "Fecha de nacimiento"),
    sexo: isOneOf(SEXOS, input.sexo) ? input.sexo : null,
    telefono: opt(input.telefono, 40, "Teléfono"),
    correo,
    direccion: opt(input.direccion, 200, "Dirección"),
    emergencia_nombre: opt(input.emergenciaNombre, 120, "Contacto de emergencia"),
    emergencia_parentesco: opt(input.emergenciaParentesco, 40, "Parentesco"),
    emergencia_telefono: opt(input.emergenciaTelefono, 40, "Teléfono de emergencia"),
    jubilado: !!input.jubilado,
  };
}

export function cleanEmpleado(input: EmpleadoInput) {
  const persona = cleanPersona(input);
  const numero = parseNumeroEmpleado(input.numero);
  if (Number.isNaN(numero)) throw new Error("El número de empleado debe ser un número (el del reloj)");
  const fechaIngreso = optDate(input.fechaIngreso, "Fecha de ingreso");
  if (!fechaIngreso) throw new Error("Pon la fecha de ingreso");
  const fechaSalida = input.activo ? null : optDate(input.fechaSalida, "Fecha de salida");
  if (fechaSalida && fechaSalida < fechaIngreso) throw new Error("La fecha de salida es antes de la de ingreso");
  if (!input.cargoId) throw new Error("Escoge el cargo");
  if (!isOneOf(HORARIOS, input.horario)) throw new Error("Escoge el horario");
  if (!isOneOf(VINCULOS, input.vinculo)) throw new Error("Escoge el vínculo");
  if (!isOneOf(FRECUENCIAS, input.frecuencia)) throw new Error("Escoge la frecuencia de pago");
  return {
    ...persona,
    numero,
    fecha_ingreso: fechaIngreso,
    cargo_id: input.cargoId,
    horario: input.horario,
    vinculo: input.vinculo,
    frecuencia: input.frecuencia,
    tipo_contrato: isOneOf(TIPOS_CONTRATO, input.tipoContrato) ? input.tipoContrato : null,
    activo: !!input.activo,
    fecha_salida: fechaSalida,
    notas: (input.notas ?? "").trim().slice(0, 2000) || null,
  };
}

export async function createEmpleado(input: EmpleadoInput): Promise<string> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("empleados").insert(cleanEmpleado(input)).select("id").single();
  if (error) throw friendly(error);
  return data.id;
}

export async function updateEmpleado(id: string, input: EmpleadoInput): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("empleados").update(cleanEmpleado(input)).eq("id", id);
  if (error) throw friendly(error);
}

// ---------------------------------------------------------------- Pago (Planilla)

export async function getPago(empleadoId: string): Promise<EmpleadoPago | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("empleado_pago").select("*").eq("empleado_id", empleadoId).maybeSingle();
  if (error) throw friendly(error);
  if (!data) return null;
  return {
    formaPago: data.forma_pago as EmpleadoPago["formaPago"],
    tarifaHoraCents: data.tarifa_hora_cents,
    sueldoMensualCents: data.sueldo_mensual_cents,
    banco: data.banco,
    tipoCuenta: isOneOf(TIPOS_CUENTA, data.tipo_cuenta) ? data.tipo_cuenta : null,
    numeroCuenta: data.numero_cuenta,
    idBeneficiario: data.id_beneficiario,
  };
}

export function cleanCuenta(input: CuentaInput) {
  const cuentaRaw = input.numeroCuenta.trim();
  const cuenta = normalizeCuenta(cuentaRaw);
  if (cuentaRaw && !cuenta) throw new Error("El número de cuenta no es válido");
  return { banco: opt(input.banco, 60, "Banco"), tipo_cuenta: isOneOf(TIPOS_CUENTA, input.tipoCuenta) ? input.tipoCuenta : null, numero_cuenta: cuenta };
}

export function cleanPago(input: PagoInput) {
  if (!isOneOf(FORMAS_PAGO, input.formaPago)) throw new Error("Escoge la forma de pago");
  const tarifa = parseMoneyToCents(input.tarifaHora);
  const sueldo = parseMoneyToCents(input.sueldoMensual);
  if (input.formaPago === "hora" && !tarifa) throw new Error("Pon la tarifa por hora");
  if (input.formaPago === "fijo" && !sueldo) throw new Error("Pon el sueldo mensual");
  return {
    forma_pago: input.formaPago,
    tarifa_hora_cents: input.formaPago === "hora" ? tarifa : null,
    sueldo_mensual_cents: input.formaPago === "fijo" ? sueldo : null,
    ...cleanCuenta(input),
    id_beneficiario: opt(input.idBeneficiario, 20, "ID del beneficiario")?.replace(/\s/g, "") ?? null,
  };
}

export async function savePago(empleadoId: string, input: PagoInput): Promise<void> {
  const row = { empleado_id: empleadoId, ...cleanPago(input) };
  const supabase = await createClient();
  const { error } = await supabase.from("empleado_pago").upsert(row, { onConflict: "empleado_id" });
  if (error) throw friendly(error);
}
