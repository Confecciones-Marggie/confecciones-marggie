import { requireModule } from "@/lib/auth/dal";
import { getCargos } from "@/services/personal";
import { CargosClient } from "./cargos-client";

// Settings → Cargos: la lista de cargos. La edita quien tiene Personal.
export const dynamic = "force-dynamic";

export default async function CargosPage() {
  await requireModule("personal");
  const cargos = await getCargos();
  return <CargosClient cargos={cargos} />;
}
