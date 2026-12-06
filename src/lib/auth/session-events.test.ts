import { describe, expect, it } from "vitest";

import { isDifferentAccount } from "./session-events";

describe("SIGNED_IN del navegador", () => {
  it("la misma cuenta (otra pestaña, volver a la pestaña) no recarga", () => {
    expect(isDifferentAccount("ana@cmarggie.com", "ana@cmarggie.com")).toBe(false);
    expect(isDifferentAccount("Ana@CMarggie.com ", "ana@cmarggie.com")).toBe(false);
  });
  it("otra cuenta, o entrar desde sin sesión, sí recarga", () => {
    expect(isDifferentAccount("ana@cmarggie.com", "carlos@cmarggie.com")).toBe(true);
    expect(isDifferentAccount(null, "carlos@cmarggie.com")).toBe(true);
  });
});
