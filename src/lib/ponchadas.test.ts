import { describe, expect, it } from "vitest";

import { alCargar, calcularDia, calcularPersona, feriadosDe, leerHoja, parseTiempo, horasFeriados } from "./ponchadas";

const m = (h: number, min = 0) => h * 60 + min;
const JUEVES = "2026-11-26";
const SABADO = "2026-11-28";

describe("leer el archivo del reloj", () => {
  it("entiende la hora del reloj (a. m. / p. m. con espacio duro)", () => {
    expect(parseTiempo("11/26/2026 7:32:58 a.\u00a0m.")).toEqual({ fecha: "2026-11-26", minuto: m(7, 32) });
    expect(parseTiempo("12/02/2026 4:29:55 p. m.")).toEqual({ fecha: "2026-12-02", minuto: m(16, 29) });
    expect(parseTiempo("12/02/2026 12:05:00 p. m.")?.minuto).toBe(m(12, 5));
    expect(parseTiempo("12/02/2026 12:05:00 a. m.")?.minuto).toBe(5);
    expect(parseTiempo("ayer")).toBeNull();
  });
  it("lee la hoja por el nombre de sus columnas", () => {
    const r = leerHoja([
      ["Número", "Nombre", "Tiempo", "Estado"],
      ["1001", "Amparo", "11/26/2026 7:32:58 a. m.", "Entrada"],
      ["x", "?", "nada", ""],
      [],
    ]);
    expect(r.ponchadas).toEqual([{ numero: 1001, nombre: "Amparo", fecha: "2026-11-26", minuto: m(7, 32) }]);
    expect(r.ilegibles).toBe(1);
    expect(() => leerHoja([["A", "B"]])).toThrow();
  });
});

describe("las horas de un día (los ejemplos de las reglas)", () => {
  it.each([
    [m(7, 25), m(16, 5), 8, undefined],
    [m(7, 40), m(16), 7.75, undefined],
    [m(7, 50), m(15, 50), 7.25, undefined],
    [m(7, 31), m(16), 7.75, undefined], // un minuto tarde ya cuenta
    [m(7, 30), m(16, 40), 8, "salida_tarde"],
  ])("operaria %i → %i: %f h", (e, s, horas, revisar) => {
    const r = calcularDia("taller_40", JUEVES, [e, s]);
    expect([r.horas, r.revisar]).toEqual([horas, revisar]);
  });
  it("una sola ponchada, o dos repetidas: por revisar, sin horas", () => {
    expect(calcularDia("taller_40", JUEVES, [m(7, 20)])).toMatchObject({ horas: 0, revisar: "falta_ponchada" });
    expect(calcularDia("taller_40", JUEVES, [m(7, 20), m(7, 21)])).toMatchObject({ revisar: "falta_ponchada" });
  });
  it("ponchadas repetidas a la salida no cambian nada", () => {
    expect(calcularDia("taller_40", JUEVES, [m(7, 30), m(16, 6), m(16, 6)]).horas).toBe(8);
  });
  it("medio día: no se resta el almuerzo si se fue antes", () => {
    expect(calcularDia("taller_40", JUEVES, [m(7, 30), m(12)]).horas).toBe(4.5);
  });
  it("sábado: 48 h trabaja hasta 1:30 sin almuerzo; 40 h no trabaja", () => {
    expect(calcularDia("taller_48", SABADO, [m(7, 30), m(13, 31)]).horas).toBe(6);
    expect(calcularDia("taller_40", SABADO, [m(7, 30), m(13, 29)])).toMatchObject({ horas: 0, revisar: "dia_libre" });
  });
  it("tienda: una hora de almuerzo de lunes a viernes", () => {
    expect(calcularDia("tienda", JUEVES, [m(8, 30), m(18)]).horas).toBe(8.5);
  });
});

it("una semana de una persona suma sus días", () => {
  const r = calcularPersona("taller_40", [
    { fecha: "2026-11-26", minuto: m(7, 30) },
    { fecha: "2026-11-26", minuto: m(16) },
    { fecha: "2026-11-27", minuto: m(7, 40) },
    { fecha: "2026-11-27", minuto: m(16) },
  ]);
  expect(r.horas).toBe(15.75);
  expect(r.dias.map((d) => d.fecha)).toEqual(["2026-11-26", "2026-11-27"]);
});

describe("feriados (regla 25)", () => {
  const VIERNES = "2027-01-01";
  const dia = (fecha: string) => [{ fecha, minuto: m(7, 30) }, { fecha, minuto: m(16) }];
  it("se paga el día completo sin ponchar, según el horario", () => {
    expect(calcularPersona("taller_40", dia("2026-12-31"), [VIERNES]).horas).toBe(16);
    expect(horasFeriados("taller_48", ["2027-01-09"])).toBe(6); // sábado
    expect(horasFeriados("taller_40", ["2027-01-09"])).toBe(0);
  });
  it("si ponchó el feriado no se paga doble: por revisar", () => {
    const r = calcularPersona("taller_40", dia(VIERNES), [VIERNES]);
    expect([r.horas, r.dias[0].revisar]).toEqual([8, "feriado"]);
  });
  it("cambiado: lo cobra quien ya trabajaba en el feriado; honorarios no cobra ninguno", () => {
    const fs = [{ fecha: "2026-11-05", seDescansa: "2027-01-04" }];
    expect(feriadosDe(fs, { vinculo: "planilla", fechaIngreso: "2026-11-05" })).toEqual(["2027-01-04"]);
    expect(feriadosDe(fs, { vinculo: "planilla", fechaIngreso: "2026-11-06" })).toEqual([]);
    expect(feriadosDe(fs, { vinculo: "honorarios", fechaIngreso: "2020-01-01" })).toEqual([]);
  });
});

describe("cargar otra vez", () => {
  it("no pisa lo corregido a mano y avisa solo si el reloj dice otra cosa", () => {
    expect(alCargar({ horas: 8, aMano: false }, 40)).toBe("cargar");
    expect(alCargar({ horas: 39.5, aMano: true }, 40)).toBe("respetar");
    expect(alCargar({ horas: 40, aMano: true }, 40)).toBe("igual");
  });
});
