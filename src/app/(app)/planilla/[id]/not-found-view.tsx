"use client";

import { EmptyState, PAGE_CLASS, PageHeader } from "@/components/shared/page-header";
import { useLang } from "@/context/language-context";
import { t, strings } from "@/lib/i18n";
import { ICON } from "@/lib/ui/concepts";

export function PlanillaNotFound() {
  const { lang } = useLang();
  return (
    <div className={PAGE_CLASS}>
      <PageHeader title={t(lang, strings.planilla.title)} back={{ href: "/planilla", label: t(lang, strings.planilla.back) }} />
      <EmptyState size="page" icon={ICON.payroll}>
        {t(lang, strings.planilla.not_found)}
      </EmptyState>
    </div>
  );
}
