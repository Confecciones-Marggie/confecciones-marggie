import type { Area, FormaPago, Frecuencia, Horario, Sexo, TipoContrato, TipoCuenta, Vinculo } from "@/lib/personal";

export interface Cargo {
  id: string;
  nombre: string;
  area: Area;
  horario: Horario;
  activo: boolean;
  /** Cuántas personas lo tienen (activas o no). */
  empleados: number;
}

export interface Empleado {
  id: string;
  numero: number | null;
  nombre: string;
  apellido: string;
  cedula: string;
  fechaNacimiento: string | null;
  sexo: Sexo | null;
  telefono: string | null;
  correo: string | null;
  direccion: string | null;
  emergenciaNombre: string | null;
  emergenciaParentesco: string | null;
  emergenciaTelefono: string | null;
  fechaIngreso: string;
  cargoId: string;
  cargoNombre: string;
  /** Sale del cargo. */
  area: Area;
  horario: Horario;
  vinculo: Vinculo;
  frecuencia: Frecuencia;
  jubilado: boolean;
  tipoContrato: TipoContrato | null;
  activo: boolean;
  fechaSalida: string | null;
  notas: string | null;
}

/** Lo que la persona sabe de sí misma (también lo llena en /ingreso). */
export interface PersonaInput {
  nombre: string;
  apellido: string;
  cedula: string;
  fechaNacimiento: string;
  sexo: Sexo | "";
  telefono: string;
  correo: string;
  direccion: string;
  emergenciaNombre: string;
  emergenciaParentesco: string;
  emergenciaTelefono: string;
  jubilado: boolean;
}

/** Lo que manda el formulario (textos tal cual; el servidor los limpia y valida). */
export interface EmpleadoInput extends PersonaInput {
  numero: string;
  fechaIngreso: string;
  cargoId: string;
  horario: Horario | "";
  vinculo: Vinculo;
  frecuencia: Frecuencia | "";
  tipoContrato: TipoContrato | "";
  activo: boolean;
  fechaSalida: string;
  notas: string;
}

/** El dinero de una persona (solo Planilla). */
export interface EmpleadoPago {
  formaPago: FormaPago;
  tarifaHoraCents: number | null;
  sueldoMensualCents: number | null;
  banco: string | null;
  tipoCuenta: TipoCuenta | null;
  numeroCuenta: string | null;
  idBeneficiario: string | null;
}

export interface CuentaInput {
  banco: string;
  tipoCuenta: TipoCuenta | "";
  numeroCuenta: string;
}

export interface PagoInput extends CuentaInput {
  formaPago: FormaPago;
  tarifaHora: string;
  sueldoMensual: string;
  idBeneficiario: string;
}

export interface CargoInput {
  nombre: string;
  area: Area;
  horario: Horario;
  activo: boolean;
}
