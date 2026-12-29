import type { LucideIcon } from "lucide-react";

import { strings } from "@/lib/i18n";
import type { AppModule } from "@/lib/auth/modules";
import { ICON } from "@/lib/ui/concepts";

type Entry = { es: string; en: string };

/**
 * Nombre, descripción e ícono de cada módulo en la pantalla de Usuarios. El ícono es el del menú
 * principal (un concepto, un ícono: ver UI-RULES.md).
 */
export const MODULE_LABELS: Record<AppModule, { label: Entry; hint: Entry; icon: LucideIcon }> = {
  personal: { label: strings.usuarios.mod_personal, hint: strings.usuarios.mod_personal_hint, icon: ICON.staff },
  asistencia: { label: strings.usuarios.mod_asistencia, hint: strings.usuarios.mod_asistencia_hint, icon: ICON.attendance },
  planilla: { label: strings.usuarios.mod_planilla, hint: strings.usuarios.mod_planilla_hint, icon: ICON.payroll },
  almacen: { label: strings.usuarios.mod_almacen, hint: strings.usuarios.mod_almacen_hint, icon: ICON.warehouse },
};
