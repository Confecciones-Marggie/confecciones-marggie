import { AppShell } from "@/components/layout/app-shell";
import { requireProfile } from "@/lib/auth/dal";

/**
 * Auth gate for every real module route. Server-side: `requireProfile`
 * verifies the Supabase session and redirects to /login when there's none
 * (proxy.ts already did an optimistic redirect; this is the authoritative
 * check). Pages that expose data still rely on Postgres RLS as the last
 * line — this layout is not the only defense.
 *
 * `pending` lleva los indicadores rojos del menú (cuántas cosas esperan
 * revisión, por ruta). Hoy no hay ninguno: cada módulo que los necesite los
 * suma aquí, solo para quien tiene el permiso (la RLS repite la regla).
 */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireProfile();
  return <AppShell pending={{}}>{children}</AppShell>;
}
