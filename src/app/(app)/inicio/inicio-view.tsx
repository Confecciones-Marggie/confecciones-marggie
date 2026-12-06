"use client";

import Link from "next/link";
import { CalendarCheck, CheckCircle2, Contact, KeyRound, UserPlus, Wallet, Warehouse, type LucideIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PAGE_CLASS, PageHeader, SectionHeader } from "@/components/shared/page-header";
import { useLang } from "@/context/language-context";
import { t, strings } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type Stage = "ready" | "next" | "later";

/** Las fases en el orden acordado (ver PLAN.md). Se actualiza al terminar cada una. */
const PHASES: { key: keyof typeof strings.inicio; icon: LucideIcon; stage: Stage }[] = [
  { key: "phase_fundacion", icon: KeyRound, stage: "ready" },
  { key: "phase_personal", icon: Contact, stage: "next" },
  { key: "phase_asistencia", icon: CalendarCheck, stage: "later" },
  { key: "phase_planilla", icon: Wallet, stage: "later" },
  { key: "phase_almacen", icon: Warehouse, stage: "later" },
];

const STAGE_BADGE: Record<Stage, { label: keyof typeof strings.inicio; variant: "success" | "default" | "outline" }> = {
  ready: { label: "phase_ready", variant: "success" },
  next: { label: "phase_next", variant: "default" },
  later: { label: "phase_later", variant: "outline" },
};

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
            const StageIcon = stage === "ready" ? CheckCircle2 : Icon;
            return (
              <li key={key} className="flex items-center gap-3 px-4 py-3">
                <span
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-full",
                    stage === "ready" ? "bg-success/15 text-success" : stage === "next" ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                  )}
                >
                  <StageIcon className="size-4" />
                </span>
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
