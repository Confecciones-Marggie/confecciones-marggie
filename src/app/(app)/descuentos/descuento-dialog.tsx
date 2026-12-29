"use client";

import * as React from "react";
import { ChevronsUpDown, Trash2 } from "lucide-react";
import toast from "react-hot-toast";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useConfirm } from "@/components/shared/confirm-dialog";
import { useDiscardGuard } from "@/components/shared/discard-guard";
import { Field } from "@/components/shared/field";
import { FormSection } from "@/components/shared/form-section";
import { useLang } from "@/context/language-context";
import { desdeSugerido, llevaSaldo, type Descuento, type DescuentoInput } from "@/lib/descuentos";
import { formatDateCompact, hoyPanama } from "@/lib/format";
import { t, strings } from "@/lib/i18n";
import { centsToInput, formatMoney, parseMoneyToCents } from "@/lib/personal";
import { TIPOS_DESCUENTO, type TipoDescuento } from "@/lib/planilla";
import { matchesSearch } from "@/lib/search";
import { ICON } from "@/lib/ui/concepts";
import { useFormErrors } from "@/lib/ui/use-form-errors";
import { periodoLabel } from "../planilla/labels";
import { createDescuentoAction, deleteDescuentoAction, updateDescuentoAction } from "./actions";

export interface Persona {
  id: string;
  nombre: string;
}

/**
 * Agregar o editar un descuento. Se monta al abrir. Para uno nuevo llega
 * `persona` (desde su ficha) o `personas` (para escogerla).
 */
export function DescuentoDialog({ descuento, persona, personas, onClose }: { descuento?: Descuento; persona?: Persona; personas?: Persona[]; onClose: () => void }) {
  const { lang } = useLang();
  const tt = (k: keyof typeof strings.descuentos) => t(lang, strings.descuentos[k]);
  const [inicial] = React.useState<DescuentoInput>(() => ({
    tipo: descuento?.tipo ?? "interno",
    acreedor: descuento?.acreedor ?? "",
    monto: centsToInput(descuento?.montoCents),
    saldo: centsToInput(descuento?.saldoCents),
    desde: descuento ? (descuento.desde ?? "") : desdeSugerido("interno", hoyPanama()),
    terminadoEl: descuento?.terminadoEl ?? "",
    notas: descuento?.notas ?? "",
  }));
  const [form, setForm] = React.useState(inicial);
  const [quien, setQuien] = React.useState<Persona | null>(descuento ? { id: descuento.empleadoId, nombre: descuento.empleadoNombre } : (persona ?? null));
  const [submitting, setSubmitting] = React.useState(false);
  const { error, validate, clear } = useFormErrors<"quien" | "acreedor" | "monto" | "saldo">();
  const { requestClose, dialog: discardDialog } = useDiscardGuard(() => JSON.stringify(form) !== JSON.stringify(inicial), onClose);
  const { confirm, dialog: confirmDialog } = useConfirm();

  const set = <K extends keyof DescuentoInput>(key: K, value: DescuentoInput[K]) => setForm((f) => ({ ...f, [key]: value }));
  const conSaldo = llevaSaldo(form.tipo);
  // La fecha sugerida sigue al tipo mientras no la hayan cambiado.
  const cambiarTipo = (tipo: TipoDescuento) =>
    setForm((f) => ({ ...f, tipo, desde: !descuento && f.desde === desdeSugerido(f.tipo, hoyPanama()) ? desdeSugerido(tipo, hoyPanama()) : f.desde }));

  async function enviar(accion: () => Promise<{ ok: true } | { ok: false; error: string }>, listo: string) {
    setSubmitting(true);
    const res = await accion();
    setSubmitting(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(listo);
    onClose();
  }

  function onSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    if (
      !validate([
        ["quien", !quien, tt("v_quien")],
        ["acreedor", form.tipo !== "interno" && !form.acreedor.trim(), tt("v_acreedor")],
        ["monto", !parseMoneyToCents(form.monto), tt("v_monto")],
        ["saldo", conSaldo && !form.terminadoEl && !parseMoneyToCents(form.saldo), tt("v_saldo")],
      ]) ||
      !quien
    )
      return;
    void enviar(() => (descuento ? updateDescuentoAction(quien.id, descuento.id, descuento.updatedAt, form) : createDescuentoAction(quien.id, form)), tt("saved"));
  }

  async function borrar(d: Descuento) {
    if (!(await confirm({ title: tt("delete_title"), message: tt("delete_msg"), confirmLabel: tt("delete"), destructive: true }))) return;
    void enviar(() => deleteDescuentoAction(d.empleadoId, d.id), tt("deleted"));
  }

  return (
    <Dialog open onOpenChange={(o) => !o && void requestClose()}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto" onOpenAutoFocus={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>{descuento ? tt("edit") : tt("add")}</DialogTitle>
          <DialogDescription>
            {personas ? tt("dlg_desc") : quien?.nombre}
            {descuento && descuento.descontadoCents > 0 && ` · ${tt("descontado")} ${formatMoney(descuento.descontadoCents)}`}
          </DialogDescription>
        </DialogHeader>

        <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
          {personas && (
            <Field label={tt("f_quien")} required error={error("quien")}>
              <PersonaPicker personas={personas} value={quien} onChange={(p) => { setQuien(p); clear("quien"); }} />
            </Field>
          )}
          <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2">
            <Field label={tt("f_tipo")} required>
              <Select value={form.tipo} onValueChange={(v) => cambiarTipo(v as TipoDescuento)}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIPOS_DESCUENTO.map((x) => (
                    <SelectItem key={x} value={x}>
                      {t(lang, strings.planilla[`d_${x}`])}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label={form.tipo === "interno" ? tt("f_concepto") : tt("f_acreedor")} required={form.tipo !== "interno"} error={error("acreedor")}>
              <Input
                maxLength={80}
                value={form.acreedor}
                onChange={(ev) => { set("acreedor", ev.target.value); clear("acreedor"); }}
                placeholder={form.tipo === "interno" ? tt("ph_concepto") : undefined}
              />
            </Field>
            {conSaldo && (
              <Field label={tt("f_saldo")} required={!form.terminadoEl} error={error("saldo")} hint={tt("f_saldo_hint")}>
                <MoneyInput value={form.saldo} onValueChange={(v) => { set("saldo", v); clear("saldo"); }} />
              </Field>
            )}
            <Field label={tt("f_monto")} required error={error("monto")}>
              <MoneyInput value={form.monto} onValueChange={(v) => { set("monto", v); clear("monto"); }} />
            </Field>
            <Field label={tt("f_desde")} icon={ICON.date} hint={tt(form.tipo === "interno" ? "f_desde_hint_interno" : "f_desde_hint")}>
              <Input type="date" value={form.desde} onChange={(ev) => set("desde", ev.target.value)} />
            </Field>
            {descuento && (
              <Field label={conSaldo ? tt("f_terminado") : tt("f_paz")} icon={ICON.date} hint={tt("f_terminado_hint")}>
                <Input type="date" value={form.terminadoEl} onChange={(ev) => { set("terminadoEl", ev.target.value); clear("saldo"); }} />
              </Field>
            )}
          </div>
          <Field label={tt("f_notas")}>
            <Textarea rows={2} maxLength={500} value={form.notas} onChange={(ev) => set("notas", ev.target.value)} />
          </Field>
          {descuento && descuento.pagos.length + descuento.porVenir.length > 0 && <Cuotas descuento={descuento} />}
          {/* Uno que ya se descontó no se borra: se termina, para no perder lo pagado. */}
          {descuento && descuento.descontadoCents === 0 && (
            <Button type="button" variant="ghost" size="sm" className="self-start text-destructive" disabled={submitting} onClick={() => void borrar(descuento)}>
              <Trash2 className="size-3.5" />
              {tt("delete")}
            </Button>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => void requestClose()} disabled={submitting}>
              {t(lang, strings.planilla.cancel)}
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? t(lang, strings.personal.saving) : t(lang, strings.planilla.save)}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
      {discardDialog}
      {confirmDialog}
    </Dialog>
  );
}

/** En qué pago se descontó o se va a descontar, y cuánto. */
function Cuotas({ descuento: d }: { descuento: Descuento }) {
  const { lang } = useLang();
  const tt = (k: keyof typeof strings.descuentos) => t(lang, strings.descuentos[k]);
  const filas = [...d.pagos.map((c) => ({ ...c, pagada: true })), ...d.porVenir.map((c) => ({ ...c, pagada: false }))];
  return (
    <FormSection icon={ICON.schedule} title={tt("cuotas")} note={d.saldoCents == null ? tt("cuotas_sin_fin") : tt("cuotas_hint")}>
      <ul className="max-h-60 divide-y divide-border overflow-y-auto rounded-lg border border-border text-sm">
        {filas.map((c) => (
          <li key={c.desde} className="flex items-center justify-between gap-3 px-3 py-2">
            <span className="min-w-0">
              <span className="block">{periodoLabel(lang, c)}</span>
              <span className="block text-xs text-muted-foreground">
                {t(lang, strings.planilla.pago)} {formatDateCompact(lang, c.fechaPago)}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-2">
              {c.pagada && (
                <Badge variant="secondary" className="font-normal">
                  {tt("descontado")}
                </Badge>
              )}
              <span className="tabular-nums">{formatMoney(c.montoCents)}</span>
            </span>
          </li>
        ))}
      </ul>
    </FormSection>
  );
}

function PersonaPicker({ personas, value, onChange, ...props }: { personas: Persona[]; value: Persona | null; onChange: (p: Persona) => void } & Omit<React.ComponentProps<typeof Button>, "value" | "onChange">) {
  const { lang } = useLang();
  const [open, setOpen] = React.useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen} modal>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" role="combobox" aria-expanded={open} className="w-full justify-between font-normal" {...props}>
          <span className={value ? "truncate" : "text-muted-foreground"}>{value?.nombre ?? t(lang, strings.descuentos.choose)}</span>
          <ChevronsUpDown className="size-4 text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
        <Command filter={(nombre, q) => (q.split(/\s+/).every((w) => matchesSearch(nombre, w)) ? 1 : 0)}>
          <CommandInput placeholder={t(lang, strings.descuentos.search_person)} />
          <CommandList>
            <CommandEmpty>{t(lang, strings.descuentos.no_results)}</CommandEmpty>
            {personas.map((p) => (
              <CommandItem key={p.id} value={p.nombre} onSelect={() => { onChange(p); setOpen(false); }}>
                {p.nombre}
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
