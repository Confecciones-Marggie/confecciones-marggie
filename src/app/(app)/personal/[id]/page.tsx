import { notFound } from "next/navigation";

import { requireModule } from "@/lib/auth/dal";
import { hasModule } from "@/lib/auth/modules";
import { getCargos, getEmpleado, getPago } from "@/services/personal";
import { FichaClient } from "./ficha-client";

// Ficha de una persona. El bloque de Pago solo se pide (y se muestra) a
// quien tiene Planilla; la RLS de `empleado_pago` repite la regla.
export const dynamic = "force-dynamic";

export default async function EmpleadoPage({ params }: { params: Promise<{ id: string }> }) {
  const profile = await requireModule("personal");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const canPay = hasModule(profile, "planilla");
  const [empleado, cargos, pago] = await Promise.all([getEmpleado(id), getCargos(), canPay ? getPago(id) : Promise.resolve(null)]);
  if (!empleado) notFound();
  return <FichaClient empleado={empleado} cargos={cargos} pago={pago} canPay={canPay} />;
}
