import { formatDateCompact } from "@/lib/format";
import { strings } from "@/lib/i18n";
import { formatMoney } from "@/lib/personal";
import { sueldoDelPago, type TipoPlanilla } from "@/lib/planilla";
import type { Linea } from "@/services/planilla";

/**
 * El comprobante de pago de una persona. Impreso y por correo salen de las
 * mismas filas, y siempre en español: es para el empleado, no para quien usa
 * la app.
 */
export interface PagoComprobante {
  tipo: TipoPlanilla;
  desde: string;
  hasta: string;
  fechaPago: string;
}
export type FilaComprobante = [label: string, cents: number];

const s = strings.planilla;

/** Quien no cobró nada en este pago no lleva comprobante. */
export const llevaComprobante = (l: Pick<Linea, "brutoCents">) => l.brutoCents > 0;

/** Tiene correo y todavía no se le mandó (o su correo cambió después). */
export const porEnviar = (l: Pick<Linea, "brutoCents" | "correo" | "enviadoA">) => llevaComprobante(l) && !!l.correo && l.correo !== l.enviadoA;

export function filasComprobante(tipo: TipoPlanilla, l: Linea): { gana: FilaComprobante[]; descuenta: FilaComprobante[] } {
  const gana: FilaComprobante[] = [];
  if (l.formaPago === "hora") {
    const tarifa = l.tarifaHoraCents ?? 0;
    gana.push([`${l.horas} horas × ${formatMoney(tarifa)}`, Math.round(tarifa * l.horas)]);
  } else {
    const mensual = l.sueldoMensualCents ?? 0;
    gana.push([s.c_sueldo.es, sueldoDelPago(tipo, mensual)]);
    if (l.diasDescontados) gana.push([`${s.f_dias.es}: ${l.diasDescontados}`, -Math.round((mensual / 30) * l.diasDescontados)]);
  }
  if (l.ajusteCents) gana.push([`${s.p_ajuste.es}: ${l.ajusteMotivo}`, l.ajusteCents]);

  const descuenta: FilaComprobante[] = [];
  if (l.vinculo === "planilla") descuenta.push([s.css.es, l.cssCents], [s.se.es, l.seCents]);
  if (l.isrCents) descuenta.push([s.isr.es, l.isrCents]);
  for (const d of l.descuentos) {
    if (d.motivo === "quinta_semana") continue;
    const falta = d.debidoCents - d.montoCents;
    const nota = [d.atrasadoCents && d.montoCents > 0 && s.d_atrasado.es, falta > 0 && `${s.c_falta.es} ${formatMoney(falta)}`].filter(Boolean).join("; ");
    descuenta.push([`${d.acreedor ?? s[`d_${d.tipo}`].es}${nota ? ` (${nota})` : ""}`, d.montoCents]);
  }
  return { gana, descuenta };
}

export const periodoComprobante = (p: PagoComprobante) => `${formatDateCompact("es", p.desde)} al ${formatDateCompact("es", p.hasta)}`;

const esc = (x: string) => x.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** El correo, con el diseño de `supabase/templates/`. Sin cédula ni cuenta: un correo puede llegar a quien no es. */
export function correoComprobante(p: PagoComprobante, l: Linea): { subject: string; html: string; text: string } {
  const { gana, descuenta } = filasComprobante(p.tipo, l);
  const fila = ([label, cents]: FilaComprobante, fuerte = false) =>
    `<tr><td style="padding:5px 12px 5px 0;font-size:14px;line-height:1.4;color:${fuerte ? "#0a0a0a" : "#3f3f3f"};${fuerte ? "font-weight:600;" : ""}">${esc(label)}</td><td align="right" style="padding:5px 0;font-size:14px;white-space:nowrap;vertical-align:top;${fuerte ? "font-weight:600;" : ""}">${formatMoney(cents)}</td></tr>`;
  const linea = `<tr><td colspan="2" style="border-top:1px solid #ececea;font-size:0;line-height:0;padding:0;">&nbsp;</td></tr>`;
  const datos = `${s.f_periodo.es}: ${periodoComprobante(p)} · ${s.pago.es}: ${formatDateCompact("es", p.fechaPago)}`;
  const subject = `${s.c_title.es}: ${periodoComprobante(p)}`;
  const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${subject}</title></head>
<body style="margin:0;padding:0;background:#f4f4f2;font-family:Inter,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0a0a0a;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f2;padding:32px 16px;"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:16px;overflow:hidden;">
<tr><td style="padding:36px 28px 8px 28px;"><img src="https://admin.cmarggie.com/email/marggie-logo.png" width="200" height="50" alt="Confecciones Marggie" style="display:block;border:0;"></td></tr>
<tr><td style="padding:24px 28px 8px 28px;">
<p style="margin:0 0 4px 0;font-size:20px;font-weight:600;line-height:1.3;">${s.c_title.es}</p>
<p style="margin:0 0 2px 0;font-size:15px;line-height:1.5;">${esc(l.nombre)}</p>
<p style="margin:0 0 20px 0;font-size:13px;line-height:1.5;color:#6b6b6b;">${datos}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${gana.map((f) => fila(f)).join("\n")}
${fila([s.col_bruto.es, l.brutoCents], true)}
${linea}
${descuenta.map(([label, cents]) => fila([label, -cents])).join("\n")}
${linea}
<tr><td style="padding:12px 0 0 0;font-size:16px;font-weight:600;">${s.c_neto.es}</td><td align="right" style="padding:12px 0 0 0;font-size:20px;font-weight:700;white-space:nowrap;">${formatMoney(l.netoCents)}</td></tr>
</table></td></tr>
<tr><td style="padding:24px 28px 32px 28px;"><p style="margin:0;font-size:12px;line-height:1.6;color:#6b6b6b;border-top:1px solid #ececea;padding-top:16px;">Confecciones Marggie · Panamá<br>${s.c_pie.es}</p></td></tr>
</table></td></tr></table></body></html>`;
  const text = [
    subject,
    l.nombre,
    datos,
    "",
    ...gana.map(([a, b]) => `${a}: ${formatMoney(b)}`),
    `${s.col_bruto.es}: ${formatMoney(l.brutoCents)}`,
    ...descuenta.map(([a, b]) => `${a}: ${formatMoney(-b)}`),
    `${s.c_neto.es}: ${formatMoney(l.netoCents)}`,
    "",
    s.c_pie.es,
  ].join("\n");
  return { subject, html, text };
}
