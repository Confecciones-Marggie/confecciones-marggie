import { Home, Settings, UserCog, type LucideIcon } from "lucide-react";
import { t, strings } from "@/lib/i18n";
import { ICON } from "@/lib/ui/concepts";
import { hasAnyModule, hasModules, type AccessSubject, type AppModule } from "@/lib/auth/modules";

export interface NavItem {
  href: string;
  icon: LucideIcon;
  label: (typeof strings.nav)[keyof typeof strings.nav];
  /** Módulos que hacen falta (todos) para ver el ítem. Sin esto lo ve cualquiera. */
  modules?: AppModule[];
  /** Alternativa a `modules`: alcanza con uno de estos. */
  anyModules?: AppModule[];
  /** Solo para el rol admin (ej. Usuarios). */
  adminOnly?: boolean;
  /** Se esconde si el usuario tiene alguno de estos (ej. "Asistencia" suelta solo para quien no ve Planilla). */
  notModules?: AppModule[];
  /** Activo solo en su ruta exacta, no en sus sub-rutas (un Resumen en /personal, que no debe marcarse en /personal/staff). */
  exact?: boolean;
  /** Otras rutas que cuentan como esta. */
  alsoActive?: string[];
}

/** Cuántos pendientes hay por revisar en cada ruta (indicadores rojos del menú), por `href`. */
export type PendingCounts = Record<string, number>;

/** El menú solo muestra lo que el usuario puede abrir; el gate real es requireModule() + RLS. */
export function canSeeNavItem(item: NavItem, subject: AccessSubject | null | undefined): boolean {
  if (item.adminOnly) return subject?.role === "admin";
  if (item.notModules && hasAnyModule(subject, item.notModules)) return false;
  if (item.anyModules) return hasAnyModule(subject, item.anyModules);
  return !item.modules || hasModules(subject, item.modules);
}

/**
 * Compartido entre `sidebar.tsx`, la navegación del celular y `breadcrumbFor`
 * (lo pinta cada pantalla: "Settings / Usuarios") — una sola lista, así
 * nunca quedan desincronizados.
 */

// Módulos de trabajo del día a día — links directos del rail, sin panel.
export const RAIL_ITEMS: NavItem[] = [
  { href: "/inicio", icon: Home, label: strings.nav.inicio },
];

/**
 * Un ícono del rail que, al entrar a cualquiera de sus rutas, abre al lado un
 * panel con sus ítems. Cada usuario ve solo los ítems que le tocan; el ícono
 * aparece si ve al menos uno y lleva al primero que vea. El gate de verdad
 * sigue siendo requireModule()/requireAdmin() en cada página + RLS.
 *
 * Personal (Personal, Asistencia, Planilla) y Almacén llegan como paneles en
 * sus fases — ver PLAN.md.
 */
export interface NavPanel {
  key: "settings" | "personal";
  icon: LucideIcon;
  title: (typeof strings.nav)[keyof typeof strings.nav];
  items: NavItem[];
  /** A dónde lleva el ícono si el usuario lo ve (si no, al primer ítem). */
  home?: (subject: AccessSubject | null | undefined) => string;
}

/** A dónde lleva el ícono de un panel (con sus ítems ya filtrados por permiso). */
export function panelHome(panel: NavPanel, subject: AccessSubject | null | undefined): NavItem | undefined {
  const home = panel.home?.(subject);
  return panel.items.find((i) => i.href === home) ?? panel.items[0];
}

// Settings — el engranaje al pie del rail: configuración de la app.
export const SETTINGS_PANEL: NavPanel = {
  key: "settings",
  icon: Settings,
  title: strings.nav.settings,
  items: [
    { href: "/settings/usuarios", icon: UserCog, label: strings.nav.usuarios, adminOnly: true },
    { href: "/settings/cargos", icon: ICON.cargo, label: strings.nav.cargos, modules: ["personal"] },
    { href: "/settings/feriados", icon: ICON.holiday, label: strings.nav.feriados, modules: ["planilla"] },
  ],
};

/** Paneles de trabajo (en el rail, debajo de los módulos). Settings va aparte, al pie. */
// Personal — la lista del personal y su ficha (/personal/[id]). Asistencia y Planilla llegan como ítems de este panel.
export const PERSONAL_PANEL: NavPanel = {
  key: "personal",
  icon: ICON.staff,
  title: strings.nav.personal,
  items: [
    { href: "/personal", icon: ICON.staff, label: strings.nav.personal, modules: ["personal"] },
    { href: "/solicitudes", icon: ICON.intake, label: strings.nav.solicitudes, modules: ["planilla"] },
    { href: "/planilla", icon: ICON.payroll, label: strings.nav.planilla, modules: ["planilla"] },
    { href: "/descuentos", icon: ICON.deduction, label: strings.nav.descuentos, modules: ["planilla"] },
  ],
};

export const WORK_PANELS: NavPanel[] = [PERSONAL_PANEL];

export const NAV_PANELS: NavPanel[] = [...WORK_PANELS, SETTINGS_PANEL];

export function isNavItemActive(item: NavItem, pathname: string): boolean {
  return (
    pathname === item.href ||
    (!item.exact && pathname.startsWith(`${item.href}/`)) ||
    (item.alsoActive ?? []).some((p) => pathname === p || pathname.startsWith(`${p}/`))
  );
}

/**
 * "Settings / Usuarios" — un ítem de panel da dos crumbs; uno del rail (sin
 * panel) da uno solo ("Inicio"). Sin match (ej. `/`, fuera de (app)) no rinde
 * nada.
 */
export function breadcrumbFor(pathname: string, lang: "es" | "en"): string[] {
  for (const panel of NAV_PANELS) {
    const item = panel.items.find((i) => isNavItemActive(i, pathname));
    // Si el panel y su ítem se llaman igual → un solo crumb.
    if (item) return t(lang, panel.title) === t(lang, item.label) ? [t(lang, item.label)] : [t(lang, panel.title), t(lang, item.label)];
  }
  const railItem = RAIL_ITEMS.find((i) => isNavItemActive(i, pathname));
  if (railItem) return [t(lang, railItem.label)];
  return [];
}

/** Pestañas de módulos en la barra de abajo del teléfono; la quinta siempre es «Más» (el resto, sin repetir). */
export const MOBILE_TABS = 4;

/**
 * Orden estable de los destinos (después de filtrar por permiso). Las claves
 * son el `href` de un ítem del rail o la `key` de un panel. Lo que no está en
 * la lista va al final, en el orden en que llegó.
 */
export function orderNavigation<T extends { key: string }>(entries: T[]): T[] {
  const order = ["/inicio", "personal"];
  const rank = (key: string) => {
    if (key === "settings") return Number.MAX_SAFE_INTEGER;
    const index = order.indexOf(key);
    return index < 0 ? order.length : index;
  };
  return [...entries].sort((a, b) => rank(a.key) - rank(b.key));
}
