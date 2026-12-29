-- Un feriado trabajado puede dar más de un día libre: el 5 y el 10 de noviembre
-- valieron día y medio cada uno, tres días en total (regla 26). `se_descansa`
-- sigue siendo único: un mismo día nunca se paga dos veces.
alter table public.feriados drop constraint feriados_fecha_key;

-- Los de noviembre de 2026 se trabajaron y se descansan en 2027. El sábado de
-- carnaval solo suma a quien trabaja los sábados.
update public.feriados set se_descansa = '2027-01-04' where fecha = '2026-11-05';
update public.feriados set se_descansa = '2027-02-08' where fecha = '2026-11-10';
update public.feriados set se_descansa = '2027-02-06' where fecha = '2026-11-28';
insert into public.feriados (fecha, nombre, se_descansa) values
  ('2026-11-10', 'Días de Colón y de La Villa (medio día de cada uno)', '2027-02-10');
