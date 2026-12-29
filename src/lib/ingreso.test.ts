import { describe, expect, it } from "vitest";

import { buscarFicha, correoAprobado, correoSolicitud, cuentaIncompleta, fotoValida, listaCorreos, nombreValido } from "./ingreso";

describe("ingreso de personal", () => {
  it("el nombre no puede llevar enlaces, números ni saltos de línea", () => {
    for (const ok of ["María José", "D’Angelo", "Núñez-Pérez"]) expect(nombreValido(ok)).toBe(true);
    for (const mal of ["", "Ana http://x.co", "Ana 6123", "Ana\nBcc: x", "Ana.com", "a".repeat(81)]) expect(nombreValido(mal)).toBe(false);
  });

  it("la foto solo puede ser un JPEG y no pasa del tope", () => {
    expect(fotoValida("data:image/jpeg;base64,/9j/4AAQ==")).toBe(true);
    expect(fotoValida("data:image/svg+xml;base64,AAAA")).toBe(false);
    expect(fotoValida(`data:image/jpeg;base64,${"A".repeat(900_000)}`)).toBe(false);
  });

  it("con número de cuenta hacen falta banco y tipo", () => {
    expect(cuentaIncompleta({ banco: "", tipoCuenta: "", numeroCuenta: "" })).toBe(false);
    expect(cuentaIncompleta({ banco: "BAC", tipoCuenta: "", numeroCuenta: "123456" })).toBe(true);
    expect(cuentaIncompleta({ banco: "BAC", tipoCuenta: "ahorros", numeroCuenta: "123456" })).toBe(false);
  });

  it("reconoce a quien ya tiene ficha aunque escriba la cédula distinto", () => {
    const fichas = [
      { cedula: "8-123-4567", activo: true },
      { cedula: "PE-1-2", activo: false },
    ];
    expect(buscarFicha("8 123 4567", fichas).tipo).toBe("activa");
    expect(buscarFicha("pe-1-2", fichas).tipo).toBe("reingreso");
    expect(buscarFicha("9-9-9", fichas).tipo).toBe("nueva");
  });

  it("los avisos escapan el HTML y dicen si ya va al reloj", () => {
    expect(correoSolicitud("<b>Ana</b>").html).not.toContain("<b>Ana");
    const base = { id: "x", nombre: "Ana Inventada", cargo: "Operaria", fechaIngreso: "2027-01-04", numero: null, aprobo: "Lil", reingreso: false };
    expect(correoAprobado(base).text).toContain("Ya se puede agregar al reloj. ");
    expect(correoAprobado({ ...base, numero: 1200, reingreso: true }).text).toMatch(/Reingreso aprobado[\s\S]*número 1200/);
  });

  it("lee la lista de correos con comas, espacios o vacía", () => {
    expect(listaCorreos("a@x.com, b@x.com;c@x.com ")).toEqual(["a@x.com", "b@x.com", "c@x.com"]);
    expect(listaCorreos(undefined)).toEqual([]);
  });
});
