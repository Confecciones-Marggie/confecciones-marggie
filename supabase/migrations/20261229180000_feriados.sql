-- Calendario de feriados (docs/reglas-planilla.md, sección D). Quien cobra por
-- hora recibe las horas que le tocaban el día `se_descansa`: normalmente el
-- mismo feriado; otro día si se cambió, o el lunes si cayó domingo (art. 47).

create table public.feriados (
  id           uuid        primary key default gen_random_uuid(),
  fecha        date        not null unique,
  nombre       text        not null check (length(trim(nombre)) between 1 and 80),
  se_descansa  date        not null unique,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create trigger feriados_touch before update on public.feriados
  for each row execute function private.touch_updated_at();

alter table public.feriados enable row level security;
create policy feriados_all_planilla on public.feriados for all to authenticated
  using (private.has_module('planilla')) with check (private.has_module('planilla'));
revoke all on public.feriados from anon;
grant select, insert, update, delete on public.feriados to authenticated;

-- Los de ley (art. 46 del Código de Trabajo). Los de fin de 2026, para las
-- semanas que se comparan con la planilla anterior.
insert into public.feriados (fecha, nombre, se_descansa) values
  ('2026-11-03', 'Separación de Colombia', '2026-11-03'),
  ('2026-11-05', 'Día de Colón', '2026-11-05'),
  ('2026-11-10', 'Grito de La Villa de Los Santos', '2026-11-10'),
  ('2026-11-28', 'Independencia de España', '2026-11-28'),
  ('2026-12-08', 'Día de la Madre', '2026-12-08'),
  ('2026-12-20', 'Duelo Nacional', '2026-12-21'),
  ('2026-12-25', 'Navidad', '2026-12-25'),
  ('2027-01-01', 'Año Nuevo', '2027-01-01'),
  ('2027-01-09', 'Día de los Mártires', '2027-01-09'),
  ('2027-02-09', 'Martes de Carnaval', '2027-02-09'),
  ('2027-03-26', 'Viernes Santo', '2027-03-26'),
  ('2027-05-01', 'Día del Trabajo', '2027-05-01'),
  ('2027-11-03', 'Separación de Colombia', '2027-11-03'),
  ('2027-11-05', 'Día de Colón', '2027-11-05'),
  ('2027-11-10', 'Grito de La Villa de Los Santos', '2027-11-10'),
  ('2027-11-28', 'Independencia de España', '2027-11-29'),
  ('2027-12-08', 'Día de la Madre', '2027-12-08'),
  ('2027-12-20', 'Duelo Nacional', '2027-12-20'),
  ('2027-12-25', 'Navidad', '2027-12-25');
