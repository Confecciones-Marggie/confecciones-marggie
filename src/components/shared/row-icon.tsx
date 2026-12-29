import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

const TONE = {
  muted: "bg-muted text-muted-foreground",
  primary: "bg-primary/10 text-primary",
  success: "bg-success/15 text-success",
  warning: "bg-warning/15 text-warning",
};

/** El ícono en círculo al inicio de una fila: dice de qué es la fila, y con su color, en qué estado está. */
export function RowIcon({ icon: Icon, tone = "muted" }: { icon: LucideIcon; tone?: keyof typeof TONE }) {
  return (
    <span aria-hidden className={cn("flex size-8 shrink-0 items-center justify-center rounded-full", TONE[tone])}>
      <Icon className="size-4" />
    </span>
  );
}
