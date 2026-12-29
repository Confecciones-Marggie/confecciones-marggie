-- Cambiar un feriado por otro día no es obligatorio (regla 26): se guarda quién
-- lo cambió. Vacío (null) = todos los de planilla y nadie de honorarios.
alter table public.feriados add column cambiaron uuid[];

comment on column public.feriados.cambiaron is
  'Empleados que cambiaron este feriado por se_descansa. Null: todos los de planilla, nadie de honorarios.';
