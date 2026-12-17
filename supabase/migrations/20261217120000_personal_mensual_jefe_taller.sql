-- Personal: frecuencia de pago «mensual» y cargo «Jefe de Taller».
--
-- Mensual: la gerencia (y el Sr. Henry) cobran una vez al mes; la planilla
-- tendrá que armar ese período aparte cuando se construya.
-- Jefe de Taller: Videlka (antes con cargo «Administración» en Taller).

alter table public.empleados drop constraint if exists empleados_frecuencia_check;
alter table public.empleados
  add constraint empleados_frecuencia_check check (frecuencia in ('semanal', 'quincenal', 'mensual'));

comment on column public.empleados.frecuencia is
  'semanal (jueves a miércoles, se paga el viernes), quincenal (15 y 30) o mensual (una vez al mes).';

insert into public.cargos (nombre, area, horario)
select 'Jefe de Taller', 'taller', 'taller_40'
where not exists (select 1 from public.cargos where lower(nombre) = 'jefe de taller');
