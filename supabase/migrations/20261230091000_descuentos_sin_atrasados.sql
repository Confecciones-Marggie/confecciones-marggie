-- Lo que no alcanzó a descontarse no se cobra después: la persona lo resuelve
-- con el banco o la financiera (regla 43, Lil, 29 de diciembre de 2026).
-- Aplicar DESPUÉS de publicar la app que ya no usa la columna.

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

  update public.planillas set estado = 'cerrada', cerrada_at = now(), cerrada_por = auth.uid() where id = p_id;
end $$;

alter table public.descuentos drop column pendiente_cents;
