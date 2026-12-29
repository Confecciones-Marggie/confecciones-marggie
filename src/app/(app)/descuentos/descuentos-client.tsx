"use client";

import * as React from "react";
import { Plus, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ADD_BUTTON_CLASS, AddLabel, EmptyState, PAGE_CLASS, PageHeader, ShowToggle } from "@/components/shared/page-header";
import { useLang } from "@/context/language-context";
import { estaTerminado, type Descuento } from "@/lib/descuentos";
import { hoyPanama } from "@/lib/format";
import { t, strings } from "@/lib/i18n";
import { TIPOS_DESCUENTO, type TipoDescuento } from "@/lib/planilla";
import { matchesSearch } from "@/lib/search";
import { ICON } from "@/lib/ui/concepts";
import { DescuentoDialog, type Persona } from "./descuento-dialog";
import { DescuentosLista } from "./descuentos-lista";

/** Los descuentos de todos: buscar por persona o acreedor, agregar un anticipo, marcar un paz y salvo. */
export function DescuentosClient({ descuentos, personas }: { descuentos: Descuento[]; personas: Persona[] }) {
  const { lang } = useLang();
  const tt = (k: keyof typeof strings.descuentos) => t(lang, strings.descuentos[k]);
  const [query, setQuery] = React.useState("");
  const [tipo, setTipo] = React.useState<TipoDescuento | "all">("all");
  const [terminados, setTerminados] = React.useState(false);
  const [adding, setAdding] = React.useState(false);

  const hoy = hoyPanama();
  const activos = descuentos.filter((d) => !estaTerminado(d, hoy)).length;
  const rows = descuentos.filter(
    (d) =>
      (terminados || !estaTerminado(d, hoy)) &&
      (tipo === "all" || d.tipo === tipo) &&
      // «Ana Pérez» encuentra a «Pérez, Ana».
      query.split(/\s+/).every((w) => matchesSearch(`${d.empleadoNombre} ${d.acreedor ?? ""}`, w))
  );

  return (
    <div className={PAGE_CLASS}>
      <PageHeader
        title={tt("title")}
        meta={`${activos} ${tt("activos")}`}
        subtitle={tt("subtitle")}
        action={
          <Button size="sm" className={ADD_BUTTON_CLASS} onClick={() => setAdding(true)} aria-label={tt("add")}>
            <Plus className="size-4" />
            <AddLabel>{tt("add")}</AddLabel>
          </Button>
        }
      />

      {descuentos.length === 0 ? (
        <EmptyState size="page" icon={ICON.deduction}>
          {tt("empty")}
        </EmptyState>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-0 flex-1 basis-60">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input className="pl-9" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tt("search")} aria-label={tt("search")} />
            </div>
            <Select value={tipo} onValueChange={(v) => setTipo(v as TipoDescuento | "all")}>
              <SelectTrigger className="w-full min-[480px]:w-52" aria-label={tt("f_tipo")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{tt("all_tipos")}</SelectItem>
                {TIPOS_DESCUENTO.map((x) => (
                  <SelectItem key={x} value={x}>
                    {t(lang, strings.planilla[`d_${x}`])}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <ShowToggle checked={terminados} onChange={setTerminados} label={tt("show_terminados")} className="px-1" />
          </div>
          {rows.length === 0 ? (
            <EmptyState>{tt("no_results")}</EmptyState>
          ) : (
            <div className="overflow-hidden rounded-lg border border-border bg-card">
              <DescuentosLista descuentos={rows} conPersona className="px-4" />
            </div>
          )}
        </>
      )}

      {adding && <DescuentoDialog personas={personas} onClose={() => setAdding(false)} />}
    </div>
  );
}
