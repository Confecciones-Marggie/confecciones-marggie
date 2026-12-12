"use client";

import * as React from "react";
import toast from "react-hot-toast";
import { Plus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/shared/field";
import { useDiscardGuard, useFormBaseline } from "@/components/shared/discard-guard";
import { ADD_BUTTON_CLASS, AddLabel, EmptyState, PAGE_CLASS, PageHeader, SectionHeader, ShowToggle } from "@/components/shared/page-header";
import { useLang } from "@/context/language-context";
import { t, strings } from "@/lib/i18n";
import { AREAS, HORARIOS, type Area, type Horario } from "@/lib/personal";
import { ICON } from "@/lib/ui/concepts";
import { useFormErrors } from "@/lib/ui/use-form-errors";
import { cn } from "@/lib/utils";
import type { Cargo, CargoInput } from "@/types/personal";
import { areaLabel, horarioHint, horarioLabel } from "../../personal/labels";
import { saveCargoAction } from "./actions";

/** La lista de cargos, por área. Tocar uno lo edita; «Agregar cargo» arriba. */
export function CargosClient({ cargos }: { cargos: Cargo[] }) {
  const { lang } = useLang();
  const tc = (k: keyof typeof strings.cargos) => t(lang, strings.cargos[k]);
  const [showOff, setShowOff] = React.useState(false);
  const [editing, setEditing] = React.useState<Cargo | "new" | null>(null);
  const visible = cargos.filter((c) => showOff || c.activo);

  return (
    <div className={PAGE_CLASS}>
      <PageHeader
        title={tc("title")}
        subtitle={tc("subtitle")}
        action={
          <Button size="sm" className={ADD_BUTTON_CLASS} onClick={() => setEditing("new")} aria-label={tc("add")}>
            <Plus className="size-4" />
            <AddLabel>{tc("add")}</AddLabel>
          </Button>
        }
      />

      {cargos.some((c) => !c.activo) && <ShowToggle checked={showOff} onChange={setShowOff} label={tc("show_inactive")} />}

      {visible.length === 0 ? (
        <EmptyState size="page" icon={ICON.cargo}>
          {tc("empty")}
        </EmptyState>
      ) : (
        AREAS.map((area) => {
          const list = visible.filter((c) => c.area === area);
          if (list.length === 0) return null;
          return (
            <section key={area} className="flex flex-col gap-2">
              <SectionHeader title={areaLabel(lang, area)} />
              <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
                {list.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => setEditing(c)}
                      className={cn("flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-muted/40", !c.activo && "opacity-60")}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2 text-sm font-medium text-foreground">
                          {c.nombre}
                          {!c.activo && <Badge variant="outline">{tc("off")}</Badge>}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {horarioLabel(lang, c.horario)} · {horarioHint(lang, c.horario)}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                        {c.empleados} {tc("people")}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          );
        })
      )}

      <CargoDialog cargo={editing === "new" ? undefined : (editing ?? undefined)} open={editing !== null} onOpenChange={(o) => !o && setEditing(null)} />
    </div>
  );
}

function CargoDialog({ cargo, open, onOpenChange }: { cargo?: Cargo; open: boolean; onOpenChange: (open: boolean) => void }) {
  const { lang } = useLang();
  const tc = (k: keyof typeof strings.cargos) => t(lang, strings.cargos[k]);
  const tp = (k: keyof typeof strings.personal) => t(lang, strings.personal[k]);
  const [form, setForm] = React.useState<CargoInput>({ nombre: "", area: "taller", horario: "taller_40", activo: true });
  const [submitting, setSubmitting] = React.useState(false);
  const { error, validate, clear, reset } = useFormErrors<"nombre">();
  const { isDirty, markSeeded } = useFormBaseline(() => JSON.stringify(form));
  const close = React.useCallback(() => onOpenChange(false), [onOpenChange]);
  const { requestClose, dialog: discardDialog } = useDiscardGuard(isDirty, close);

  /* eslint-disable react-hooks/set-state-in-effect -- reset al abrir. */
  React.useEffect(() => {
    if (!open) return;
    setForm(cargo ? { nombre: cargo.nombre, area: cargo.area, horario: cargo.horario, activo: cargo.activo } : { nombre: "", area: "taller", horario: "taller_40", activo: true });
    reset();
    setSubmitting(false);
    markSeeded();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo al abrir.
  }, [open, cargo]);
  /* eslint-enable react-hooks/set-state-in-effect */

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate([["nombre", !form.nombre.trim(), tc("v_nombre")]])) return;
    setSubmitting(true);
    const res = await saveCargoAction(cargo?.id ?? null, form);
    if (!res.ok) {
      toast.error(res.error);
      setSubmitting(false);
      return;
    }
    toast.success(tc("saved"));
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && void requestClose()}>
      <DialogContent className="max-w-md" onOpenAutoFocus={(e) => cargo && e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>{cargo ? tc("dlg_edit") : tc("dlg_new")}</DialogTitle>
        </DialogHeader>
        <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
          <Field label={tc("f_nombre")} icon={ICON.cargo} required error={error("nombre")}>
            <Input
              autoFocus={!cargo}
              autoComplete="off"
              value={form.nombre}
              onChange={(ev) => {
                setForm((f) => ({ ...f, nombre: ev.target.value }));
                clear("nombre");
              }}
            />
          </Field>
          <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
            <Field label={tp("f_area")} required>
              <Select
                value={form.area}
                onValueChange={(v) => {
                  const area = v as Area;
                  // El horario sigue al área, salvo en el taller (40 o 48 h).
                  setForm((f) => ({ ...f, area, horario: area === "taller" ? (f.horario.startsWith("taller") ? f.horario : "taller_40") : area }));
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {AREAS.map((a) => (
                    <SelectItem key={a} value={a}>
                      {areaLabel(lang, a)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label={tp("f_horario")} icon={ICON.schedule} required hint={horarioHint(lang, form.horario)}>
              <Select value={form.horario} onValueChange={(v) => setForm((f) => ({ ...f, horario: v as Horario }))}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {HORARIOS.map((h) => (
                    <SelectItem key={h} value={h}>
                      {horarioLabel(lang, h)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
          {cargo && (
            <label className="flex cursor-pointer items-start gap-2 text-sm text-foreground">
              <input type="checkbox" className="mt-0.5 size-4 accent-primary" checked={form.activo} onChange={(ev) => setForm((f) => ({ ...f, activo: ev.target.checked }))} />
              <span>
                {tc("f_activo")}
                <span className="block text-xs text-muted-foreground">{tc("f_activo_hint")}</span>
              </span>
            </label>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => void requestClose()} disabled={submitting}>
              {tp("cancel")}
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? tp("saving") : tp("save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
      {discardDialog}
    </Dialog>
  );
}
