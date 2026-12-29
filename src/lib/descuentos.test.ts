import { describe, expect, it } from "vitest";

import { estaTerminado, limpiarDescuento, type DescuentoInput } from "./descuentos";

const base: DescuentoInput = { tipo: "interno", acreedor: " Anticipo ", monto: "25", saldo: "100", pendiente: "", desde: "2027-01-07", terminadoEl: "", notas: "" };

describe("limpiarDescuento", () => {
  it("un anticipo lleva saldo y monto en centavos", () => {
    expect(limpiarDescuento(base)).toMatchObject({ acreedor: "Anticipo", monto_cents: 2500, saldo_cents: 10000, terminado_el: null });
  });
  it("interno y Claudin sin saldo no se guardan: se descontarían sin fin", () => {
    expect(() => limpiarDescuento({ ...base, saldo: "" })).toThrow();
    expect(() => limpiarDescuento({ ...base, saldo: "0" })).toThrow();
    expect(limpiarDescuento({ ...base, saldo: "0", terminadoEl: "2027-02-05" }).saldo_cents).toBe(0);
  });
  it("un banco no lleva saldo y exige a quién se le paga", () => {
    expect(limpiarDescuento({ ...base, tipo: "financiera", acreedor: "X", saldo: "100" }).saldo_cents).toBeNull();
    expect(() => limpiarDescuento({ ...base, tipo: "financiera", acreedor: " " })).toThrow();
  });
  it("lo atrasado: solo en los que no llevan saldo; vacío es cero", () => {
    const banco = { ...base, tipo: "personal" as const, acreedor: "Banco" };
    expect(limpiarDescuento(banco).pendiente_cents).toBe(0);
    expect(limpiarDescuento({ ...banco, pendiente: "37.50" }).pendiente_cents).toBe(3750);
    expect(limpiarDescuento({ ...base, pendiente: "37.50" }).pendiente_cents).toBe(0);
    expect(() => limpiarDescuento({ ...banco, pendiente: "-1" })).toThrow();
  });
  it("rechaza montos y fechas inválidas", () => {
    expect(() => limpiarDescuento({ ...base, monto: "0" })).toThrow();
    expect(() => limpiarDescuento({ ...base, monto: "-5" })).toThrow();
    expect(() => limpiarDescuento({ ...base, desde: "7/1/27" })).toThrow();
  });
});

describe("estaTerminado", () => {
  it("con saldo cero o desde la fecha del paz y salvo", () => {
    expect(estaTerminado({ saldoCents: 0, terminadoEl: null }, "2027-01-08")).toBe(true);
    expect(estaTerminado({ saldoCents: null, terminadoEl: "2027-01-08" }, "2027-01-08")).toBe(true);
    expect(estaTerminado({ saldoCents: null, terminadoEl: "2027-01-09" }, "2027-01-08")).toBe(false);
  });
});
