"use client";

import * as React from "react";
import { Mail, Printer, ReceiptText } from "lucide-react";
import toast from "react-hot-toast";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FormSection } from "@/components/shared/form-section";
import { useConfirm } from "@/components/shared/confirm-dialog";
import { useLang } from "@/context/language-context";
import { llevaComprobante, porEnviar } from "@/lib/comprobante";
import { t, strings } from "@/lib/i18n";
import { ICON } from "@/lib/ui/concepts";
import type { Linea } from "@/services/planilla";
import { enviarComprobantesAction } from "../actions";

/** «Comprobantes» de una planilla cerrada: por correo a quien tiene, impresos para los demás. */
export function ComprobantesDialog({ planillaId, lineas, correoListo, onImprimir }: { planillaId: string; lineas: Linea[]; correoListo: boolean; onImprimir: (ls: Linea[]) => void }) {
  const { lang } = useLang();
  const tt = (k: keyof typeof strings.planilla) => t(lang, strings.planilla[k]);
  const { confirm, dialog: confirmDialog } = useConfirm();
  const [open, setOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const todos = lineas.filter(llevaComprobante);
  const sinCorreo = todos.filter((l) => !l.correo);
  const faltan = todos.filter(porEnviar).length;
  const enviados = todos.length - sinCorreo.length - faltan;

  async function enviar() {
    if (!(await confirm({ title: tt("c_send_title"), message: `${tt("c_send_msg")} ${faltan}.`, confirmLabel: tt("c_send") }))) return;
    setBusy(true);
    const res = await enviarComprobantesAction(planillaId);
    setBusy(false);
    if (res.ok) toast.success(`${tt("c_sent_ok")}: ${res.enviados}`);
    else toast.error(res.error);
  }

  const imprimir = (ls: Linea[]) => {
    setOpen(false);
    onImprimir(ls);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button size="sm" variant="outline">
            <ReceiptText className="size-3.5" />
            {tt("comprobantes")}
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{tt("comprobantes")}</DialogTitle>
            <DialogDescription>{tt("c_desc")}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-6 text-sm">
            <FormSection icon={ICON.email} title={tt("c_por_correo")} note={correoListo ? undefined : tt("c_sin_conectar")}>
              <p>
                {tt("c_por_enviar")}: <span className="font-medium tabular-nums">{faltan}</span> · {tt("c_enviados")}: <span className="font-medium tabular-nums">{enviados}</span>
              </p>
              <Button className="self-start" size="sm" disabled={busy || !correoListo || faltan === 0} onClick={() => void enviar()}>
                <Mail className="size-3.5" />
                {busy ? tt("c_sending") : `${tt("c_send")} (${faltan})`}
              </Button>
            </FormSection>
            <FormSection icon={ICON.files} title={tt("c_impresos")}>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" disabled={sinCorreo.length === 0} onClick={() => imprimir(sinCorreo)}>
                  <Printer className="size-3.5" />
                  {tt("c_print_sin")} ({sinCorreo.length})
                </Button>
                <Button size="sm" variant="outline" disabled={todos.length === 0} onClick={() => imprimir(todos)}>
                  <Printer className="size-3.5" />
                  {tt("c_print_todos")} ({todos.length})
                </Button>
              </div>
            </FormSection>
          </div>
        </DialogContent>
      </Dialog>
      {confirmDialog}
    </>
  );
}
