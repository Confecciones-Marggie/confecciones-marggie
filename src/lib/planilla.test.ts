import { describe, expect, it } from "vitest";

import { aplicarDescuentos, calcularLinea, entraEnPlanilla, esQuintaSemana, isrDelPago, periodoDe, periodoSiguiente, type DescuentoVigente } from "./planilla";

const d = (id: string, tipo: DescuentoVigente["tipo"], monto: number, saldo: number | null = null, desde: string | null = null): DescuentoVigente => ({
  id,
  tipo,
  acreedor: null,
  montoCents: monto,
  saldoCents: saldo,
  pendienteCents: 0,
  desde,
  createdAt: "2026-12-28T00:00:00Z",
});

describe("períodos", () => {
  it("semana de jueves a miércoles, se paga el viernes siguiente", () => {
    expect(periodoDe("semanal", "2027-01-01")).toEqual({ desde: "2026-12-31", hasta: "2027-01-06", fechaPago: "2027-01-08" });
    expect(periodoDe("semanal", "2026-12-31").desde).toBe("2026-12-31");
    expect(periodoDe("semanal", "2027-01-06").desde).toBe("2026-12-31");
    expect(periodoSiguiente("semanal", periodoDe("semanal", "2027-01-01")).desde).toBe("2027-01-07");
  });
  it("quincenas y mes; fin de semana → viernes anterior", () => {
    expect(periodoDe("quincenal", "2027-01-10")).toEqual({ desde: "2027-01-01", hasta: "2027-01-15", fechaPago: "2027-01-15" });
    expect(periodoDe("quincenal", "2027-01-20")).toEqual({ desde: "2027-01-16", hasta: "2027-01-31", fechaPago: "2027-01-29" }); // 30 = sábado
    expect(periodoDe("quincenal", "2027-02-20").fechaPago).toBe("2027-02-26"); // 28 = domingo
    expect(periodoDe("mensual", "2027-03-05")).toEqual({ desde: "2027-03-01", hasta: "2027-03-31", fechaPago: "2027-03-30" });
  });
  it("pago en feriado → el día hábil anterior", () => {
    // 15 y 14 de enero libres → miércoles 13; 30-ene es sábado y el 29 libre → jueves 28.
    expect(periodoDe("quincenal", "2027-01-10", ["2027-01-14", "2027-01-15"]).fechaPago).toBe("2027-01-13");
    expect(periodoDe("mensual", "2027-01-10", ["2027-01-29"]).fechaPago).toBe("2027-01-28");
  });
  it("semana: viernes feriado → se paga el jueves, y la quinta semana no cambia", () => {
    expect(periodoDe("semanal", "2027-03-24", ["2027-03-26"]).fechaPago).toBe("2027-03-25");
    expect(esQuintaSemana("semanal", periodoDe("semanal", "2027-01-27", ["2027-01-29"]))).toBe(true);
  });
  it("quinta semana: el quinto viernes del mes", () => {
    expect(esQuintaSemana("semanal", periodoDe("semanal", "2027-01-27"))).toBe(true); // paga 29-ene
    expect(esQuintaSemana("semanal", periodoDe("semanal", "2027-01-01"))).toBe(false);
    expect(esQuintaSemana("quincenal", periodoDe("quincenal", "2027-01-20"))).toBe(false);
  });
});

describe("renta", () => {
  it("el ejemplo de las reglas: 600 por quincena → 26.54", () => {
    expect(isrDelPago("quincenal", 60_000)).toBe(2654);
  });
  it("nadie bajo 11,000 al año paga", () => {
    expect(isrDelPago("semanal", 15_000)).toBe(0);
    expect(isrDelPago("quincenal", 42_000)).toBe(0);
  });
});

describe("descuentos", () => {
  it("en orden de prioridad; el que no cabe se salta y se marca", () => {
    const r = aplicarDescuentos(5_000, [d("f", "financiera", 2_000), d("i", "interno", 2_500, 10_000), d("h", "hipotecario", 3_000)], false);
    expect(r.map((x) => [x.id, x.montoCents, x.motivo])).toEqual([
      ["i", 2_500, undefined],
      ["h", 0, "no_alcanzo"],
      ["f", 2_000, undefined],
    ]);
  });
  it("con saldo no descuenta más de lo que falta", () => {
    expect(aplicarDescuentos(10_000, [d("c", "claudin", 1_000, 400)], false)[0].montoCents).toBe(400);
  });
  it("quinta semana: solo lo interno", () => {
    const r = aplicarDescuentos(10_000, [d("i", "interno", 1_000, 5_000), d("b", "personal", 1_000)], true);
    expect(r.map((x) => x.montoCents)).toEqual([1_000, 0]);
    expect(r[1].motivo).toBe("quinta_semana");
  });
  it("lo atrasado se suma a la cuota; si no cabe todo, cuotas completas", () => {
    const f = { ...d("f", "financiera", 1_000), pendienteCents: 2_000 };
    expect(aplicarDescuentos(5_000, [f], false)[0]).toMatchObject({ debidoCents: 3_000, atrasadoCents: 2_000, montoCents: 3_000 });
    expect(aplicarDescuentos(2_500, [f], false)[0]).toMatchObject({ debidoCents: 3_000, montoCents: 2_000, motivo: "no_alcanzo" });
    expect(aplicarDescuentos(900, [f], false)[0]).toMatchObject({ montoCents: 0, motivo: "no_alcanzo" });
    expect(aplicarDescuentos(5_000, [f], true)[0]).toMatchObject({ montoCents: 0, motivo: "quinta_semana" });
  });
  it("con saldo no hay cuotas de más: si no cabe la cuota, nada", () => {
    expect(aplicarDescuentos(2_500, [d("i", "interno", 1_000, 5_000)], false)[0].montoCents).toBe(1_000);
    expect(aplicarDescuentos(900, [d("i", "interno", 1_000, 5_000)], false)[0]).toMatchObject({ montoCents: 0, motivo: "no_alcanzo" });
  });
  it("entre dos financieras, la más antigua primero", () => {
    const r = aplicarDescuentos(1_000, [d("nueva", "financiera", 1_000, null, "2026-05-01"), d("vieja", "financiera", 1_000, null, "2024-01-01")], false);
    expect(r[0]).toMatchObject({ id: "vieja", montoCents: 1_000 });
  });
});

describe("una línea", () => {
  const base = { vinculo: "planilla" as const, tarifaHoraCents: 313, sueldoMensualCents: null, diasDescontados: 0, ajusteCents: 0, descuentos: [], quintaSemana: false };
  it("por hora: 40 h × 3.13 con Seguro Social y Educativo", () => {
    const r = calcularLinea({ ...base, tipo: "semanal", formaPago: "hora", horas: 40 });
    expect(r).toMatchObject({ brutoCents: 12_520, cssCents: 1_221, seCents: 157, isrCents: 0, netoCents: 11_142 });
  });
  it("honorarios: sin descuentos de ley", () => {
    const r = calcularLinea({ ...base, vinculo: "honorarios", tipo: "honorarios", formaPago: "hora", horas: 40 });
    expect(r.netoCents).toBe(12_520);
  });
  it("sueldo fijo: mitad en la quincena, menos un día sin justificar", () => {
    const r = calcularLinea({ ...base, tipo: "quincenal", formaPago: "fijo", sueldoMensualCents: 70_000, diasDescontados: 1, horas: 0 });
    expect(r.brutoCents).toBe(35_000 - 2_333);
  });
});

describe("quién entra", () => {
  it("cada persona en un solo tipo", () => {
    expect(entraEnPlanilla("semanal", { vinculo: "planilla", frecuencia: "semanal" })).toBe(true);
    expect(entraEnPlanilla("honorarios", { vinculo: "planilla", frecuencia: "semanal" })).toBe(false);
    expect(entraEnPlanilla("mensual", { vinculo: "honorarios", frecuencia: "mensual" })).toBe(true);
    expect(entraEnPlanilla("quincenal", { vinculo: "honorarios", frecuencia: "quincenal" })).toBe(false);
  });
});
