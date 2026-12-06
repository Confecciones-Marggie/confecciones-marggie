import { breadcrumbFor } from "@/components/layout/nav-items";

/**
 * El nombre de la pestaña del navegador: lo específico primero (la pestaña
 * se corta por la derecha) y luego la sección — "Ana Pérez · Personal",
 * "Usuarios · Settings". Sin el nombre de la app: ya lo dice el ícono.
 */

type Lang = "es" | "en";

/** Une las partes que tengan texto (y ● delante si hay cambios sin guardar). */
export function joinTitle(parts: readonly (string | null | undefined | false)[], dirty = false): string {
  const text = parts
    .map((p) => (p ? p.trim() : ""))
    .filter(Boolean)
    .join(" · ");
  return `${dirty ? "● " : ""}${text || "Marggie"}`;
}

/**
 * El nombre genérico de cada pantalla (cuando la pantalla no pone uno
 * propio): como el menú ("Settings / Usuarios" → "Usuarios · Settings").
 * Una ficha con nombre propio lo pone con `usePageTitle`.
 */
export function routeTitleParts(pathname: string, lang: Lang): string[] {
  const p = pathname.replace(/\/+$/, "") || "/";
  return breadcrumbFor(p, lang).reverse();
}
