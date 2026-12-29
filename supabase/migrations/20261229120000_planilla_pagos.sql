-- Planilla — cada pago (semana, quincena, mes u honorarios) y una línea por
-- persona. Reglas: docs/reglas-planilla.md (E–H y K).
--
-- Un pago se arma en borrador, se revisa y se cierra. Ya cerrado no se cambia:
-- un error se corrige en el siguiente con un ajuste (regla 29).
-- Todo es dinero: solo Planilla (private.has_module('planilla')).

create table public.planillas (
  id          uuid        primary key default gen_random_uuid(),
  tipo        text        not null check (tipo in ('semanal', 'quincenal', 'mensual', 'honorarios')),
  desde       date        not null,
  hasta       date        not null,
  fecha_pago  date        not null,
  estado      text        not null default 'borrador' check (estado in ('borrador', 'cerrada')),
  cerrada_at  timestamptz,
  cerrada_por uuid        references auth.users (id) on delete set null,
  notas       text        check (length(notas) <= 1000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (tipo, desde),
  check (hasta >= desde and fecha_pago >= desde),
  check ((estado = 'cerrada') = (cerrada_at is not null))
);

comment on table public.planillas is 'Un pago: semana (jueves-miércoles), quincena, mes u honorarios. Borrador → cerrada.';

create table public.planilla_lineas (
  id                    uuid          primary key default gen_random_uuid(),
  planilla_id           uuid          not null references public.planillas (id) on delete cascade,
  empleado_id           uuid          not null references public.empleados (id) on delete restrict,
  -- Copia de cómo se le pagaba al armar (la ficha puede cambiar después).
  vinculo               text          not null check (vinculo in ('planilla', 'honorarios')),
  forma_pago            text          not null check (forma_pago in ('hora', 'fijo')),
  tarifa_hora_cents     integer       check (tarifa_hora_cents >= 0),
  sueldo_mensual_cents  integer       check (sueldo_mensual_cents >= 0),
  banco                 text,
  tipo_cuenta           text,
  numero_cuenta         text,
  -- Lo que pone Lil.
  horas                 numeric(6,2)  not null default 0 check (horas between 0 and 200),
  dias_descontados      numeric(4,1)  not null default 0 check (dias_descontados between 0 and 31),
  ajuste_cents          integer       not null default 0 check (abs(ajuste_cents) < 10000000),
  ajuste_motivo         text          check (length(ajuste_motivo) <= 300),
  -- Lo que calcula la app.
  bruto_cents           integer       not null default 0,
  css_cents             integer       not null default 0,
  se_cents              integer       not null default 0,
  isr_cents             integer       not null default 0,
  descuentos_cents      integer       not null default 0,
  neto_cents            integer       not null default 0,
  descuentos            jsonb         not null default '[]'::jsonb,
  created_at            timestamptz   not null default now(),
  updated_at            timestamptz   not null default now(),
  unique (planilla_id, empleado_id),
  check (ajuste_cents = 0 or ajuste_motivo is not null)
);

create index planilla_lineas_empleado_idx on public.planilla_lineas (empleado_id);

comment on column public.planilla_lineas.descuentos is
  'Los descuentos de este pago: [{id, tipo, acreedor, debidoCents, montoCents, motivo?}]. motivo = no_alcanzo | quinta_semana.';

-- Lo descontado de cada descuento en cada pago cerrado: baja el saldo
-- (interno, Claudin) y suma el total para cuadrar con el acreedor (regla 40).
create table public.descuento_pagos (
  descuento_id  uuid        not null references public.descuentos (id) on delete cascade,
  planilla_id   uuid        not null references public.planillas (id) on delete restrict,
  monto_cents   integer     not null check (monto_cents > 0),
  created_at    timestamptz not null default now(),
  primary key (descuento_id, planilla_id)
);

create index descuento_pagos_planilla_idx on public.descuento_pagos (planilla_id);

-- ---------------------------------------------------------------- Candado

-- Una planilla cerrada no se toca: ni ella ni sus líneas.
create function private.planilla_abierta() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.estado = 'cerrada' then
    raise exception 'Esta planilla ya está cerrada: los cambios van en la siguiente, con un ajuste';
  end if;
  return coalesce(new, old);
end $$;

create function private.linea_abierta() returns trigger
language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from public.planillas
             where id in (old.planilla_id, new.planilla_id) and estado = 'cerrada') then
    raise exception 'Esta planilla ya está cerrada: los cambios van en la siguiente, con un ajuste';
  end if;
  return coalesce(new, old);
end $$;

create trigger planillas_candado before update or delete on public.planillas
  for each row execute function private.planilla_abierta();
create trigger planilla_lineas_candado before insert or update or delete on public.planilla_lineas
  for each row execute function private.linea_abierta();

create trigger planillas_touch before update on public.planillas
  for each row execute function private.touch_updated_at();
create trigger planilla_lineas_touch before update on public.planilla_lineas
  for each row execute function private.touch_updated_at();

-- ---------------------------------------------------------------- Cerrar

-- Cierra en un solo paso: guarda lo descontado y baja los saldos. Corre con
-- los permisos de quien llama (la RLS de Planilla decide).
create function public.cerrar_planilla(p_id uuid) returns void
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

revoke execute on function public.cerrar_planilla(uuid) from public, anon;
grant execute on function public.cerrar_planilla(uuid) to authenticated;

-- ---------------------------------------------------------------- RLS

alter table public.planillas enable row level security;
alter table public.planilla_lineas enable row level security;
alter table public.descuento_pagos enable row level security;

create policy planillas_all_planilla on public.planillas for all to authenticated
  using (private.has_module('planilla')) with check (private.has_module('planilla'));
create policy planilla_lineas_all_planilla on public.planilla_lineas for all to authenticated
  using (private.has_module('planilla')) with check (private.has_module('planilla'));
-- Lo descontado solo lo escribe cerrar_planilla; a mano solo se lee.
create policy descuento_pagos_select_planilla on public.descuento_pagos for select to authenticated
  using (private.has_module('planilla'));
create policy descuento_pagos_insert_planilla on public.descuento_pagos for insert to authenticated
  with check (private.has_module('planilla')
    and exists (select 1 from public.planillas where id = planilla_id and estado = 'borrador'));

revoke all on public.planillas, public.planilla_lineas, public.descuento_pagos from anon;
grant select, insert, update, delete on public.planillas, public.planilla_lineas to authenticated;
grant select, insert on public.descuento_pagos to authenticated;
