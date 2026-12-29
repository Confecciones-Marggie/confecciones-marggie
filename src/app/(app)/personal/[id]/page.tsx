import { notFound } from "next/navigation";

import { requireModule } from "@/lib/auth/dal";
import { hasModule } from "@/lib/auth/modules";
import { getDescuentos } from "@/services/descuentos";
import { getCargos, getEmpleado, getPago } from "@/services/personal";
import { FichaClient } from "./ficha-client";

// Ficha de una persona. Pago y descuentos solo se piden (y se muestran)
// a quien tiene Planilla; la RLS repite la regla.
export const dynamic = "force-dynamic";

export default async function EmpleadoPage({ params }: { params: Promise<{ id: string }> }) {
  const profile = await requireModule("personal");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const canPay = hasModule(profile, "planilla");
  const [empleado, cargos, pago, descuentos] = await Promise.all([getEmpleado(id), getCargos(), canPay ? getPago(id) : null, canPay ? getDescuentos(id) : []]);
  if (!empleado) notFound();
  return <FichaClient empleado={empleado} cargos={cargos} pago={pago} descuentos={descuentos} canPay={canPay} />;
}
