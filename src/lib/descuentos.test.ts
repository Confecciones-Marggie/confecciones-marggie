import { describe, expect, it } from "vitest";

import { avance, cuotasPorVenir, desdeSugerido, estaTerminado, limpiarDescuento, type DescuentoInput } from "./descuentos";

const base: DescuentoInput = { tipo: "interno", acreedor: " Anticipo ", monto: "25", saldo: "100", desde: "2027-01-07", terminadoEl: "", notas: "" };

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

describe("cuotasPorVenir", () => {
  const p = { tipo: "claudin" as const, montoCents: 2000, saldoCents: 9000, desde: null, terminadoEl: null };
  const fechas = (cs: { fechaPago: string; montoCents: number }[]) => cs.map((c) => [c.fechaPago, c.montoCents]);
  it("semanal: salta la quinta semana y la última cuota es lo que falta", () => {
    expect(fechas(cuotasPorVenir(p, "semanal", { hasta: "2026-12-31" }))).toEqual([
      ["2027-01-08", 2000],
      ["2027-01-15", 2000],
      ["2027-01-22", 2000],
      ["2027-02-05", 2000],
      ["2027-02-12", 1000],
    ]);
  });
  it("un interno sí se descuenta en la quinta semana", () => {
    expect(fechas(cuotasPorVenir({ ...p, tipo: "interno" }, "semanal", { hasta: "2027-01-20" }))[0]).toEqual(["2027-01-29", 2000]);
  });
  it("quincenal: desde la fecha puesta y hasta el fin puesto", () => {
    expect(fechas(cuotasPorVenir({ ...p, desde: "2027-01-20", terminadoEl: "2027-02-26" }, "quincenal", { hasta: "2026-12-31" }))).toEqual([
      ["2027-01-29", 2000],
      ["2027-02-15", 2000],
    ]);
  });
  it("sin saldo: solo el próximo", () => {
    expect(fechas(cuotasPorVenir({ ...p, tipo: "financiera", saldoCents: null }, "semanal", { hasta: "2026-12-31" }))).toEqual([["2027-01-08", 2000]]);
  });
});

describe("avance", () => {
  it("lo pagado sobre el total; sin saldo conocido no hay barra", () => {
    expect(avance({ saldoCents: 7500, descontadoCents: 2500 })).toBe(25);
    expect(avance({ saldoCents: null, descontadoCents: 2500 })).toBeNull();
  });
});

it("un anticipo dado jueves o viernes se descuenta la otra semana; lo demás, desde hoy", () => {
  expect(desdeSugerido("interno", "2027-01-07")).toBe("2027-01-09"); // jueves
  expect(desdeSugerido("interno", "2027-01-08")).toBe("2027-01-09"); // viernes
  expect(desdeSugerido("interno", "2027-01-11")).toBe("2027-01-11"); // lunes
  expect(desdeSugerido("financiera", "2027-01-07")).toBe("2027-01-07");
});
