"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Lock, MoreHorizontal, Printer, RefreshCw, Search, Trash2 } from "lucide-react";
import toast from "react-hot-toast";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { useConfirm } from "@/components/shared/confirm-dialog";
import { EmptyState, PAGE_CLASS, PageHeader } from "@/components/shared/page-header";
import { useLang } from "@/context/language-context";
import { formatDateCompact } from "@/lib/format";
import { t, strings } from "@/lib/i18n";
import { formatMoney } from "@/lib/personal";
import { matchesSearch } from "@/lib/search";
import { ICON } from "@/lib/ui/concepts";
import type { Linea, PlanillaDetalle } from "@/services/planilla";
import { cerrarAction, eliminarAction, recalcularAction } from "../actions";
import { periodoLabel, tipoLabel } from "../labels";
import { ArchivoBanco } from "./archivo-banco";
import { ComprobantesDialog } from "./comprobantes-dialog";
import { ComprobantesImpresion } from "./comprobantes-impresion";
import { HojaImpresion } from "./hoja-impresion";
import { ImportarPonchadas } from "./importar-ponchadas";
import { LineaDialog } from "./linea-dialog";

const COLS = "md:grid-cols-[minmax(0,2.4fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]";

/**
 * Un pago: una línea por persona con lo que gana, lo de ley, los descuentos y
 * el neto. En borrador, cada línea se abre para poner horas, días o un ajuste.
 */
export function PlanillaDetailClient({ planilla: p, correoListo }: { planilla: PlanillaDetalle; correoListo: boolean }) {
  const { lang } = useLang();
  const tt = (k: keyof typeof strings.planilla) => t(lang, strings.planilla[k]);
  const router = useRouter();
  const { confirm, dialog: confirmDialog } = useConfirm();
  const [query, setQuery] = React.useState("");
  const [editing, setEditing] = React.useState<Linea | null>(null);
  const [busy, setBusy] = React.useState(false);
  /** Los comprobantes que se están imprimiendo; vacío = la hoja de la planilla. */
  const [comprobantes, setComprobantes] = React.useState<Linea[]>([]);
  React.useEffect(() => {
    if (comprobantes.length === 0) return;
    const listo = () => setComprobantes([]);
    window.addEventListener("afterprint", listo);
    window.print();
    return () => window.removeEventListener("afterprint", listo);
  }, [comprobantes]);
  const abierta = p.estado === "borrador";

  const rows = p.lineas.filter(
    (l) => !query.trim() || matchesSearch(l.nombre, query) || l.cedula.includes(query.trim().toUpperCase()) || String(l.numero ?? "") === query.trim()
  );
  const sum = (f: (l: Linea) => number) => p.lineas.reduce((s, l) => s + f(l), 0);
  const ley = (l: Linea) => l.cssCents + l.seCents + l.isrCents;
  const pendientes = p.lineas.filter((l) => l.descuentos.some((d) => d.motivo === "no_alcanzo")).length;

  async function act(fn: () => Promise<{ ok: true } | { ok: false; error: string }>, ok: string) {
    setBusy(true);
    const res = await fn();
    setBusy(false);
    if (res.ok) toast.success(ok);
    else toast.error(res.error);
    return res.ok;
  }

  async function borrar() {
    if (!(await confirm({ title: tt("delete_title"), message: tt("delete_msg"), confirmLabel: tt("delete"), destructive: true }))) return;
    if (await act(() => eliminarAction(p.id), tt("deleted"))) router.push("/planilla");
  }

  const avisos = (l: Linea) => (
    <>
      {abierta && l.horasAMano && (
        <Badge variant="secondary" className="font-normal">
          {tt("a_mano")}
        </Badge>
      )}
      {l.sinCuenta && (
        <Badge variant="warning" className="font-normal">
          {tt("sin_cuenta")}
        </Badge>
      )}
      {l.descuentos.some((d) => d.motivo === "no_alcanzo") && (
        <Badge variant="destructive" className="font-normal">
          {tt("no_alcanzo")}
        </Badge>
      )}
    </>
  );

  return (
    <>
      <div className={`${PAGE_CLASS} print:hidden`}>
        <PageHeader
          back={{ href: "/planilla", label: tt("back") }}
          title={
            <>
              {tipoLabel(lang, p.tipo)}
              <Badge variant={abierta ? "warning" : "success"} className="font-normal">
                {tt(p.estado)}
              </Badge>
            </>
          }
          meta={`${periodoLabel(lang, p)} · ${tt("pago")} ${formatDateCompact(lang, p.fechaPago)}`}
          action={
            <>
              {abierta ? (
                <>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button size="icon" variant="ghost" className="size-8" disabled={busy} aria-label={tt("more")} title={tt("more")}>
                        <MoreHorizontal className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="print:hidden">
                      <DropdownMenuItem onSelect={() => window.print()}>
                        <Printer />
                        {tt("print")}
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => void act(() => recalcularAction(p.id), tt("recalc_done"))}>
                        <RefreshCw />
                        {tt("recalc")}
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem variant="destructive" onSelect={() => void borrar()}>
                        <Trash2 />
                        {tt("delete")}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                  {p.lineas.some((l) => l.formaPago === "hora") && <ImportarPonchadas planillaId={p.id} disabled={busy} />}
                  <Button
                    size="sm"
                    disabled={busy}
                    onClick={async () => {
                      if (!(await confirm({ title: tt("close_title"), message: tt("close_msg"), confirmLabel: tt("close") }))) return;
                      await act(() => cerrarAction(p.id), tt("closed_ok"));
                    }}
                  >
                    <Lock className="size-3.5" />
                    {tt("close")}
                  </Button>
                </>
              ) : (
                <>
                  <Button size="sm" variant="outline" onClick={() => window.print()}>
                    <Printer className="size-3.5" />
                    {tt("print")}
                  </Button>
                  <ComprobantesDialog planillaId={p.id} lineas={p.lineas} correoListo={correoListo} onImprimir={setComprobantes} />
                  <ArchivoBanco planillaId={p.id} archivo={`ACH ${p.tipo} ${p.fechaPago}.xls`} />
                </>
              )}
            </>
          }
        />

        {(p.quintaSemana || pendientes > 0 || p.feriados.length > 0) && (
          <div className="flex flex-wrap gap-2 text-sm">
            {p.feriados.map((f) => (
              <Badge key={f.id} variant="secondary">
                <ICON.holiday />
                {tt("feriado")}: {f.nombre}, {formatDateCompact(lang, f.seDescansa)}
              </Badge>
            ))}
            {p.quintaSemana && <Badge variant="secondary">{tt("quinta")}</Badge>}
            {pendientes > 0 && (
              <Badge variant="destructive">
                <ICON.deduction />
                {tt("pendientes")}: {pendientes}
              </Badge>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(
            [
              [ICON.salary, tt("col_bruto"), sum((l) => l.brutoCents)],
              [ICON.statutory, tt("col_ley"), sum(ley)],
              [ICON.deduction, tt("col_desc"), sum((l) => l.descuentosCents)],
              [ICON.payroll, tt("col_neto"), sum((l) => l.netoCents)],
            ] as const
          ).map(([Icon, label, cents]) => (
            <div key={label} className="rounded-lg border border-border bg-card px-4 py-3">
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Icon className="size-3.5" />
                {label}
              </p>
              <p className="text-lg font-semibold text-foreground tabular-nums">{formatMoney(cents)}</p>
            </div>
          ))}
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tt("search")} aria-label={tt("search")} />
        </div>

        {rows.length === 0 ? (
          <EmptyState>{tt("no_results")}</EmptyState>
        ) : (
          <div className="overflow-hidden rounded-lg border border-border bg-card">
            <div className={`hidden gap-4 border-b border-border px-4 py-2.5 text-xs text-muted-foreground md:grid ${COLS}`}>
              <span>{tt("col_person")}</span>
              <span className="text-right">{tt("col_horas")}</span>
              <span className="text-right">{tt("col_bruto")}</span>
              <span className="text-right">{tt("col_ley")}</span>
              <span className="text-right">{tt("col_desc")}</span>
              <span className="text-right">{tt("col_neto")}</span>
            </div>
            <ul className="divide-y divide-border">
              {rows.map((l) => (
                <li key={l.id}>
                  <button
                    type="button"
                    onClick={() => setEditing(l)}
                    className={`grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-3 text-left text-sm transition-colors hover:bg-muted/40 ${COLS}`}
                  >
                    <span className="min-w-0">
                      <span className="flex items-center gap-2 font-medium text-foreground">
                        <span className="truncate">{l.nombre}</span>
                        <span className="hidden shrink-0 gap-1 md:flex">{avisos(l)}</span>
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {l.numero != null && `#${l.numero} · `}
                        {l.cedula}
                      </span>
                      <span className="mt-1 flex flex-wrap gap-1 empty:hidden md:hidden">{avisos(l)}</span>
                    </span>
                    <span className="hidden text-right text-muted-foreground tabular-nums md:block">
                      {l.formaPago === "hora" ? `${l.horas} ${tt("horas")}` : l.diasDescontados ? `−${l.diasDescontados} d` : tt("sueldo_fijo")}
                    </span>
                    <span className="hidden text-right tabular-nums md:block">{formatMoney(l.brutoCents)}</span>
                    <span className="hidden text-right text-muted-foreground tabular-nums md:block">{formatMoney(ley(l))}</span>
                    <span className="hidden text-right text-muted-foreground tabular-nums md:block">{formatMoney(l.descuentosCents)}</span>
                    <span className="text-right font-medium text-foreground tabular-nums">
                      {formatMoney(l.netoCents)}
                      <span className="block text-xs font-normal text-muted-foreground md:hidden">
                        {l.formaPago === "hora" ? `${l.horas} ${tt("horas")}` : tt("sueldo_fijo")}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <LineaDialog planillaId={p.id} linea={editing} readOnly={!abierta} onOpenChange={(o) => !o && setEditing(null)} onImprimir={(l) => {
          setEditing(null);
          setComprobantes([l]);
        }} />
        {confirmDialog}
      </div>
      {comprobantes.length > 0 ? <ComprobantesImpresion planilla={p} lineas={comprobantes} /> : <HojaImpresion lang={lang} planilla={p} />}
    </>
  );
}
