import { requireModule } from "@/lib/auth/dal";
import { getDescuentos } from "@/services/descuentos";
import { getEmpleados } from "@/services/personal";
import { DescuentosClient } from "./descuentos-client";

// Préstamos y descuentos de todo el personal. Es dinero: solo Planilla.
export const dynamic = "force-dynamic";

export default async function DescuentosPage() {
  await requireModule("planilla");
  const [descuentos, empleados] = await Promise.all([getDescuentos(), getEmpleados()]);
  const personas = empleados.filter((e) => e.activo).map((e) => ({ id: e.id, nombre: `${e.apellido}, ${e.nombre}` }));
  return <DescuentosClient descuentos={descuentos} personas={personas} />;
}
