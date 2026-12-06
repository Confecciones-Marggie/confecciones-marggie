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
    expect(panelHome(visible(SETTINGS_PANEL, "usuario", ["personal", "planilla"]), null)).toBeUndefined();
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
