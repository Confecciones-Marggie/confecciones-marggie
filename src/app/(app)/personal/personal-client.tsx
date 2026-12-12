"use client";

import * as React from "react";
import Link from "next/link";
import { Plus, Search } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ADD_BUTTON_CLASS, AddLabel, EmptyState, PAGE_CLASS, PageHeader, ShowToggle } from "@/components/shared/page-header";
import { useLang } from "@/context/language-context";
import { t, strings } from "@/lib/i18n";
import { AREAS, FRECUENCIAS, type Area, type Frecuencia } from "@/lib/personal";
import { matchesSearch } from "@/lib/search";
import { ICON } from "@/lib/ui/concepts";
import { cn } from "@/lib/utils";
import type { Cargo, Empleado } from "@/types/personal";
import { EmpleadoFormDialog } from "./empleado-form-dialog";
import { areaLabel, frecuenciaLabel, horarioLabel, vinculoLabel } from "./labels";

/**
 * La lista del personal: buscar por nombre, cédula o número; filtrar por
 * área y frecuencia; los inactivos escondidos salvo que se pidan. Cada fila
 * abre la ficha. En el teléfono cada persona es una tarjeta.
 */
export function PersonalClient({ empleados, cargos }: { empleados: Empleado[]; cargos: Cargo[] }) {
  const { lang } = useLang();
  const tt = (k: keyof typeof strings.personal) => t(lang, strings.personal[k]);
  const [query, setQuery] = React.useState("");
  const [area, setArea] = React.useState<Area | "all">("all");
  const [freq, setFreq] = React.useState<Frecuencia | "all">("all");
  const [showInactive, setShowInactive] = React.useState(false);
  const [adding, setAdding] = React.useState(false);

  const activos = empleados.filter((e) => e.activo).length;
  const rows = empleados.filter(
    (e) =>
      (showInactive || e.activo) &&
      (area === "all" || e.area === area) &&
      (freq === "all" || e.frecuencia === freq) &&
      (!query.trim() ||
        matchesSearch(`${e.nombre} ${e.apellido}`, query) ||
        matchesSearch(`${e.apellido} ${e.nombre}`, query) ||
        e.cedula.includes(query.trim().toUpperCase()) ||
        String(e.numero ?? "") === query.trim())
  );

  return (
    <div className={PAGE_CLASS}>
      <PageHeader
        title={tt("title")}
        meta={`${activos} ${tt("count_active")}`}
        subtitle={tt("subtitle")}
        action={
          <Button size="sm" className={ADD_BUTTON_CLASS} onClick={() => setAdding(true)} aria-label={tt("add")}>
            <Plus className="size-4" />
            <AddLabel>{tt("add")}</AddLabel>
          </Button>
        }
      />

      {empleados.length === 0 ? (
        <EmptyState size="page" icon={ICON.staff}>
          {tt("empty")}
        </EmptyState>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-0 flex-1 basis-60">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input className="pl-9" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tt("search")} aria-label={tt("search")} />
            </div>
            <Select value={area} onValueChange={(v) => setArea(v as Area | "all")}>
              <SelectTrigger className="w-full min-[480px]:w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{tt("all_areas")}</SelectItem>
                {AREAS.map((a) => (
                  <SelectItem key={a} value={a}>
                    {areaLabel(lang, a)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={freq} onValueChange={(v) => setFreq(v as Frecuencia | "all")}>
              <SelectTrigger className="w-full min-[480px]:w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{tt("all_freq")}</SelectItem>
                {FRECUENCIAS.map((f) => (
                  <SelectItem key={f} value={f}>
                    {frecuenciaLabel(lang, f)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <ShowToggle checked={showInactive} onChange={setShowInactive} label={tt("show_inactive")} className="px-1" />
          </div>

          {rows.length === 0 ? (
            <EmptyState>{tt("no_results")}</EmptyState>
          ) : (
            <div className="overflow-hidden rounded-lg border border-border bg-card">
              <div className="hidden grid-cols-[64px_minmax(0,2.2fr)_minmax(0,1.6fr)_minmax(0,1.2fr)] gap-4 border-b border-border px-4 py-2.5 text-xs text-muted-foreground md:grid">
                <span>{tt("col_number")}</span>
                <span>{tt("col_person")}</span>
                <span>{tt("col_cargo")}</span>
                <span>{tt("col_pay")}</span>
              </div>
              <ul className="divide-y divide-border">
                {rows.map((e) => (
                  <li key={e.id}>
                    <Link
                      href={`/personal/${e.id}`}
                      className={cn(
                        "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-3 transition-colors hover:bg-muted/40 md:grid-cols-[64px_minmax(0,2.2fr)_minmax(0,1.6fr)_minmax(0,1.2fr)]",
                        !e.activo && "opacity-60"
                      )}
                    >
                      <span className="hidden text-sm text-muted-foreground tabular-nums md:block">{e.numero ?? "—"}</span>
                      <span className="min-w-0">
                        <span className="flex items-center gap-2 truncate text-sm font-medium text-foreground">
                          <span className="truncate">
                            {e.apellido}, {e.nombre}
                          </span>
                          {!e.activo && <Badge variant="outline">{tt("inactive")}</Badge>}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {e.cedula}
                          {e.numero != null && <span className="md:hidden"> · #{e.numero}</span>}
                        </span>
                      </span>
                      <span className="col-span-2 min-w-0 text-xs text-muted-foreground md:col-span-1 md:text-sm">
                        <span className="text-foreground">{e.cargoNombre}</span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {areaLabel(lang, e.area)} · {horarioLabel(lang, e.horario)}
                        </span>
                      </span>
                      <span className="col-start-2 row-start-1 flex flex-wrap justify-end gap-1 md:col-start-auto md:row-start-auto md:justify-start">
                        <Badge variant="secondary" className="font-normal">
                          {frecuenciaLabel(lang, e.frecuencia)}
                        </Badge>
                        {e.vinculo === "honorarios" && (
                          <Badge variant="warning" className="font-normal">
                            {vinculoLabel(lang, e.vinculo)}
                          </Badge>
                        )}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}

      <EmpleadoFormDialog cargos={cargos} open={adding} onOpenChange={setAdding} />
    </div>
  );
}
