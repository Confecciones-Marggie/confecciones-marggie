import { requireProfile } from "@/lib/auth/dal";
import { InicioView } from "./inicio-view";

// Inicio: la entrada de la app para todos. Hoy dice qué hay y qué viene;
// cuando lleguen los módulos, cada uno suma aquí su resumen (solo para quien
// tiene el permiso).
export default async function InicioPage() {
  const profile = await requireProfile();
  const firstName = profile.full_name?.trim().split(/\s+/)[0] ?? null;
  return <InicioView firstName={firstName} isAdmin={profile.role === "admin"} />;
}
