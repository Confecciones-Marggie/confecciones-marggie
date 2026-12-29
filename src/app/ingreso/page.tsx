import type { Metadata } from "next";

import { IngresoForm } from "./ingreso-form";

// Formulario público para personal nuevo (el enlace que se manda por
// WhatsApp). Sin sesión: `/ingreso` está en PUBLIC_PREFIXES (lib/supabase/proxy.ts).
export const metadata: Metadata = {
  title: "Formulario de ingreso · Confecciones Marggie",
  description: "Llena tus datos para entrar a trabajar en Confecciones Marggie.",
  robots: { index: false, follow: false },
};

export default function IngresoPage() {
  return <IngresoForm />;
}
