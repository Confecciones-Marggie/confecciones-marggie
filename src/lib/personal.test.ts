import { describe, expect, it } from "vitest";

import {
  cedulaSinGuiones,
  centsToInput,
  formatMoney,
  normalizeCedula,
  normalizeCuenta,
  parseMoneyToCents,
  parseNumeroEmpleado,
  titleCaseName,
} from "./personal";

describe("cédula", () => {
  it("queda en mayúsculas y con un guion entre partes", () => {
    expect(normalizeCedula(" 8-123-4567 ")).toBe("8-123-4567");
    expect(normalizeCedula("pe 12 345")).toBe("PE-12-345");
    expect(normalizeCedula("E--8--12345")).toBe("E-8-12345");
    expect(normalizeCedula("8.123.4567")).toBe("8-123-4567");
  });

  it("vacía o con caracteres raros no vale", () => {
    expect(normalizeCedula("")).toBeNull();
    expect(normalizeCedula("   ")).toBeNull();
    expect(normalizeCedula("8-12#-4")).toBeNull();
  });

  it("sin guiones para el banco", () => {
    expect(cedulaSinGuiones("8-123-4567")).toBe("81234567");
  });
});

describe("dinero", () => {
  it("pasa de texto a centavos", () => {
    expect(parseMoneyToCents("3.25")).toBe(325);
    expect(parseMoneyToCents("900")).toBe(90000);
    expect(parseMoneyToCents("1,250.5")).toBe(125050);
    expect(parseMoneyToCents("0")).toBeNull();
    expect(parseMoneyToCents("3.255")).toBeNull();
    expect(parseMoneyToCents("abc")).toBeNull();
  });

  it("y de vuelta", () => {
    expect(centsToInput(325)).toBe("3.25");
    expect(centsToInput(null)).toBe("");
    expect(formatMoney(123450)).toBe("$1,234.50");
    expect(formatMoney(5)).toBe("$0.05");
  });
});

describe("otros campos", () => {
  it("cuenta: solo dígitos", () => {
    expect(normalizeCuenta("04-12-34-123456-7")).toBe("041234123456" + "7");
    expect(normalizeCuenta("12")).toBeNull();
  });

  it("número de empleado", () => {
    expect(parseNumeroEmpleado("1001")).toBe(1001);
    expect(parseNumeroEmpleado("")).toBeNull();
    expect(parseNumeroEmpleado("10a")).toBeNaN();
    expect(parseNumeroEmpleado("0")).toBeNaN();
  });

  it("nombres con mayúscula inicial", () => {
    expect(titleCaseName("maría  DEL carmen")).toBe("María del Carmen");
    expect(titleCaseName("DE LEÓN")).toBe("De León");
  });
});
