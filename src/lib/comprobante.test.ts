import { describe, expect, it } from "vitest";

import { correoComprobante, filasComprobante, porEnviar } from "./comprobante";
import type { Linea } from "@/services/planilla";

const linea: Linea = {
  id: "1", empleadoId: "1", numero: 7, nombre: "Prueba, Ana <b>", cedula: "8-000-1", correo: "ana@ejemplo.com", enviadoA: null,
  vinculo: "planilla", formaPago: "hora", tarifaHoraCents: 313, sueldoMensualCents: null, horas: 40, horasAMano: false, diasDescontados: 0,
  ajusteCents: 500, ajusteMotivo: "Bono", brutoCents: 13_020, cssCents: 1_269, seCents: 163, isrCents: 0, descuentosCents: 2_000, netoCents: 9_588, sinCuenta: false,
  descuentos: [
    { id: "a", tipo: "financiera", acreedor: "Fin", debidoCents: 2_000, montoCents: 2_000 },
    { id: "c", tipo: "financiera", acreedor: "Fin 2", debidoCents: 1_000, montoCents: 0, motivo: "no_alcanzo" },
    { id: "b", tipo: "personal", acreedor: "Banco", debidoCents: 900, montoCents: 0, motivo: "quinta_semana" },
  ],
};
const pago = { tipo: "semanal" as const, desde: "2026-12-31", hasta: "2027-01-06", fechaPago: "2027-01-08" };
const suma = (f: [string, number][]) => f.reduce((s, [, c]) => s + c, 0);

describe("comprobante", () => {
  it("lo que gana suma el bruto, y menos los descuentos da el neto", () => {
    const { gana, descuenta } = filasComprobante("semanal", linea);
    expect(suma(gana)).toBe(linea.brutoCents);
    expect(suma(gana) - suma(descuenta)).toBe(linea.netoCents);
    expect(descuenta.map(([l]) => l)).toEqual(["Seguro Social 9.75 %", "Seguro Educativo 1.25 %", "Fin", "Fin 2 (el pago no alcanzó para $10.00)"]);
  });
  it("sueldo fijo con un día descontado", () => {
    const l = { ...linea, formaPago: "fijo" as const, sueldoMensualCents: 70_000, diasDescontados: 1, ajusteCents: 0 };
    expect(suma(filasComprobante("quincenal", l).gana)).toBe(35_000 - 2_333);
  });
  it("se envía una vez; si cambia el correo, otra vez; sin pago o sin correo, no", () => {
    expect(porEnviar(linea)).toBe(true);
    expect(porEnviar({ ...linea, enviadoA: "ana@ejemplo.com" })).toBe(false);
    expect(porEnviar({ ...linea, enviadoA: "vieja@ejemplo.com" })).toBe(true);
    expect(porEnviar({ ...linea, correo: null })).toBe(false);
    expect(porEnviar({ ...linea, brutoCents: 0 })).toBe(false);
  });
  it("el correo escapa el texto y no lleva la cédula", () => {
    const { html, text } = correoComprobante(pago, linea);
    expect(html).toContain("Ana &lt;b&gt;");
    expect(html).toContain("$95.88");
    expect(html + text).not.toContain("8-000-1");
  });
});
