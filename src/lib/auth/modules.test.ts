import { describe, expect, it } from "vitest";
import { hasAnyModule, hasModule, hasModules, normalizeModules } from "./modules";

describe("normalizeModules", () => {
  it("quita repetidos y claves desconocidas, y ordena como APP_MODULES", () => {
    expect(normalizeModules(["almacen", "x", "personal", "almacen", 3])).toEqual(["personal", "almacen"]);
  });

  it("Asistencia y Planilla viven dentro de Personal", () => {
    expect(normalizeModules(["asistencia"])).toEqual([]);
    expect(normalizeModules(["planilla"])).toEqual([]);
    expect(normalizeModules(["planilla", "personal"])).toEqual(["personal", "planilla"]);
    // Asistencia no pide Planilla: quien ajusta días no ve el dinero.
    expect(normalizeModules(["asistencia", "personal"])).toEqual(["personal", "asistencia"]);
  });
});

describe("hasModule", () => {
  it("el admin entra a todo aunque no tenga módulos", () => {
    expect(hasModule({ role: "admin", modules: [] }, "planilla")).toBe(true);
  });

  it("un usuario solo entra a lo asignado", () => {
    const u = { role: "usuario", modules: ["personal"] };
    expect(hasModule(u, "personal")).toBe(true);
    expect(hasModule(u, "planilla")).toBe(false);
    expect(hasModule(null, "personal")).toBe(false);
  });

  it("un sub-permiso guardado sin su padre no da acceso", () => {
    expect(hasModule({ role: "usuario", modules: ["asistencia"] }, "asistencia")).toBe(false);
  });

  it("hasModules pide todos", () => {
    const u = { role: "usuario", modules: ["personal", "planilla"] };
    expect(hasModules(u, ["planilla"])).toBe(true);
    expect(hasModules(u, ["planilla", "almacen"])).toBe(false);
  });

  it("hasAnyModule pide al menos uno", () => {
    const u = { role: "usuario", modules: ["personal", "asistencia"] };
    expect(hasAnyModule(u, ["planilla", "asistencia"])).toBe(true);
    expect(hasAnyModule(u, ["planilla", "almacen"])).toBe(false);
    expect(hasAnyModule({ role: "admin", modules: [] }, ["planilla"])).toBe(true);
  });
});
