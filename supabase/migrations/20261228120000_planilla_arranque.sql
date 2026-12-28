-- Planilla — lo que hace falta antes del arranque (1 de enero de 2027):
-- los descuentos de cada persona y lo que cada una ya traía para el décimo,
-- las vacaciones, la prima de antigüedad y la indemnización.
-- Reglas: docs/reglas-planilla.md (H, I, J y «Arranque»).
--
-- Todo es dinero: solo Planilla (private.has_module('planilla')).

-- El cargo «Jefe de Taller» ya existe en la base (se agregó a mano el 17/12);
-- aquí queda para que una base nueva salga igual.
insert into public.cargos (nombre, area, horario)
select 'Jefe de Taller', 'taller', 'taller_40'
where not exists (select 1 from public.cargos where lower(nombre) = 'jefe de taller');

-- ============================================================================
-- 1. Descuentos (regla 39-43)
-- ============================================================================
create table public.descuentos (
  id            uuid        primary key default gen_random_uuid(),
  empleado_id   uuid        not null references public.empleados (id) on delete cascade,
  tipo          text        not null check (tipo in
                  ('interno', 'claudin', 'hipotecario', 'personal', 'financiera', 'aseguradora', 'otro')),
  acreedor      text        check (length(trim(acreedor)) between 1 and 80),
  monto_cents   integer     not null check (monto_cents > 0 and monto_cents < 10000000),
  saldo_cents   integer     check (saldo_cents >= 0),
  desde         date,
  terminado_el  date,
  notas         text        check (length(notas) <= 500),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  -- Solo Interno y Claudin llevan saldo; los demás terminan con el paz y salvo.
  constraint descuentos_saldo_check check (saldo_cents is null or tipo in ('interno', 'claudin')),
  constraint descuentos_acreedor_requerido check (tipo = 'interno' or acreedor is not null)
);

create index descuentos_empleado_idx on public.descuentos (empleado_id);

comment on table public.descuentos is
  'Descuentos que no son de ley: tipo, a quién se le paga, monto por pago. Terminan con saldo 0 (interno, Claudin) o con el paz y salvo (terminado_el).';
comment on column public.descuentos.monto_cents is 'Lo que se descuenta en cada pago, en centavos.';
comment on column public.descuentos.saldo_cents is 'Solo interno y Claudin: lo que falta por pagar.';
comment on column public.descuentos.terminado_el is 'Fecha del paz y salvo (o del último descuento): desde ahí no se descuenta.';

-- ============================================================================
-- 2. Prestaciones al arranque (una fila por persona)
-- ============================================================================
create table public.prestaciones_arranque (
  empleado_id                 uuid         primary key references public.empleados (id) on delete cascade,
  ganado_16_31_dic_cents      integer      not null default 0 check (ganado_16_31_dic_cents >= 0),
  dias_vacaciones_pendientes  numeric(5,1) not null default 0 check (dias_vacaciones_pendientes between -60 and 365),
  notas                       text         check (length(notas) <= 500),
  created_at                  timestamptz  not null default now(),
  updated_at                  timestamptz  not null default now()
);

comment on table public.prestaciones_arranque is
  'Lo que cada persona traía al 31/12/2026: lo ganado del 16 al 31 de diciembre (décimo de abril) y los días de vacaciones pendientes.';
comment on column public.prestaciones_arranque.dias_vacaciones_pendientes is
  'Días que se le deben al 31/12/2026. Negativo si se le adelantaron.';

-- ============================================================================
-- 3. Lo ganado por mes (historia para prima de antigüedad, indemnización, vacaciones)
-- ============================================================================
create table public.ganado_mensual (
  empleado_id          uuid        not null references public.empleados (id) on delete cascade,
  mes                  date        not null check (extract(day from mes) = 1),
  ganado_cents         integer     not null default 0 check (ganado_cents >= 0),
  vacaciones_cents     integer     not null default 0 check (vacaciones_cents >= 0),
  decimo_cents         integer     not null default 0 check (decimo_cents >= 0),
  cuenta_prestaciones  boolean     not null default true,
  notas                text        check (length(notas) <= 300),
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  primary key (empleado_id, mes)
);

comment on table public.ganado_mensual is
  'Lo ganado por persona y mes (bruto, vacaciones y décimo pagados en el mes). Hasta dic 2026 sale de los Informes 03 de la DGI; desde 2027, de la planilla.';
comment on column public.ganado_mensual.mes is 'El primer día del mes.';
comment on column public.ganado_mensual.cuenta_prestaciones is
  'false = período anterior (renunció y volvió a entrar): no cuenta para prestaciones.';

-- ============================================================================
-- 4. updated_at, RLS y grants
-- ============================================================================
create trigger descuentos_touch_updated_at
  before update on public.descuentos
  for each row execute function private.touch_updated_at();
create trigger prestaciones_arranque_touch_updated_at
  before update on public.prestaciones_arranque
  for each row execute function private.touch_updated_at();
create trigger ganado_mensual_touch_updated_at
  before update on public.ganado_mensual
  for each row execute function private.touch_updated_at();

alter table public.descuentos            enable row level security;
alter table public.prestaciones_arranque enable row level security;
alter table public.ganado_mensual        enable row level security;

create policy "descuentos_all_planilla"
  on public.descuentos for all to authenticated
  using (private.has_module('planilla'))
  with check (private.has_module('planilla'));

create policy "prestaciones_arranque_all_planilla"
  on public.prestaciones_arranque for all to authenticated
  using (private.has_module('planilla'))
  with check (private.has_module('planilla'));

create policy "ganado_mensual_all_planilla"
  on public.ganado_mensual for all to authenticated
  using (private.has_module('planilla'))
  with check (private.has_module('planilla'));

revoke all on public.descuentos            from anon;
revoke all on public.prestaciones_arranque from anon;
revoke all on public.ganado_mensual        from anon;
grant select, insert, update, delete on public.descuentos            to authenticated;
grant select, insert, update, delete on public.prestaciones_arranque to authenticated;
grant select, insert, update, delete on public.ganado_mensual        to authenticated;
