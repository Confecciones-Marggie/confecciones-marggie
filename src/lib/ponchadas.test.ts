import { describe, expect, it } from "vitest";

import { alCargar, calcularDia, calcularPersona, faltaMarcar, feriadosDe, trabajaronFeriado, leerHoja, parseTiempo, horasFeriados } from "./ponchadas";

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
  const enero = { desde: "2026-12-31", hasta: "2027-01-06" };
  const noviembre = { desde: "2026-11-05", hasta: "2026-11-11" };
  const ana = { id: "ana", vinculo: "planilla", fechaIngreso: "2026-11-05" };
  const eva = { id: "eva", vinculo: "honorarios", fechaIngreso: "2020-01-01" };
  const cambiado = (cambiaron: string[] | null) => [{ fecha: "2026-11-05", seDescansa: "2027-01-04", cambiaron }];
  it("cambiado, sin anotar quiénes: todos los de planilla que ya trabajaban; honorarios no", () => {
    expect(feriadosDe(cambiado(null), ana, enero)).toEqual(["2027-01-04"]);
    expect(feriadosDe(cambiado(null), { ...ana, fechaIngreso: "2026-11-06" }, enero)).toEqual([]);
    expect(feriadosDe(cambiado(null), eva, enero)).toEqual([]);
  });
  it("quien no lo cambió cobra el feriado en su fecha, no el otro día; honorarios solo si lo cambió", () => {
    expect(feriadosDe(cambiado(["eva"]), ana, enero)).toEqual([]);
    expect(feriadosDe(cambiado(["eva"]), ana, noviembre)).toEqual(["2026-11-05"]);
    expect(feriadosDe(cambiado(["eva"]), eva, enero)).toEqual(["2027-01-04"]);
    expect(feriadosDe(cambiado(["eva"]), eva, noviembre)).toEqual([]);
  });
  it("un feriado que dio dos días libres se paga una sola vez a quien no lo cambió", () => {
    const dos = [...cambiado([]), { fecha: "2026-11-05", seDescansa: "2027-02-08", cambiaron: [] }];
    expect(feriadosDe(dos, ana, noviembre)).toEqual(["2026-11-05"]);
  });
});

describe("marcar quiénes cambiaron un feriado", () => {
  it("se pide después del feriado, no antes; ni si ya se marcó o si cayó domingo", () => {
    const f = { fecha: "2026-11-05", seDescansa: "2027-01-04", cambiaron: null };
    expect(faltaMarcar(f, "2026-11-05")).toBe(false);
    expect(faltaMarcar(f, "2026-11-06")).toBe(true);
    expect(faltaMarcar({ ...f, cambiaron: [] }, "2026-11-06")).toBe(false);
    expect(faltaMarcar({ ...f, fecha: "2026-12-20", seDescansa: "2026-12-21" }, "2026-12-30")).toBe(false);
  });
  it("lo cambió quien vino ese día y le tocaba; 40 h un sábado es extra", () => {
    const personas = [
      { id: "vino", numero: 1, horario: "taller_48" as const },
      { id: "falto", numero: 2, horario: "taller_48" as const },
      { id: "extra", numero: 3, horario: "taller_40" as const },
      { id: "sin-reloj", numero: null, horario: "taller_48" as const },
    ];
    const ps = [{ numero: 1, fecha: SABADO }, { numero: 3, fecha: SABADO }, { numero: 2, fecha: JUEVES }];
    expect(trabajaronFeriado(SABADO, ps, personas)).toEqual(["vino"]);
  });
});

describe("cargar otra vez", () => {
  it("no pisa lo corregido a mano y avisa solo si el reloj dice otra cosa", () => {
    expect(alCargar({ horas: 8, aMano: false }, 40)).toBe("cargar");
    expect(alCargar({ horas: 39.5, aMano: true }, 40)).toBe("respetar");
    expect(alCargar({ horas: 40, aMano: true }, 40)).toBe("igual");
  });
});
