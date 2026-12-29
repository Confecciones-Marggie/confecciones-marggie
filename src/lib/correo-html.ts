/** El diseño de los correos que manda la app (el mismo de `supabase/templates/`). */

export const esc = (x: string) => x.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** `cuerpo` ya es HTML: lo que venga de una persona se pasa antes por `esc`. */
export const marcoCorreo = (titulo: string, cuerpo: string, pie: string) => `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(titulo)}</title></head>
<body style="margin:0;padding:0;background:#f4f4f2;font-family:Inter,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0a0a0a;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f2;padding:32px 16px;"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:16px;overflow:hidden;">
<tr><td style="padding:36px 28px 8px 28px;"><img src="https://admin.cmarggie.com/email/marggie-logo.png" width="200" height="50" alt="Confecciones Marggie" style="display:block;border:0;"></td></tr>
<tr><td style="padding:24px 28px 8px 28px;">
${cuerpo}</td></tr>
<tr><td style="padding:24px 28px 32px 28px;"><p style="margin:0;font-size:12px;line-height:1.6;color:#6b6b6b;border-top:1px solid #ececea;padding-top:16px;">Confecciones Marggie · Panamá<br>${esc(pie)}</p></td></tr>
</table></td></tr></table></body></html>`;
