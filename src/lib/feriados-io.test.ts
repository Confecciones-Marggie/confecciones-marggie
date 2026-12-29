import { expect, it } from "vitest";

import { aniosAConsultar, leerFeriadosIo, porRevisar } from "./feriados-io";

const f = (fecha: string, seDescansa = fecha) => ({ fecha, nombre: "X", seDescansa });

it("lee el año: traslados, y sin los que no obligan a la empresa privada", () => {
  const r = leerFeriadosIo(
    {
      success: true,
      data: [
        { date: "2027-11-03", name: " Separación " },
        { date: "2027-11-04", name: "Símbolos Patrios", mandatory_rest: false },
        { date: "2027-11-29", name: "Independencia", original_date: "2027-11-28", mandatory_rest: true },
        { date: "2028-01-01", name: "Otro año" },
        null,
      ],
    },
    2027
  );
  expect(r).toEqual([
    { fecha: "2027-11-03", nombre: "Separación", seDescansa: "2027-11-03" },
    { fecha: "2027-11-28", nombre: "Independencia", seDescansa: "2027-11-29" },
  ]);
  expect(() => leerFeriadosIo({ success: false, error: { message: "clave" } }, 2027)).toThrow("clave");
});

it("propone lo nuevo y lo trasladado; respeta lo que la empresa cambió", () => {
  const propios = [
    { id: "a", ...f("2027-01-01") },
    { id: "b", ...f("2027-05-01") },
    { id: "c", ...f("2027-02-09", "2027-02-08") }, // cambiado a mano
    { id: "d", ...f("2027-11-28", "2027-11-29") },
  ];
  const fuente = [f("2027-01-01"), f("2027-05-01", "2027-05-03"), f("2027-02-09"), f("2027-11-29"), f("2027-07-01")];
  expect(porRevisar(propios, fuente)).toEqual([
    { ...f("2027-05-01", "2027-05-03"), id: "b" },
    { ...f("2027-07-01"), id: null },
  ]);
});

it("desde octubre mira también el año siguiente", () => {
  expect(aniosAConsultar("2026-12-29")).toEqual([2026, 2027]);
  expect(aniosAConsultar("2027-09-30")).toEqual([2027]);
});
