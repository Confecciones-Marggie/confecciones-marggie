"use client";

import * as React from "react";
import toast from "react-hot-toast";
import { Check, Plus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useConfirm } from "@/components/shared/confirm-dialog";
import { Field } from "@/components/shared/field";
import { FormSection } from "@/components/shared/form-section";
import { useDiscardGuard, useFormBaseline } from "@/components/shared/discard-guard";
import { ADD_BUTTON_CLASS, AddLabel, EmptyState, PAGE_CLASS, PageHeader, SectionHeader } from "@/components/shared/page-header";
import { useLang } from "@/context/language-context";
import { formatDateCompact, hoyPanama, weekdayName } from "@/lib/format";
import { t, strings } from "@/lib/i18n";
import { ICON } from "@/lib/ui/concepts";
import { esCambio, faltaMarcar, loCambio } from "@/lib/ponchadas";
import { matchesSearch } from "@/lib/search";
import { useFormErrors } from "@/lib/ui/use-form-errors";
import type { Propuesta } from "@/lib/feriados-io";
import type { Feriado, FeriadoInput, RevisionFeriados } from "@/services/feriados";
import { deleteFeriadoAction, saveFeriadoAction } from "./actions";

const VACIO: FeriadoInput = { fecha: "", nombre: "", seDescansa: "", cambiaron: null };

/** Quien cobra por semana: los que pueden cambiar un feriado. */
interface Persona {
  id: string;
  nombre: string;
  vinculo: string;
  fechaIngreso: string;
}


/** El calendario de feriados, por año. Tocar uno lo edita. */
export function FeriadosClient({ feriados, personas, revision }: { feriados: Feriado[]; personas: Persona[]; revision: RevisionFeriados }) {
  const { lang } = useLang();
  const tf = (k: keyof typeof strings.feriados) => t(lang, strings.feriados[k]);
  const [editing, setEditing] = React.useState<Feriado | "new" | null>(null);
  const [aplicando, setAplicando] = React.useState<string | null>(null);

  async function aplicar({ id, ...input }: Propuesta) {
    setAplicando(input.seDescansa);
    const res = await saveFeriadoAction(id, input);
    setAplicando(null);
    if (!res.ok) toast.error(res.error);
    else toast.success(t(lang, strings.planilla.saved));
  }

  const anios = [...new Set(feriados.map((f) => f.fecha.slice(0, 4)))].sort().reverse();

  return (
    <div className={PAGE_CLASS}>
      <PageHeader
        title={tf("title")}
        subtitle={tf("subtitle")}
        action={
          <Button size="sm" className={ADD_BUTTON_CLASS} onClick={() => setEditing("new")} aria-label={tf("add")}>
            <Plus className="size-4" />
            <AddLabel>{tf("add")}</AddLabel>
          </Button>
        }
      />

      {revision.estado !== "ok" && <p className="text-sm text-muted-foreground">{tf(revision.estado)}</p>}
      {revision.propuestas.length > 0 && (
        <section className="flex flex-col gap-2">
          <SectionHeader title={tf("revisar")} subtitle={tf("revisar_hint")} />
          <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
            {revision.propuestas.map((p) => (
              <li key={p.seDescansa} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                <span className="min-w-0 flex-1 font-medium text-foreground">
                  {p.nombre}
                  <span className="block text-xs font-normal text-muted-foreground">
                    {weekdayName(lang, p.fecha)} {formatDateCompact(lang, p.fecha)}
                    {p.seDescansa !== p.fecha && ` · ${tf("moved")} ${weekdayName(lang, p.seDescansa).toLowerCase()} ${formatDateCompact(lang, p.seDescansa)}`}
                  </span>
                </span>
                <Button size="sm" variant="outline" disabled={aplicando !== null} onClick={() => void aplicar(p)}>
                  <Check className="size-3.5" />
                  {tf(p.id ? "cambiar" : "agregar")}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {anios.length === 0 ? (
        <EmptyState size="page" icon={ICON.holiday}>
          {tf("empty")}
        </EmptyState>
      ) : (
        anios.map((anio) => (
          <section key={anio} className="flex flex-col gap-2">
            <SectionHeader title={anio} />
            <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
              {feriados
                .filter((f) => f.fecha.startsWith(anio))
                .map((f) => (
                  <li key={f.id}>
                    <button
                      type="button"
                      onClick={() => setEditing(f)}
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm transition-colors hover:bg-muted/40"
                    >
                      <span className="min-w-0 flex-1 font-medium text-foreground">
                        {f.nombre}
                        <span className="block text-xs font-normal text-muted-foreground">
                          {weekdayName(lang, f.fecha)}
                          {f.seDescansa !== f.fecha && ` · ${tf("moved")} ${weekdayName(lang, f.seDescansa).toLowerCase()} ${formatDateCompact(lang, f.seDescansa)}`}
                        </span>
                      </span>
                      {faltaMarcar(f, hoyPanama()) && (
                        <Badge variant="warning" className="font-normal">
                          {tf("sin_marcar")}
                        </Badge>
                      )}
                      <span className="shrink-0 text-muted-foreground">{formatDateCompact(lang, f.fecha)}</span>
                    </button>
                  </li>
                ))}
            </ul>
          </section>
        ))
      )}

      <FeriadoDialog personas={personas} feriado={editing === "new" ? undefined : (editing ?? undefined)} open={editing !== null} onOpenChange={(o) => !o && setEditing(null)} />
    </div>
  );
}

function FeriadoDialog({ feriado, personas, open, onOpenChange }: { feriado?: Feriado; personas: Persona[]; open: boolean; onOpenChange: (open: boolean) => void }) {
  const { lang } = useLang();
  const tf = (k: keyof typeof strings.feriados) => t(lang, strings.feriados[k]);
  const tt = (k: keyof typeof strings.planilla) => t(lang, strings.planilla[k]);
  const [form, setForm] = React.useState<FeriadoInput>(VACIO);
  const [submitting, setSubmitting] = React.useState(false);
  const { error, validate, clear, reset } = useFormErrors<"fecha" | "nombre" | "seDescansa">();
  const { isDirty, markSeeded } = useFormBaseline(() => JSON.stringify(form));
  const close = React.useCallback(() => onOpenChange(false), [onOpenChange]);
  // Antes del feriado no se sabe quién lo va a trabajar: se marca después.
  const marcable = esCambio(form) && form.fecha < hoyPanama();
  const candidatas = personas.filter((p) => p.fechaIngreso <= form.fecha);
  const { requestClose, dialog: discardDialog } = useDiscardGuard(isDirty, close);
  const { confirm, dialog: confirmDialog } = useConfirm();

  /* eslint-disable react-hooks/set-state-in-effect -- reset al abrir. */
  React.useEffect(() => {
    if (!open) return;
    setForm(feriado ? { fecha: feriado.fecha, nombre: feriado.nombre, seDescansa: feriado.seDescansa, cambiaron: feriado.cambiaron } : VACIO);
    reset();
    setSubmitting(false);
    markSeeded();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo al abrir.
  }, [open, feriado]);
  /* eslint-enable react-hooks/set-state-in-effect */

  async function act(fn: () => ReturnType<typeof saveFeriadoAction>, ok: string) {
    setSubmitting(true);
    const res = await fn();
    setSubmitting(false);
    if (!res.ok) return void toast.error(res.error);
    toast.success(ok);
    close();
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (
      !validate([
        ["nombre", !form.nombre.trim(), tf("v_nombre")],
        ["fecha", !form.fecha, tf("v_fecha")],
        ["seDescansa", !form.seDescansa, tf("v_fecha")],
      ])
    )
      return;
    void act(() => saveFeriadoAction(feriado?.id ?? null, { ...form, cambiaron: marcable ? (form.cambiaron ?? candidatas.filter((p) => loCambio({ cambiaron: null }, p)).map((p) => p.id)) : null }), tt("saved"));
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && void requestClose()}>
      <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto" onOpenAutoFocus={(e) => feriado && e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>{feriado ? tf("dlg_edit") : tf("add")}</DialogTitle>
        </DialogHeader>
        <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
          <Field label={tf("f_nombre")} required error={error("nombre")}>
            <Input
              autoComplete="off"
              maxLength={80}
              value={form.nombre}
              onChange={(ev) => {
                setForm((f) => ({ ...f, nombre: ev.target.value }));
                clear("nombre");
              }}
            />
          </Field>
          <Field label={tf("f_fecha")} icon={ICON.holiday} required error={error("fecha")}>
            <Input
              type="date"
              value={form.fecha}
              onChange={(ev) => {
                const fecha = ev.target.value;
                // El descanso sigue al feriado mientras no se haya cambiado aparte.
                setForm((f) => ({ ...f, fecha, seDescansa: f.seDescansa === f.fecha ? fecha : f.seDescansa }));
                clear("fecha");
                clear("seDescansa");
              }}
            />
          </Field>
          <Field label={tf("f_descansa")} icon={ICON.date} required hint={tf("f_descansa_hint")} error={error("seDescansa")}>
            <Input
              type="date"
              value={form.seDescansa}
              onChange={(ev) => {
                setForm((f) => ({ ...f, seDescansa: ev.target.value }));
                clear("seDescansa");
              }}
            />
          </Field>
          {esCambio(form) && !marcable && <p className="text-sm text-muted-foreground">{tf("quienes_luego")}</p>}
          {marcable && (
            <Quienes
              personas={candidatas}
              cambiaron={form.cambiaron ?? null}
              onChange={(cambiaron) => setForm((f) => ({ ...f, cambiaron }))}
            />
          )}
          <DialogFooter>
            {feriado && (
              <Button
                type="button"
                variant="ghost"
                className="sm:mr-auto"
                disabled={submitting}
                onClick={async () => {
                  if (!(await confirm({ title: tf("delete_title"), message: tf("delete_msg"), confirmLabel: tf("delete"), destructive: true }))) return;
                  await act(() => deleteFeriadoAction(feriado.id), tf("deleted"));
                }}
              >
                {tf("delete")}
              </Button>
            )}
            <Button type="button" variant="outline" onClick={() => void requestClose()} disabled={submitting}>
              {tt("cancel")}
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? tt("saving") : tt("save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
      {discardDialog}
      {confirmDialog}
    </Dialog>
  );
}

/** Quiénes cambiaron el feriado. Al tocar la primera, la lista queda anotada con nombre propio. */
function Quienes({ personas, cambiaron, onChange }: { personas: Persona[]; cambiaron: string[] | null; onChange: (ids: string[]) => void }) {
  const { lang } = useLang();
  const tf = (k: keyof typeof strings.feriados) => t(lang, strings.feriados[k]);
  const [q, setQ] = React.useState("");
  const marcados = personas.filter((p) => loCambio({ cambiaron }, p));
  // Quien ya salió de la empresa no se ve aquí, pero sigue anotado.
  const alternar = (id: string, si: boolean) => {
    const ids = cambiaron ?? marcados.map((p) => p.id);
    onChange(si ? [...ids, id] : ids.filter((x) => x !== id));
  };
  return (
    <FormSection icon={ICON.people} title={`${tf("quienes")} ${marcados.length} / ${personas.length}`} note={tf("quienes_hint")}>
      <Input type="search" value={q} onChange={(ev) => setQ(ev.target.value)} placeholder={tf("quienes_buscar")} aria-label={tf("quienes_buscar")} />
      <ul className="max-h-60 divide-y divide-border overflow-y-auto rounded-lg border border-border text-sm">
        {personas
          .filter((p) => matchesSearch(p.nombre, q))
          .map((p) => (
            <li key={p.id}>
              <label className="flex cursor-pointer items-center gap-3 px-3 py-2">
                <input type="checkbox" className="size-4 accent-primary" checked={loCambio({ cambiaron }, p)} onChange={(ev) => alternar(p.id, ev.target.checked)} />
                <span className="min-w-0 flex-1">{p.nombre}</span>
                {p.vinculo === "honorarios" && <span className="shrink-0 text-xs text-muted-foreground">{t(lang, strings.planilla.tipo_honorarios)}</span>}
              </label>
            </li>
          ))}
      </ul>
    </FormSection>
  );
}
