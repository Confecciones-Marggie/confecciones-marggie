import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth/dal";
import { hasModule, homePathFor } from "@/lib/auth/modules";

// Settings no tiene pantalla propia: lleva a su primer ítem que la persona
// pueda abrir — Usuarios (solo admin) o Cargos (Personal).
export default async function SettingsPage() {
  const profile = await requireProfile();
  if (profile.role === "admin") redirect("/settings/usuarios");
  if (hasModule(profile, "personal")) redirect("/settings/cargos");
  redirect(homePathFor());
}
