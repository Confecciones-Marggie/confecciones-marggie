// Permisos por módulo — la lista única de qué módulos se pueden dar a un
// usuario y las reglas puras para decidir a qué entra. Sin Supabase ni
// React: lo usan el servidor (dal.ts, actions), el cliente (menú, pantalla
// de Usuarios) y los tests por igual.
//
// La RLS de Postgres repite estas mismas reglas con `private.has_module()`
// (ver supabase/migrations/20261206120000_fundacion_auth_usuarios.sql); si se
// agrega un módulo acá, también va en el check `allowed_emails_modules_check`
// de una migración nueva y en `module-labels.ts`.

export type AppRole = "admin" | "usuario";

/**
 * Módulos de Confecciones Marggie, en el orden en que se van a construir
 * (ver PLAN.md). Hoy solo existe la fundación: estas claves ya se pueden
 * asignar a un usuario, pero cada pantalla llega con su fase.
 *
 *   Personal          — la lista del personal, su ficha y documentos.
 *   ├─ Asistencia     — ponchadas del reloj y ajuste de días (sin dinero).
 *   └─ Planilla       — el dinero: planilla quincenal y semanal, préstamos.
 *   Almacén           — telas, hilos, botones, cierres (fase posterior).
 */
export const APP_MODULES = ["personal", "asistencia", "planilla", "almacen"] as const;

export type AppModule = (typeof APP_MODULES)[number];

/** Sub-permisos: sin el padre no hay forma de llegar a ellos. */
export const MODULE_PARENT: Partial<Record<AppModule, AppModule>> = {
  asistencia: "personal",
  planilla: "personal",
};

/**
 * Permisos "a elección": no dan acceso a datos, solo agregan algo opcional
 * (ej. recibir un aviso). Nadie los tiene por ser admin: se marcan a cada
 * quien. Hoy no hay ninguno; el mecanismo queda listo.
 */
export const OPT_IN_MODULES: readonly AppModule[] = [];
export const isOptInModule = (m: AppModule) => OPT_IN_MODULES.includes(m);

/** Los padres de un módulo, del más cercano al más lejano. */
export function moduleAncestors(m: AppModule): AppModule[] {
  const out: AppModule[] = [];
  for (let p = MODULE_PARENT[m]; p; p = MODULE_PARENT[p]) out.push(p);
  return out;
}

export function isAppModule(value: unknown): value is AppModule {
  return typeof value === "string" && (APP_MODULES as readonly string[]).includes(value);
}

/**
 * Deja la lista de módulos limpia y en el orden de `APP_MODULES`: sin
 * repetidos, sin claves desconocidas y sin un sub-permiso al que le falte
 * alguno de sus padres.
 */
export function normalizeModules(input: readonly unknown[]): AppModule[] {
  const set = new Set(input.filter(isAppModule));
  return APP_MODULES.filter((m) => set.has(m) && moduleAncestors(m).every((p) => set.has(p)));
}

export interface AccessSubject {
  role: AppRole | string | null | undefined;
  modules: readonly string[] | null | undefined;
}

/** ¿Lo tiene marcado de verdad? (sin el "el admin entra a todo"): para los permisos a elección. */
export function hasExplicitModule(subject: AccessSubject | null | undefined, module: AppModule): boolean {
  return !!subject && normalizeModules(subject.modules ?? []).includes(module);
}

/** El admin entra a todo; el resto solo a los módulos que tiene asignados. */
export function hasModule(subject: AccessSubject | null | undefined, module: AppModule): boolean {
  if (!subject) return false;
  if (subject.role === "admin") return true;
  return normalizeModules(subject.modules ?? []).includes(module);
}

/** Todos los módulos pedidos, no alguno. */
export function hasModules(subject: AccessSubject | null | undefined, modules: readonly AppModule[]): boolean {
  return modules.every((m) => hasModule(subject, m));
}

/** Al menos uno de los módulos pedidos. */
export function hasAnyModule(subject: AccessSubject | null | undefined, modules: readonly AppModule[]): boolean {
  return modules.some((m) => hasModule(subject, m));
}

/** Inicio común: la pantalla de Inicio, que muestra lo que cada quien puede abrir. */
export function homePathFor(): string {
  return "/inicio";
}
