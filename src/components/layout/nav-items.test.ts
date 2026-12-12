import { describe, expect, it } from "vitest";

import { RAIL_ITEMS, SETTINGS_PANEL, breadcrumbFor, canSeeNavItem, orderNavigation, panelHome, type NavPanel } from "./nav-items";

const visible = (panel: NavPanel, role: string, modules: string[]) => ({
  ...panel,
  items: panel.items.filter((i) => canSeeNavItem(i, { role, modules })),
});

describe("menú por permisos", () => {
  it("Inicio lo ve cualquiera", () => {
    expect(RAIL_ITEMS.filter((i) => canSeeNavItem(i, { role: "usuario", modules: [] })).map((i) => i.href)).toEqual(["/inicio"]);
  });

  it("Settings → Usuarios es solo del admin", () => {
    expect(visible(SETTINGS_PANEL, "usuario", ["personal", "planilla"]).items.map((i) => i.href)).not.toContain("/settings/usuarios");
    expect(panelHome(visible(SETTINGS_PANEL, "usuario", []), null)).toBeUndefined();
    expect(panelHome(visible(SETTINGS_PANEL, "admin", []), null)?.href).toBe("/settings/usuarios");
  });
});

describe("migas", () => {
  it("un ítem de panel da dos; uno del rail, uno", () => {
    expect(breadcrumbFor("/settings/usuarios", "es")).toEqual(["Settings", "Usuarios"]);
    expect(breadcrumbFor("/inicio", "es")).toEqual(["Inicio"]);
    expect(breadcrumbFor("/", "es")).toEqual([]);
  });
});

describe("prioridad de navegación", () => {
  it("Inicio primero, Settings al final; lo desconocido antes de Settings", () => {
    const entries = [{ key: "settings" }, { key: "otro" }, { key: "/inicio" }];
    expect(orderNavigation(entries).map((e) => e.key)).toEqual(["/inicio", "otro", "settings"]);
  });
});

describe("Personal", () => {
  it("el panel y Settings → Cargos se ven con el módulo Personal", async () => {
    const { PERSONAL_PANEL } = await import("./nav-items");
    expect(panelHome(visible(PERSONAL_PANEL, "usuario", []), null)).toBeUndefined();
    expect(panelHome(visible(PERSONAL_PANEL, "usuario", ["personal"]), null)?.href).toBe("/personal");
    expect(panelHome(visible(SETTINGS_PANEL, "usuario", ["personal"]), null)?.href).toBe("/settings/cargos");
  });

  it("la ficha de una persona cuenta como Personal", () => {
    expect(breadcrumbFor("/personal/abc", "es")).toEqual(["Personal"]);
    expect(breadcrumbFor("/settings/cargos", "es")).toEqual(["Settings", "Cargos"]);
  });
});
