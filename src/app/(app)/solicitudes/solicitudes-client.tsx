"use client";

import * as React from "react";
import Link from "next/link";
import { CircleAlert, Link2 } from "lucide-react";
import toast from "react-hot-toast";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useConfirm } from "@/components/shared/confirm-dialog";
import { FormSection } from "@/components/shared/form-section";
import { ADD_BUTTON_CLASS, AddLabel, EmptyState, PAGE_CLASS, PageHeader, ShowToggle } from "@/components/shared/page-header";
import { useLang } from "@/context/language-context";
import { formatDateCompact, formatDateTimeCompact } from "@/lib/format";
import { t, strings } from "@/lib/i18n";
import { buscarFicha } from "@/lib/ingreso";
import { ICON } from "@/lib/ui/concepts";
import type { Cargo, Empleado } from "@/types/personal";
import type { Solicitud } from "@/types/solicitudes";
import { EMPTY, EmpleadoFormDialog, type SolicitudEnRevision } from "../personal/empleado-form-dialog";
import { PAGO_VACIO } from "../personal/pago-fields";
import { aprobarSolicitudAction, getFotoCedulaAction, rechazarSolicitudAction } from "./actions";

type Ficha = Pick<Empleado, "id" | "cedula" | "activo" | "numero" | "fechaSalida">;

/**
 * La bandeja del personal nuevo: se abre una solicitud, se compara con la foto
 * de la cédula, se completa lo que la persona no sabe y se aprueba (nace su
 * ficha con su pago) o se rechaza.
 */
export function SolicitudesClient({ solicitudes, cargos, fichas, avisos }: { solicitudes: Solicitud[]; cargos: Cargo[]; fichas: Ficha[]; avisos: boolean }) {
  const { lang } = useLang();
  const tt = (k: keyof typeof strings.solicitudes) => t(lang, strings.solicitudes[k]);
  const [historial, setHistorial] = React.useState(false);
  // Aparte de `open`: al cerrar, el diálogo conserva a su persona mientras se desvanece.
  const [abierta, setAbierta] = React.useState<Solicitud | null>(null);
  const [open, setOpen] = React.useState(false);
  const { confirm, dialog } = useConfirm();

  const pendientes = solicitudes.filter((s) => s.estado === "pendiente");
  const rows = historial ? solicitudes : pendientes;
  const repetida = (s: Solicitud) => pendientes.some((x) => x.id !== s.id && x.cedula === s.cedula);

  async function copiar() {
    const url = `${window.location.origin}/ingreso`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success(tt("copied"));
    } catch {
      toast.error(`${tt("copy_failed")} ${url}`, { duration: 10_000 });
    }
  }

  const revision = React.useMemo<SolicitudEnRevision | undefined>(() => {
    if (!abierta) return undefined;
    const s = abierta;
    const { tipo, ficha } = buscarFicha(s.cedula, fichas);
    const { nombre, apellido, cedula, fechaNacimiento, sexo, telefono, correo, direccion, emergenciaNombre, emergenciaParentesco, emergenciaTelefono, jubilado } = s;
    return {
      inicial: {
        ...EMPTY,
        ...{ nombre, apellido, cedula, fechaNacimiento, sexo, telefono, correo, direccion, emergenciaNombre, emergenciaParentesco, emergenciaTelefono, jubilado },
        numero: ficha?.numero?.toString() ?? "",
      },
      pago: { ...PAGO_VACIO, banco: s.banco, tipoCuenta: s.tipoCuenta, numeroCuenta: s.numeroCuenta },
      encabezado: (
        <>
          {tipo === "activa" && <Nota fuerte>{tt("activa_note")}</Nota>}
          {tipo === "reingreso" && <Nota>{`${tt("reingreso_note")} ${ficha?.fechaSalida ? formatDateCompact(lang, ficha.fechaSalida) : "—"}.`}</Nota>}
          {repetida(s) && <Nota>{tt("repetida_note")}</Nota>}
          <FotoCedula key={s.id} id={s.id} />
        </>
      ),
      onAprobar: async (form, pago) => {
        const res = await aprobarSolicitudAction(s.id, form, pago);
        if (!res.ok) {
          toast.error(res.error);
          return false;
        }
        if (res.avisado || !avisos) toast.success(tt("approved"));
        else toast(tt("approved_no_mail"), { duration: 8000 });
        return true;
      },
      onRechazar: async () => {
        if (!(await confirm({ title: tt("reject_title"), message: tt("reject_message"), confirmLabel: t(lang, strings.personal.reject), destructive: true }))) return;
        const res = await rechazarSolicitudAction(s.id);
        if (!res.ok) return void toast.error(res.error);
        toast.success(tt("rejected"));
        setOpen(false);
      },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo al abrir: si la lista se refresca, lo escrito no se pierde.
  }, [abierta, lang]);

  const fila = "flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-1.5 px-4 py-3 text-left";
  return (
    <div className={PAGE_CLASS}>
      <PageHeader
        title={tt("title")}
        subtitle={tt("subtitle")}
        action={
          <Button size="sm" className={ADD_BUTTON_CLASS} onClick={() => void copiar()} aria-label={tt("copy_link")}>
            <Link2 className="size-4" />
            <AddLabel>{tt("copy_link")}</AddLabel>
          </Button>
        }
      />

      {!avisos && <Nota>{tt("no_notice")}</Nota>}
      {solicitudes.length > pendientes.length && <ShowToggle checked={historial} onChange={setHistorial} label={tt("history")} className="px-1" />}

      {rows.length === 0 ? (
        <EmptyState size="page" icon={ICON.intake}>
          {tt("empty")}
        </EmptyState>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
          {rows.map((s) => {
            const pendiente = s.estado === "pendiente";
            const { tipo } = buscarFicha(s.cedula, fichas);
            const contenido = (
              <>
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-foreground">
                    {s.apellido}, {s.nombre}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {s.cedula} · {s.telefono}
                  </span>
                </span>
                <span className="flex flex-wrap items-center gap-2">
                  {pendiente && tipo !== "nueva" && <Badge variant="warning">{tt(tipo)}</Badge>}
                  {pendiente && repetida(s) && <Badge variant="warning">{tt("repetida")}</Badge>}
                  {!pendiente && <Badge variant={s.estado === "aprobada" ? "secondary" : "outline"}>{tt(s.estado)}</Badge>}
                  <span className="text-xs text-muted-foreground">
                    {pendiente ? `${tt("received")} ${formatDateTimeCompact(lang, s.creadaAt)}` : `${formatDateTimeCompact(lang, s.resueltaAt ?? s.creadaAt)}${s.resueltaPor ? ` ${tt("by")} ${s.resueltaPor}` : ""}`}
                  </span>
                </span>
              </>
            );
            return (
              <li key={s.id}>
                {pendiente ? (
                  <button type="button" className={`${fila} cursor-pointer transition-colors hover:bg-muted/40`} onClick={() => { setAbierta(s); setOpen(true); }}>
                    {contenido}
                  </button>
                ) : s.empleadoId ? (
                  <Link href={`/personal/${s.empleadoId}`} className={`${fila} transition-colors hover:bg-muted/40`}>
                    {contenido}
                  </Link>
                ) : (
                  <div className={fila}>{contenido}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <EmpleadoFormDialog cargos={cargos} solicitud={revision} open={open} onOpenChange={setOpen} />
      {dialog}
    </div>
  );
}

function Nota({ fuerte = false, children }: { fuerte?: boolean; children: React.ReactNode }) {
  return (
    <p className={`flex items-start gap-2 rounded-lg bg-muted/50 p-3 text-sm ${fuerte ? "text-destructive" : "text-foreground"}`}>
      <CircleAlert className="mt-0.5 size-4 shrink-0" />
      {children}
    </p>
  );
}

function FotoCedula({ id }: { id: string }) {
  const { lang } = useLang();
  const tt = (k: keyof typeof strings.solicitudes) => t(lang, strings.solicitudes[k]);
  const [foto, setFoto] = React.useState<string | null>();
  React.useEffect(() => {
    let vigente = true;
    getFotoCedulaAction(id)
      .catch(() => null)
      .then((x) => vigente && setFoto(x));
    return () => {
      vigente = false;
    };
  }, [id]);
  return (
    <FormSection icon={ICON.idDoc} title={tt("photo")}>
      {foto === undefined ? (
        <Skeleton className="h-56 w-full rounded-lg" />
      ) : foto ? (
        // eslint-disable-next-line @next/next/no-img-element -- viene de la base, no de un archivo.
        <img src={foto} alt={tt("photo")} className="max-h-96 w-full rounded-lg border border-border bg-muted object-contain" />
      ) : (
        <p className="text-sm text-destructive">{tt("photo_error")}</p>
      )}
    </FormSection>
  );
}
