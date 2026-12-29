-- A quién ya se le mandó su comprobante de pago, y a qué correo: así no se
-- repite, y si se corrige un correo, el comprobante vuelve a quedar por enviar.
-- Va aparte porque las líneas de una planilla cerrada no se tocan.

create table public.comprobante_envios (
  linea_id    uuid        primary key references public.planilla_lineas (id) on delete cascade,
  correo      text        not null check (length(correo) <= 120),
  enviado_at  timestamptz not null default now(),
  enviado_por uuid        default auth.uid() references auth.users (id) on delete set null
);

create index comprobante_envios_enviado_por_idx on public.comprobante_envios (enviado_por);

comment on table public.comprobante_envios is 'Comprobantes de pago enviados por correo (el último envío de cada línea).';

alter table public.comprobante_envios enable row level security;

create policy comprobante_envios_all_planilla on public.comprobante_envios for all to authenticated
  using (private.has_module('planilla')) with check (private.has_module('planilla'));

revoke all on public.comprobante_envios from anon, authenticated;
grant select, insert, update on public.comprobante_envios to authenticated;
