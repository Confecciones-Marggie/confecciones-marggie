import "server-only";

import { createClient } from "@/lib/supabase/server";
import { selectAllRows } from "@/lib/supabase/select-all";
import { isOneOf, type FormaPago, type Vinculo } from "@/lib/personal";
import {
  TIPOS_PLANILLA,
  calcularLinea,
  entraEnPlanilla,
  esQuintaSemana,
  periodoDe,
  type DescuentoAplicado,
  type DescuentoVigente,
  type TipoDescuento,
  type TipoPlanilla,
} from "@/lib/planilla";
import { filasAch } from "@/lib/banco";
import { hoyPanama } from "@/lib/format";
import { getFeriados, marcarCambio, type Feriado } from "@/services/feriados";
import { alCargar, calcularPersona, esCambio, faltaMarcar, feriadosDe, horasFeriados, trabajaronFeriado, type MotivoRevisar, type Ponchada } from "@/lib/ponchadas";
import type { Horario } from "@/lib/personal";
import type { Database, Json } from "@/types/database";

/**
 * Capa de datos de Planilla: cada pago y sus líneas. El cálculo vive en
 * `lib/planilla` (con pruebas); aquí se leen las fichas y los descuentos, se
 * calcula y se guarda. La RLS exige el módulo Planilla; la base impide tocar
 * una planilla cerrada.
 */

type PlanillaRow = Database["public"]["Tables"]["planillas"]["Row"];
type LineaRow = Database["public"]["Tables"]["planilla_lineas"]["Row"];

export interface PlanillaResumen {
  id: string;
  tipo: TipoPlanilla;
  desde: string;
  hasta: string;
  fechaPago: string;
  estado: "borrador" | "cerrada";
  personas: number;
  netoCents: number;
}

export interface Linea {
  id: string;
  empleadoId: string;
  numero: number | null;
  nombre: string;
  cedula: string;
  correo: string | null;
  /** A qué correo se le mandó ya su comprobante. */
  enviadoA: string | null;
  vinculo: Vinculo;
  formaPago: FormaPago;
  tarifaHoraCents: number | null;
  sueldoMensualCents: number | null;
  horas: number;
  /** Corregidas por Lil: cargar ponchadas no las cambia. */
  horasAMano: boolean;
  diasDescontados: number;
  ajusteCents: number;
  ajusteMotivo: string | null;
  brutoCents: number;
  cssCents: number;
  seCents: number;
  isrCents: number;
  descuentosCents: number;
  netoCents: number;
  descuentos: DescuentoAplicado[];
  sinCuenta: boolean;
}

export interface PlanillaDetalle extends PlanillaResumen {
  quintaSemana: boolean;
  /** Los feriados que se descansan (y se pagan) en este período. */
  feriados: Feriado[];
  lineas: Linea[];
}

function fail(error: { message: string }): never {
  throw new Error(error.message);
}

const enPeriodo = (fs: Feriado[], p: { desde: string; hasta: string }) => fs.filter((f) => f.seDescansa >= p.desde && f.seDescansa <= p.hasta);

/** Lo que se paga depende de quiénes cambiaron el feriado: sin eso no se sigue. */
function exigirMarcados(tipo: TipoPlanilla, fs: Feriado[]): void {
  if (tipo !== "semanal" && tipo !== "honorarios") return;
  const f = fs.find((x) => faltaMarcar(x, hoyPanama()));
  if (f) throw new Error(`Falta marcar quiénes cambiaron «${f.nombre}»: hazlo en Settings → Feriados`);
}

const resumen = (p: PlanillaRow, lineas: Pick<LineaRow, "neto_cents">[]): PlanillaResumen => ({
  id: p.id,
  tipo: p.tipo as TipoPlanilla,
  desde: p.desde,
  hasta: p.hasta,
  fechaPago: p.fecha_pago,
  estado: p.estado as PlanillaResumen["estado"],
  personas: lineas.length,
  netoCents: lineas.reduce((s, l) => s + l.neto_cents, 0),
});

export async function getPlanillas(): Promise<PlanillaResumen[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("planillas").select("*, planilla_lineas(neto_cents)").order("desde", { ascending: false }).order("tipo").limit(200);
  if (error) fail(error);
  return (data ?? []).map((p) => resumen(p, p.planilla_lineas));
}

export async function getPlanilla(id: string): Promise<PlanillaDetalle | null> {
  const supabase = await createClient();
  const { data: p, error } = await supabase.from("planillas").select("*").eq("id", id).maybeSingle();
  if (error) fail(error);
  if (!p) return null;
  const rows = await selectAllRows<LineaRow & { empleados: { numero: number | null; nombre: string; apellido: string; cedula: string; correo: string | null } | null; comprobante_envios: { correo: string } | null }>((from, to) =>
    supabase.from("planilla_lineas").select("*, empleados(numero, nombre, apellido, cedula, correo), comprobante_envios(correo)").eq("planilla_id", id).order("id").range(from, to)
  );
  const lineas: Linea[] = rows
    .map((l) => ({
      id: l.id,
      empleadoId: l.empleado_id,
      numero: l.empleados?.numero ?? null,
      nombre: l.empleados ? `${l.empleados.apellido}, ${l.empleados.nombre}` : "",
      cedula: l.empleados?.cedula ?? "",
      correo: l.empleados?.correo ?? null,
      enviadoA: l.comprobante_envios?.correo ?? null,
      vinculo: l.vinculo as Vinculo,
      formaPago: l.forma_pago as FormaPago,
      tarifaHoraCents: l.tarifa_hora_cents,
      sueldoMensualCents: l.sueldo_mensual_cents,
      horas: Number(l.horas),
      horasAMano: l.horas_a_mano,
      diasDescontados: Number(l.dias_descontados),
      ajusteCents: l.ajuste_cents,
      ajusteMotivo: l.ajuste_motivo,
      brutoCents: l.bruto_cents,
      cssCents: l.css_cents,
      seCents: l.se_cents,
      isrCents: l.isr_cents,
      descuentosCents: l.descuentos_cents,
      netoCents: l.neto_cents,
      descuentos: (l.descuentos as unknown as DescuentoAplicado[]) ?? [],
      sinCuenta: !l.numero_cuenta,
    }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  const r = resumen(p, rows);
  return { ...r, quintaSemana: esQuintaSemana(r.tipo, r), feriados: enPeriodo(await getFeriados(), r).filter((f) => r.tipo !== "honorarios" || f.cambiaron?.length), lineas };
}

/** Los descuentos que tocan en un pago con esta fecha (regla 40), por persona. */
async function descuentosVigentes(empleadoIds: string[], fechaPago: string): Promise<Map<string, DescuentoVigente[]>> {
  const supabase = await createClient();
  const rows = await selectAllRows<Database["public"]["Tables"]["descuentos"]["Row"]>((from, to) =>
    supabase.from("descuentos").select("*").in("empleado_id", empleadoIds).order("id").range(from, to)
  );
  const out = new Map<string, DescuentoVigente[]>();
  for (const d of rows) {
    const vigente =
      (!d.desde || d.desde <= fechaPago) && (!d.terminado_el || fechaPago < d.terminado_el) && (d.saldo_cents == null || d.saldo_cents > 0);
    if (!vigente) continue;
    const list = out.get(d.empleado_id) ?? [];
    list.push({
      id: d.id,
      tipo: d.tipo as TipoDescuento,
      acreedor: d.acreedor,
      montoCents: d.monto_cents,
      saldoCents: d.saldo_cents,
      desde: d.desde,
      createdAt: d.created_at,
    });
    out.set(d.empleado_id, list);
  }
  return out;
}

/** Calcula y guarda las líneas dadas (todas de la misma planilla). */
async function recalcular(p: PlanillaRow, lineas: LineaRow[]): Promise<void> {
  if (lineas.length === 0) return;
  const tipo = p.tipo as TipoPlanilla;
  const quinta = esQuintaSemana(tipo, { desde: p.desde, hasta: p.hasta, fechaPago: p.fecha_pago });
  const vigentes = await descuentosVigentes([...new Set(lineas.map((l) => l.empleado_id))], p.fecha_pago);
  const updates = lineas.map((l) => {
    const c = calcularLinea({
      tipo,
      vinculo: l.vinculo as Vinculo,
      formaPago: l.forma_pago as FormaPago,
      tarifaHoraCents: l.tarifa_hora_cents,
      sueldoMensualCents: l.sueldo_mensual_cents,
      horas: Number(l.horas),
      diasDescontados: Number(l.dias_descontados),
      ajusteCents: l.ajuste_cents,
      descuentos: vigentes.get(l.empleado_id) ?? [],
      quintaSemana: quinta,
    });
    return {
      ...l,
      bruto_cents: c.brutoCents,
      css_cents: c.cssCents,
      se_cents: c.seCents,
      isr_cents: c.isrCents,
      descuentos_cents: c.descuentosCents,
      neto_cents: c.netoCents,
      descuentos: c.descuentos as unknown as NonNullable<Json>,
    };
  });
  const supabase = await createClient();
  const { error } = await supabase.from("planilla_lineas").upsert(updates, { onConflict: "id" });
  if (error) fail(error);
}

async function planillaRow(id: string): Promise<PlanillaRow> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("planillas").select("*").eq("id", id).single();
  if (error) fail(error);
  return data;
}

/**
 * Arma un pago nuevo: el período que contiene `fecha`, con una línea por
 * cada persona activa que entra en ese tipo. Las horas empiezan con los
 * feriados del período (el resto lo pone Lil o el archivo del reloj); el
 * sueldo fijo ya sale calculado.
 */
export async function crearPlanilla(tipoRaw: string, fecha: string): Promise<string> {
  if (!isOneOf(TIPOS_PLANILLA, tipoRaw)) throw new Error("Escoge el tipo de planilla");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) throw new Error("Escoge una fecha");
  const tipo = tipoRaw;
  const feriados = await getFeriados();
  const per = periodoDe(tipo, fecha, feriados.flatMap((f) => [f.fecha, f.seDescansa]));
  const anio = per.hasta.slice(0, 4);
  if (!feriados.some((f) => f.fecha.startsWith(anio))) throw new Error(`Falta el calendario de feriados de ${anio}: agrégalo en Settings → Feriados`);
  // Si el feriado cae en este mismo período, se marca al cargar sus ponchadas, y para eso la planilla tiene que existir.
  exigirMarcados(tipo, enPeriodo(feriados, per).filter((f) => f.fecha < per.desde));
  const supabase = await createClient();
  const { data: p, error } = await supabase
    .from("planillas")
    .insert({ tipo, desde: per.desde, hasta: per.hasta, fecha_pago: per.fechaPago })
    .select("*")
    .single();
  if (error) {
    if (error.code === "23505") throw new Error("Esa planilla ya existe: ábrela desde la lista");
    fail(error);
  }

  const empleados = await selectAllRows<Database["public"]["Tables"]["empleados"]["Row"] & { empleado_pago: Database["public"]["Tables"]["empleado_pago"]["Row"] | null }>(
    (from, to) => supabase.from("empleados").select("*, empleado_pago(*)").eq("activo", true).order("id").range(from, to)
  );
  const lineas = empleados
    .filter((e) => e.empleado_pago && entraEnPlanilla(tipo, { vinculo: e.vinculo as Vinculo, frecuencia: e.frecuencia as "semanal" }))
    // Quien entró después del período no va en este pago.
    .filter((e) => e.fecha_ingreso <= per.hasta)
    .map((e) => ({
      planilla_id: p.id,
      empleado_id: e.id,
      vinculo: e.vinculo,
      forma_pago: e.empleado_pago!.forma_pago,
      horas: e.empleado_pago!.forma_pago === "hora" ? horasFeriados(e.horario as Horario, feriadosDe(feriados, { id: e.id, vinculo: e.vinculo, fechaIngreso: e.fecha_ingreso }, per)) : 0,
      tarifa_hora_cents: e.empleado_pago!.tarifa_hora_cents,
      sueldo_mensual_cents: e.empleado_pago!.sueldo_mensual_cents,
      banco: e.empleado_pago!.banco,
      tipo_cuenta: e.empleado_pago!.tipo_cuenta,
      numero_cuenta: e.empleado_pago!.numero_cuenta,
    }));
  if (lineas.length) {
    const { data: ins, error: e2 } = await supabase.from("planilla_lineas").insert(lineas).select("*");
    if (e2) {
      await supabase.from("planillas").delete().eq("id", p.id);
      fail(e2);
    }
    await recalcular(p, ins ?? []);
  }
  return p.id;
}

export interface LineaInput {
  horas: number;
  diasDescontados: number;
  ajusteCents: number;
  ajusteMotivo: string;
}

export async function updateLinea(lineaId: string, input: LineaInput): Promise<void> {
  const horas = Math.round(input.horas * 100) / 100;
  if (!Number.isFinite(horas) || horas < 0 || horas > 200) throw new Error("Las horas deben estar entre 0 y 200");
  const dias = Math.round(input.diasDescontados * 10) / 10;
  if (!Number.isFinite(dias) || dias < 0 || dias > 31) throw new Error("Los días deben estar entre 0 y 31");
  if (!Number.isInteger(input.ajusteCents) || Math.abs(input.ajusteCents) >= 10_000_000) throw new Error("El ajuste no es válido");
  const motivo = input.ajusteMotivo.trim().slice(0, 300) || null;
  if (input.ajusteCents !== 0 && !motivo) throw new Error("Escribe el motivo del ajuste");

  const supabase = await createClient();
  const { data: antes, error: e1 } = await supabase.from("planilla_lineas").select("horas, horas_a_mano").eq("id", lineaId).single();
  if (e1) fail(e1);
  const { data: l, error } = await supabase
    .from("planilla_lineas")
    .update({ horas, horas_a_mano: antes.horas_a_mano || Number(antes.horas) !== horas, dias_descontados: dias, ajuste_cents: input.ajusteCents, ajuste_motivo: input.ajusteCents ? motivo : null })
    .eq("id", lineaId)
    .select("*")
    .single();
  if (error) fail(error);
  await recalcular(await planillaRow(l.planilla_id), [l]);
}

/** Quita la corrección a mano: la línea vuelve a las horas del reloj. */
export async function usarHorasReloj(lineaId: string, horas: number): Promise<void> {
  if (!Number.isFinite(horas) || horas < 0 || horas > 200) throw new Error("Las horas deben estar entre 0 y 200");
  const supabase = await createClient();
  const { data: l, error } = await supabase.from("planilla_lineas").update({ horas, horas_a_mano: false }).eq("id", lineaId).select("*").single();
  if (error) fail(error);
  await recalcular(await planillaRow(l.planilla_id), [l]);
}

/** Vuelve a calcular todo el pago, con los descuentos y las cuentas de banco como están hoy en las fichas. */
export async function recalcularPlanilla(id: string): Promise<void> {
  const supabase = await createClient();
  const p = await planillaRow(id);
  const rows = await selectAllRows<LineaRow>((from, to) => supabase.from("planilla_lineas").select("*").eq("planilla_id", id).order("id").range(from, to));
  const { data: pagos, error } = await supabase
    .from("empleado_pago")
    .select("empleado_id, banco, tipo_cuenta, numero_cuenta")
    .in("empleado_id", rows.map((l) => l.empleado_id));
  if (error) fail(error);
  const cuentas = new Map(pagos.map((c) => [c.empleado_id, c]));
  await recalcular(p, rows.map((l) => ({ ...l, ...cuentas.get(l.empleado_id) })));
}

export async function cerrarPlanilla(id: string): Promise<void> {
  const p = await planillaRow(id);
  exigirMarcados(p.tipo as TipoPlanilla, (await getFeriados()).filter((f) => [f.fecha, f.seDescansa].some((d) => d >= p.desde && d <= p.hasta)));
  await recalcularPlanilla(id);
  const supabase = await createClient();
  const { error } = await supabase.rpc("cerrar_planilla", { p_id: id });
  if (error) fail(error);
}

/** Solo un borrador; la base impide borrar una cerrada. */
export async function eliminarPlanilla(id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("planillas").delete().eq("id", id);
  if (error) fail(error);
}

export interface ResumenPonchadas {
  actualizadas: number;
  /** Corregidas a mano que se dejaron como estaban, aunque el reloj dice otra cosa. */
  respetadas: { lineaId: string; nombre: string; horas: number; reloj: number }[];
  fueraDelPeriodo: number;
  /** Cobran por hora en este pago y no tienen ninguna ponchada en el período. */
  sinPonchadas: string[];
  /** Números del reloj que no son de nadie en este pago. */
  sinFicha: { numero: number; nombre: string }[];
  /** Feriados cambiados que se marcaron con estas ponchadas: cuántos los trabajaron. */
  cambios: { nombre: string; fecha: string; personas: number }[];
  revisar: { nombre: string; fecha: string; entrada: number; salida: number; horas: number; motivo: MotivoRevisar }[];
}

/** Marca en `feriados` y en la base quiénes trabajaron los del período que siguen sin marcar. Lo ya marcado no se toca. */
async function marcarConReloj(feriados: Feriado[], p: { desde: string; hasta: string }, ponchadas: Ponchada[]): Promise<ResumenPonchadas["cambios"]> {
  const faltan = feriados.filter((f) => esCambio(f) && !f.cambiaron && f.fecha >= p.desde && f.fecha <= p.hasta);
  if (faltan.length === 0) return [];
  const supabase = await createClient();
  const personas = await selectAllRows<{ id: string; numero: number | null; horario: string }>((from, to) =>
    supabase.from("empleados").select("id, numero, horario").eq("activo", true).eq("frecuencia", "semanal").order("id").range(from, to)
  );
  const cambios: ResumenPonchadas["cambios"] = [];
  for (const f of faltan) {
    const ids = trabajaronFeriado(f.fecha, ponchadas, personas.map((e) => ({ ...e, horario: e.horario as Horario })));
    // Nadie ese día: el archivo está incompleto o no se cambió. Que lo decida una persona.
    if (ids.length === 0) continue;
    await marcarCambio(f.id, ids);
    f.cambiaron = ids;
    cambios.push({ nombre: f.nombre, fecha: f.fecha, personas: ids.length });
  }
  return cambios;
}

/**
 * Las ponchadas del archivo del reloj → las horas de cada quien en este pago
 * (reglas C). Los días «por revisar» cuentan lo seguro y se listan para que
 * Lil los corrija en la línea. Lo que ella ya corrigió a mano no se toca.
 */
export async function importarPonchadas(id: string, ponchadas: Ponchada[]): Promise<ResumenPonchadas> {
  const p = await planillaRow(id);
  if (p.estado !== "borrador") throw new Error("Esta planilla ya está cerrada");
  const supabase = await createClient();
  const rows = await selectAllRows<LineaRow & { empleados: { numero: number | null; horario: string; nombre: string; apellido: string; fecha_ingreso: string } | null }>((from, to) =>
    supabase.from("planilla_lineas").select("*, empleados(numero, horario, nombre, apellido, fecha_ingreso)").eq("planilla_id", id).order("id").range(from, to)
  );
  const feriados = await getFeriados();
  const cambios = await marcarConReloj(feriados, p, ponchadas);
  const delPeriodo = ponchadas.filter((x) => x.fecha >= p.desde && x.fecha <= p.hasta);
  const porNumero = new Map<number, Ponchada[]>();
  for (const x of delPeriodo) porNumero.set(x.numero, [...(porNumero.get(x.numero) ?? []), x]);

  const resumen: ResumenPonchadas = { actualizadas: 0, respetadas: [], fueraDelPeriodo: ponchadas.length - delPeriodo.length, sinPonchadas: [], sinFicha: [], cambios, revisar: [] };
  const cambiadas: LineaRow[] = [];
  const usados = new Set<number>();
  for (const { empleados: e, ...l } of rows) {
    if (l.forma_pago !== "hora" || !e) continue;
    const nombre = `${e.apellido}, ${e.nombre}`;
    const ps = (e.numero != null && porNumero.get(e.numero)) || [];
    if (ps.length) usados.add(e.numero!);
    else if (l.horas_a_mano) continue;
    else {
      resumen.sinPonchadas.push(nombre);
      // Solo le quedan los feriados, que pueden haber cambiado al marcar quiénes. Con más horas que eso, vienen de otro archivo: no se tocan.
      const tope = horasFeriados(e.horario as Horario, feriados.flatMap((f) => [f.fecha, f.seDescansa]).filter((d, i, a) => d >= p.desde && d <= p.hasta && a.indexOf(d) === i));
      if (Number(l.horas) > tope) continue;
    }
    const r = calcularPersona(e.horario as Horario, ps, feriadosDe(feriados, { id: l.empleado_id, vinculo: l.vinculo, fechaIngreso: e.fecha_ingreso }, p));
    const que = alCargar({ horas: Number(l.horas), aMano: l.horas_a_mano }, r.horas);
    if (que === "respetar") resumen.respetadas.push({ lineaId: l.id, nombre, horas: Number(l.horas), reloj: r.horas });
    if (que !== "cargar") continue;
    for (const d of r.dias) if (d.revisar) resumen.revisar.push({ nombre, fecha: d.fecha, entrada: d.entrada, salida: d.salida, horas: d.horas, motivo: d.revisar });
    cambiadas.push({ ...l, horas: r.horas });
    if (ps.length) resumen.actualizadas++;
  }
  for (const [numero, ps] of porNumero) if (!usados.has(numero)) resumen.sinFicha.push({ numero, nombre: ps[0].nombre });
  await recalcular(p, cambiadas);
  resumen.sinPonchadas.sort((a, b) => a.localeCompare(b, "es"));
  resumen.respetadas.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  resumen.sinFicha.sort((a, b) => a.numero - b.numero);
  resumen.revisar.sort((a, b) => a.nombre.localeCompare(b.nombre, "es") || a.fecha.localeCompare(b.fecha));
  return resumen;
}

/** El archivo de Banco General de una planilla cerrada (regla 53): las filas y quién queda fuera. */
export async function getArchivoBanco(id: string) {
  const p = await planillaRow(id);
  if (p.estado !== "cerrada") throw new Error("Cierra la planilla antes de sacar el archivo del banco");
  const supabase = await createClient();
  const rows = await selectAllRows<
    LineaRow & { empleados: { nombre: string; apellido: string; cedula: string; empleado_pago: { id_beneficiario: string | null } | null } | null }
  >((from, to) =>
    supabase.from("planilla_lineas").select("*, empleados(nombre, apellido, cedula, empleado_pago(id_beneficiario))").eq("planilla_id", id).order("id").range(from, to)
  );
  return filasAch(
    rows
      .map((l) => ({
        nombre: l.empleados?.nombre ?? "",
        apellido: l.empleados?.apellido ?? "",
        cedula: l.empleados?.cedula ?? "",
        idBeneficiario: l.empleados?.empleado_pago?.id_beneficiario ?? null,
        banco: l.banco,
        tipoCuenta: l.tipo_cuenta,
        numeroCuenta: l.numero_cuenta,
        netoCents: l.neto_cents,
      }))
      .sort((a, b) => a.apellido.localeCompare(b.apellido, "es") || a.nombre.localeCompare(b.nombre, "es"))
  );
}
