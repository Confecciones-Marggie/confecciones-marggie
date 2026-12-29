-- Lo que no alcanzó a descontarse pasa al siguiente pago (regla 43).
-- Interno y Claudin no lo necesitan: su saldo no baja y siguen descontándose.

alter table public.descuentos
  add column pendiente_cents integer not null default 0 check (pendiente_cents >= 0 and pendiente_cents < 100000000),
  add constraint descuentos_pendiente_sin_saldo check (pendiente_cents = 0 or saldo_cents is null);

comment on column public.descuentos.pendiente_cents is
  'Cuotas que no alcanzaron en pagos cerrados: se suman al siguiente pago. Lo mueve cerrar_planilla(); Lil puede corregirlo.';

create or replace function public.cerrar_planilla(p_id uuid) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if not private.has_module('planilla') then
    raise exception 'Sin permiso de Planilla';
  end if;
  perform 1 from public.planillas where id = p_id and estado = 'borrador' for update;
  if not found then
    raise exception 'Esta planilla no existe o ya está cerrada';
  end if;

  insert into public.descuento_pagos (descuento_id, planilla_id, monto_cents)
  select (d->>'id')::uuid, p_id, sum((d->>'montoCents')::int)
  from public.planilla_lineas l, jsonb_array_elements(l.descuentos) d
  where l.planilla_id = p_id and (d->>'montoCents')::int > 0
  group by 1;

  update public.descuentos x
  set saldo_cents = greatest(0, x.saldo_cents - p.monto_cents),
      terminado_el = case when x.saldo_cents - p.monto_cents <= 0 then pl.fecha_pago else x.terminado_el end
  from public.descuento_pagos p, public.planillas pl
  where p.planilla_id = p_id and pl.id = p_id and x.id = p.descuento_id and x.saldo_cents is not null;

  -- debidoCents ya trae lo atrasado; en la quinta semana no toca, y lo atrasado queda igual.
  update public.descuentos x
  set pendiente_cents = d.falta
  from (
    select (j->>'id')::uuid as id, (j->>'debidoCents')::int - (j->>'montoCents')::int as falta
    from public.planilla_lineas l, jsonb_array_elements(l.descuentos) j
    where l.planilla_id = p_id and j->>'motivo' is distinct from 'quinta_semana'
  ) d
  where x.id = d.id and x.saldo_cents is null and x.pendiente_cents <> d.falta;

  update public.planillas set estado = 'cerrada', cerrada_at = now(), cerrada_por = auth.uid() where id = p_id;
end $$;
