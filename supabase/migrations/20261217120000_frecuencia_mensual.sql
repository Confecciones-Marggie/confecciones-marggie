-- Frecuencia de pago mensual (unas pocas personas de administración cobran una
-- vez al mes). Se suma a semanal y quincenal.
alter table public.empleados drop constraint if exists empleados_frecuencia_check;
alter table public.empleados
  add constraint empleados_frecuencia_check check (frecuencia in ('semanal', 'quincenal', 'mensual'));
comment on column public.empleados.frecuencia is
  'semanal (jueves a miércoles, se paga el viernes), quincenal (15 y 30) o mensual.';
