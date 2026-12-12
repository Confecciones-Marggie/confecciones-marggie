import { requireModule } from "@/lib/auth/dal";
import { getCargos, getEmpleados } from "@/services/personal";
import { PersonalClient } from "./personal-client";

// Personal: la lista del personal. `requireModule("personal")` rebota a quien
// no lo tiene; la RLS de `empleados` es la última línea.
export const dynamic = "force-dynamic";

export default async function PersonalPage() {
  await requireModule("personal");
  const [empleados, cargos] = await Promise.all([getEmpleados(), getCargos()]);
  return <PersonalClient empleados={empleados} cargos={cargos} />;
}
