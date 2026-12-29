-- Solicitudes de ingreso: la persona nueva llena el formulario público
-- (/ingreso) y la oficina la aprueba o la rechaza. Al aprobar nace su ficha.
--
-- Quien abre el enlace solo puede ENVIAR: anon inserta sus datos y no lee nada
-- (sin grant de select, y el estado no se lo puede poner). La cuenta de banco
-- y la tarifa son dinero: la bandeja es de quien tiene Planilla.

create table public.solicitudes_ingreso (
  -- Lo pone el formulario: reintentar el mismo envío no lo repite.
  id                    uuid        primary key,
  nombre                text        not null check (length(trim(nombre)) between 1 and 80),
  apellido              text        not null check (length(trim(apellido)) between 1 and 80),
  cedula                text        not null check (cedula ~ '^[A-Z0-9]+(-[A-Z0-9]+)*$' and length(cedula) <= 20),
  fecha_nacimiento      date        not null,
  sexo                  text        check (sexo in ('F', 'M')),
  telefono              text        not null check (length(telefono) <= 40),
  correo                text        check (correo ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' and length(correo) <= 120),
  direccion             text        not null check (length(direccion) <= 200),
  emergencia_nombre     text        not null check (length(emergencia_nombre) <= 120),
  emergencia_parentesco text        check (length(emergencia_parentesco) <= 40),
  emergencia_telefono   text        not null check (length(emergencia_telefono) <= 40),
  jubilado              boolean     not null default false,
  banco                 text        check (length(banco) <= 60),
  tipo_cuenta           text        check (tipo_cuenta in ('ahorros', 'corriente')),
  numero_cuenta         text        check (numero_cuenta ~ '^[0-9]{4,20}$'),
  -- Foto de la cédula, ya reducida por el formulario. Va en la fila (y no en
  -- Storage) para que el límite de envíos también la cubra.
  foto_cedula           text        check (foto_cedula ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+=*$' and length(foto_cedula) <= 900000),
  estado                text        not null default 'pendiente' check (estado in ('pendiente', 'aprobada', 'rechazada')),
  empleado_id           uuid        references public.empleados (id) on delete set null,
  resuelta_at           timestamptz,
  resuelta_por          uuid        references auth.users (id) on delete set null,
  resuelta_por_nombre   text,
  created_at            timestamptz not null default now()
);

create index solicitudes_ingreso_estado_idx on public.solicitudes_ingreso (estado, created_at desc);
create index solicitudes_ingreso_created_idx on public.solicitudes_ingreso (created_at);
create index solicitudes_ingreso_empleado_idx on public.solicitudes_ingreso (empleado_id);
create index solicitudes_ingreso_resuelta_por_idx on public.solicitudes_ingreso (resuelta_por);

comment on table public.solicitudes_ingreso is 'Lo que llena una persona nueva en /ingreso, y si se aprobó o se rechazó.';

alter table public.solicitudes_ingreso enable row level security;

create policy solicitudes_ingreso_insert_publico on public.solicitudes_ingreso for insert to anon, authenticated
  with check (estado = 'pendiente' and foto_cedula is not null);
create policy solicitudes_ingreso_select_planilla on public.solicitudes_ingreso for select to authenticated
  using (private.has_module('planilla'));
create policy solicitudes_ingreso_update_planilla on public.solicitudes_ingreso for update to authenticated
  using (private.has_module('planilla')) with check (private.has_module('planilla'));

revoke all on public.solicitudes_ingreso from anon, authenticated;
grant insert (id, nombre, apellido, cedula, fecha_nacimiento, sexo, telefono, correo, direccion, emergencia_nombre,
  emergencia_parentesco, emergencia_telefono, jubilado, banco, tipo_cuenta, numero_cuenta, foto_cedula)
  on public.solicitudes_ingreso to anon, authenticated;
grant select on public.solicitudes_ingreso to authenticated;
grant update (estado, empleado_id) on public.solicitudes_ingreso to authenticated;

-- Tope de envíos: el formulario es público y cada envío manda un correo.
create or replace function private.solicitudes_ingreso_tope()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('solicitudes_ingreso'));
  if (select count(*) from public.solicitudes_ingreso where created_at > now() - interval '1 day') >= 30 then
    raise exception 'INGRESO_TOPE';
  end if;
  return new;
end;
$$;
revoke all on function private.solicitudes_ingreso_tope() from public;

create trigger solicitudes_ingreso_tope before insert on public.solicitudes_ingreso
  for each row execute function private.solicitudes_ingreso_tope();

-- Se resuelve una sola vez; queda quién y cuándo. De quien no entra no se guarda la foto.
create or replace function private.solicitudes_ingreso_resolver()
returns trigger language plpgsql set search_path = '' as $$
begin
  if old.estado <> 'pendiente' then raise exception 'INGRESO_RESUELTA'; end if;
  new.resuelta_at := now();
  new.resuelta_por := auth.uid();
  new.resuelta_por_nombre := (select coalesce(full_name, email) from public.profiles where id = auth.uid());
  if new.estado = 'rechazada' then new.foto_cedula := null; end if;
  return new;
end;
$$;
revoke all on function private.solicitudes_ingreso_resolver() from public;

create trigger solicitudes_ingreso_resolver before update on public.solicitudes_ingreso
  for each row when (old.estado is distinct from new.estado)
  execute function private.solicitudes_ingreso_resolver();

-- Aprobar: la ficha, su pago y la solicitud, todo o nada. Sin SECURITY DEFINER:
-- manda la RLS de cada tabla. Si la cédula es de alguien que ya salió, es un
-- reingreso: se usa la misma ficha y sus fechas anteriores quedan en Notas.
create or replace function public.aprobar_solicitud(p_id uuid, p_empleado jsonb, p_pago jsonb)
returns uuid language plpgsql set search_path = '' as $$
declare
  e       public.empleados     := jsonb_populate_record(null::public.empleados, p_empleado);
  p       public.empleado_pago := jsonb_populate_record(null::public.empleado_pago, p_pago);
  v_id    uuid;
begin
  perform 1 from public.solicitudes_ingreso where id = p_id and estado = 'pendiente' for update;
  if not found then raise exception 'INGRESO_RESUELTA'; end if;

  insert into public.empleados as x (numero, nombre, apellido, cedula, fecha_nacimiento, sexo, telefono, correo, direccion,
    emergencia_nombre, emergencia_parentesco, emergencia_telefono, fecha_ingreso, cargo_id, horario, vinculo, frecuencia,
    jubilado, tipo_contrato, notas)
  values (e.numero, e.nombre, e.apellido, e.cedula, e.fecha_nacimiento, e.sexo, e.telefono, e.correo, e.direccion,
    e.emergencia_nombre, e.emergencia_parentesco, e.emergencia_telefono, e.fecha_ingreso, e.cargo_id, e.horario, e.vinculo, e.frecuencia,
    e.jubilado, e.tipo_contrato, e.notas)
  on conflict (cedula) do update set
    numero = coalesce(excluded.numero, x.numero), nombre = excluded.nombre, apellido = excluded.apellido,
    fecha_nacimiento = excluded.fecha_nacimiento, sexo = excluded.sexo, telefono = excluded.telefono, correo = excluded.correo,
    direccion = excluded.direccion, emergencia_nombre = excluded.emergencia_nombre,
    emergencia_parentesco = excluded.emergencia_parentesco, emergencia_telefono = excluded.emergencia_telefono,
    fecha_ingreso = excluded.fecha_ingreso, cargo_id = excluded.cargo_id, horario = excluded.horario, vinculo = excluded.vinculo,
    frecuencia = excluded.frecuencia, jubilado = excluded.jubilado, tipo_contrato = excluded.tipo_contrato,
    activo = true, fecha_salida = null,
    notas = left(concat_ws(E'\n',
      'Reingreso: antes estuvo del ' || to_char(x.fecha_ingreso, 'DD/MM/YYYY') || ' al ' || coalesce(to_char(x.fecha_salida, 'DD/MM/YYYY'), '(sin fecha de salida)') || '.',
      x.notas, excluded.notas), 2000)
    where not x.activo
  returning x.id into v_id;
  if v_id is null then raise exception 'INGRESO_YA_ACTIVO'; end if;

  insert into public.empleado_pago (empleado_id, forma_pago, tarifa_hora_cents, sueldo_mensual_cents, banco, tipo_cuenta, numero_cuenta, id_beneficiario)
  values (v_id, p.forma_pago, p.tarifa_hora_cents, p.sueldo_mensual_cents, p.banco, p.tipo_cuenta, p.numero_cuenta, p.id_beneficiario)
  on conflict (empleado_id) do update set
    forma_pago = excluded.forma_pago, tarifa_hora_cents = excluded.tarifa_hora_cents, sueldo_mensual_cents = excluded.sueldo_mensual_cents,
    banco = excluded.banco, tipo_cuenta = excluded.tipo_cuenta, numero_cuenta = excluded.numero_cuenta, id_beneficiario = excluded.id_beneficiario;

  update public.solicitudes_ingreso set estado = 'aprobada', empleado_id = v_id where id = p_id;
  return v_id;
end;
$$;
revoke all on function public.aprobar_solicitud(uuid, jsonb, jsonb) from public, anon;
grant execute on function public.aprobar_solicitud(uuid, jsonb, jsonb) to authenticated;
