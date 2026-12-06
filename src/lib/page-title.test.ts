import { describe, expect, it } from "vitest";

import { joinTitle, routeTitleParts } from "./page-title";

describe("nombre de la pestaña", () => {
  it("lo específico primero, sin partes vacías, con ● si hay cambios", () => {
    expect(joinTitle(["Ana Pérez", "Personal"])).toBe("Ana Pérez · Personal");
    expect(joinTitle(["", null, "Usuarios"], true)).toBe("● Usuarios");
    expect(joinTitle([])).toBe("Marggie");
  });

  it("cada pantalla tiene su nombre, como el menú", () => {
    expect(routeTitleParts("/settings/usuarios", "es")).toEqual(["Usuarios", "Settings"]);
    expect(routeTitleParts("/settings/usuarios", "en")).toEqual(["Users", "Settings"]);
    expect(routeTitleParts("/inicio", "es")).toEqual(["Inicio"]);
  });
});
