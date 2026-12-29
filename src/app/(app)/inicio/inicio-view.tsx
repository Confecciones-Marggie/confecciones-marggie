"use client";

import Link from "next/link";
import { CheckCircle2, KeyRound, UserPlus, type LucideIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PAGE_CLASS, PageHeader, SectionHeader } from "@/components/shared/page-header";
import { RowIcon } from "@/components/shared/row-icon";
import { useLang } from "@/context/language-context";
import { t, strings } from "@/lib/i18n";
import { ICON } from "@/lib/ui/concepts";

type Stage = "ready" | "testing" | "next" | "later";

/** Las fases en el orden acordado (ver PLAN.md). Se actualiza al terminar cada una. */
const PHASES: { key: keyof typeof strings.inicio; icon: LucideIcon; stage: Stage }[] = [
  { key: "phase_fundacion", icon: KeyRound, stage: "ready" },
  { key: "phase_personal", icon: ICON.staff, stage: "ready" },
  { key: "phase_asistencia", icon: ICON.attendance, stage: "next" },
  { key: "phase_planilla", icon: ICON.payroll, stage: "testing" },
  { key: "phase_almacen", icon: ICON.warehouse, stage: "later" },
];

const STAGE_BADGE: Record<Stage, { label: keyof typeof strings.inicio; variant: "success" | "warning" | "default" | "outline" }> = {
  ready: { label: "phase_ready", variant: "success" },
  testing: { label: "phase_testing", variant: "warning" },
  next: { label: "phase_next", variant: "default" },
  later: { label: "phase_later", variant: "outline" },
};

const TONE = { ready: "success", testing: "warning", next: "primary", later: "muted" } as const;

export function InicioView({ firstName, isAdmin }: { firstName: string | null; isAdmin: boolean }) {
  const { lang } = useLang();
  const tt = (k: keyof typeof strings.inicio) => t(lang, strings.inicio[k]);

  return (
    <div className={PAGE_CLASS}>
      <PageHeader
        title={firstName ? `${tt("greeting")}, ${firstName}` : tt("title")}
        subtitle={tt("subtitle")}
        action={
          isAdmin ? (
            <Button asChild size="sm" variant="outline">
              <Link href="/settings/usuarios">
                <UserPlus className="size-3.5" />
                {tt("users_cta")}
              </Link>
            </Button>
          ) : undefined
        }
      />

      <section className="flex flex-col gap-3">
        <SectionHeader title={tt("roadmap_title")} subtitle={tt("roadmap_hint")} />
        <ol className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
          {PHASES.map(({ key, icon: Icon, stage }, i) => {
            const badge = STAGE_BADGE[stage];
            return (
              <li key={key} className="flex items-center gap-3 px-4 py-3">
                <RowIcon icon={stage === "ready" ? CheckCircle2 : Icon} tone={TONE[stage]} />
                <span className="min-w-0 flex-1 text-sm text-foreground">
                  <span className="mr-1.5 text-muted-foreground tabular-nums">{i + 1}.</span>
                  {tt(key)}
                </span>
                <Badge variant={badge.variant}>{tt(badge.label)}</Badge>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
