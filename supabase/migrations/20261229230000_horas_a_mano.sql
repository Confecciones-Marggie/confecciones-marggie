-- Horas corregidas a mano: volver a cargar las ponchadas no las toca.
alter table public.planilla_lineas add column horas_a_mano boolean not null default false;

comment on column public.planilla_lineas.horas_a_mano is
  'Lil cambió las horas en la línea: cargar ponchadas las respeta hasta que escoja usar las del reloj.';
