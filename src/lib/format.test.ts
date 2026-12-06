import { describe, expect, it } from "vitest";
import { formatDateCompact, monthShort } from "./format";

describe("formatDateCompact", () => {
  it("día sin cero, mes en 3 letras, año en 2 dígitos", () => {
    expect(formatDateCompact("es", "2026-01-08")).toBe("8-Ene-26");
    expect(formatDateCompact("en", "2026-01-08")).toBe("8-Jan-26");
  });
  it("devuelve el texto tal cual si no es una fecha", () => {
    expect(formatDateCompact("es", "mañana")).toBe("mañana");
  });
  it("monthShort", () => {
    expect(monthShort("es", 9)).toBe("Sep");
    expect(monthShort("en", 13)).toBe("");
  });
});
