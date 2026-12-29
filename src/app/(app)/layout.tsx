import { AppShell } from "@/components/layout/app-shell";
import { requireProfile } from "@/lib/auth/dal";
import { hasModule } from "@/lib/auth/modules";
import { contarPendientes } from "@/services/solicitudes";

/**
 * Auth gate for every real module route. Server-side: `requireProfile`
 * verifies the Supabase session and redirects to /login when there's none
 * (proxy.ts already did an optimistic redirect; this is the authoritative
 * check). Pages that expose data still rely on Postgres RLS as the last
 * line — this layout is not the only defense.
 *
 * `pending` lleva los indicadores rojos del menú (cuántas cosas esperan
 * revisión, por ruta), solo para quien tiene el permiso (la RLS repite la
 * regla). Hoy: las solicitudes de ingreso.
 */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireProfile();
  const solicitudes = hasModule(profile, "planilla") ? await contarPendientes() : 0;
  return <AppShell pending={{ "/solicitudes": solicitudes }}>{children}</AppShell>;
}
