-- Personal — la lista del personal, su ficha y la lista de cargos.
--
-- Modelo
--   * public.cargos: la lista de cargos (siempre se escoge de aquí, nunca texto
--     libre). Cada cargo es de un área (Administración, Taller o Tienda) y
--     trae el horario que les toca a sus personas por defecto.
--   * public.empleados: una fila por persona. Datos personales, contacto,
--     contacto de emergencia, número de empleado (= el del reloj ZKTeco),
--     cargo, horario (puede no ser el de su cargo: el mismo cargo tiene
--     gente de 40 h y de 48 h), vínculo (planilla u honorarios), frecuencia
--     de pago (semanal o quincenal), jubilado, contrato, activo / salida.
--     El área sale del cargo: no se guarda dos veces.
--   * public.empleado_pago: el DINERO de cada persona (forma de pago,
--     tarifa por hora o sueldo mensual en centavos, banco y cuenta para el
--     ACH). Vive aparte porque Personal es «sin dinero»: solo lo ve quien
--     tiene Planilla (private.has_module('planilla')).
--
-- Permisos (RLS)
--   * Personal (y sus hijos Asistencia y Planilla, que siempre traen
--     Personal) lee y edita empleados y cargos. Borrar un empleado es solo
--     del admin: lo normal es marcarlo inactivo con su fecha de salida.
--   * empleado_pago: solo Planilla.

-- ============================================================================
-- 1. Cargos
-- ============================================================================
create table public.cargos (
  id         uuid        primary key default gen_random_uuid(),
  nombre     text        not null check (length(trim(nombre)) between 1 and 60),
  area       text        not null check (area in ('administracion', 'taller', 'tienda')),
  horario    text        not null check (horario in ('taller_40', 'taller_48', 'tienda', 'administracion')),
  activo     boolean     not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index cargos_nombre_lower_key on public.cargos (lower(trim(nombre)));

comment on table public.cargos is 'Lista de cargos de Personal: área y horario por defecto. El cargo de una persona siempre sale de aquí.';
comment on column public.cargos.horario is
  'Horario por defecto: taller_40 (L-V), taller_48 (L-S), tienda, administracion. La persona puede tener otro.';
comment on column public.cargos.activo is 'Un cargo que ya no se usa se apaga (no se borra si alguien lo tiene).';

alter table public.cargos enable row level security;

create trigger cargos_touch_updated_at
  before update on public.cargos
  for each row execute function private.touch_updated_at();

insert into public.cargos (nombre, area, horario) values
  ('Operaria',          'taller',         'taller_40'),
  ('Manual',            'taller',         'taller_40'),
  ('Plancha',           'taller',         'taller_40'),
  ('Patinadora',        'taller',         'taller_40'),
  ('Etiqueta',          'taller',         'taller_40'),
  ('Abastos',           'taller',         'taller_40'),
  ('Telas',             'taller',         'taller_48'),
  ('Mesa de corte',     'taller',         'taller_48'),
  ('Ayudante de corte', 'taller',         'taller_48'),
  ('Cortador',          'taller',         'taller_48'),
  ('Trazo',             'taller',         'taller_48'),
  ('Diseño',            'taller',         'taller_48'),
  ('Despacho',          'taller',         'taller_48'),
  ('Mensajero',         'taller',         'taller_48'),
  ('Mecánico',          'taller',         'taller_48'),
  ('Vendedora',         'tienda',         'tienda'),
  ('Administración',    'administracion', 'administracion'),
  ('Contador',          'administracion', 'administracion'),
  ('Gerencia',          'administracion', 'administracion');

-- ============================================================================
-- 2. Empleados
-- ============================================================================
create table public.empleados (
  id                    uuid        primary key default gen_random_uuid(),
  numero                integer     check (numero between 1 and 999999),
  nombre                text        not null check (length(trim(nombre)) between 1 and 80),
  apellido              text        not null check (length(trim(apellido)) between 1 and 80),
  cedula                text        not null check (cedula ~ '^[A-Z0-9]+(-[A-Z0-9]+)*$' and length(cedula) <= 20),
  fecha_nacimiento      date,
  sexo                  text        check (sexo in ('F', 'M')),
  telefono              text        check (length(telefono) <= 40),
  correo                text        check (correo ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' and length(correo) <= 120),
  direccion             text        check (length(direccion) <= 200),
  emergencia_nombre     text        check (length(emergencia_nombre) <= 120),
  emergencia_parentesco text        check (length(emergencia_parentesco) <= 40),
  emergencia_telefono   text        check (length(emergencia_telefono) <= 40),
  fecha_ingreso         date        not null,
  cargo_id              uuid        not null references public.cargos (id) on delete restrict,
  horario               text        not null check (horario in ('taller_40', 'taller_48', 'tienda', 'administracion')),
  vinculo               text        not null default 'planilla' check (vinculo in ('planilla', 'honorarios')),
  frecuencia            text        not null check (frecuencia in ('semanal', 'quincenal')),
  jubilado              boolean     not null default false,
  tipo_contrato         text        check (tipo_contrato in ('indefinido', 'definido', 'por_obra')),
  activo                boolean     not null default true,
  fecha_salida          date,
  notas                 text        check (length(notas) <= 2000),
  created_by            uuid        default auth.uid() references auth.users (id) on delete set null,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  constraint empleados_salida_check check (fecha_salida is null or fecha_salida >= fecha_ingreso)
);

-- El número del reloj y la cédula no se repiten.
create unique index empleados_numero_key on public.empleados (numero) where numero is not null;
create unique index empleados_cedula_key on public.empleados (cedula);
create index empleados_cargo_idx on public.empleados (cargo_id);
create index empleados_apellido_idx on public.empleados (lower(apellido), lower(nombre));

comment on table public.empleados is 'El personal de Confecciones Marggie: datos de la persona, sin dinero (eso va en empleado_pago).';
comment on column public.empleados.numero is 'Número de empleado: el mismo con que poncha en el reloj ZKTeco (1001, 1002…).';
comment on column public.empleados.cedula is 'Cédula en mayúsculas y con guiones (8-123-4567, PE-12-345, E-8-12345).';
comment on column public.empleados.horario is 'Su horario: el de su cargo, salvo que tenga otro.';
comment on column public.empleados.vinculo is 'planilla (con prestaciones y descuentos de ley) u honorarios (cuadro aparte, sin CSS ni SE).';
comment on column public.empleados.frecuencia is 'semanal (jueves a miércoles, se paga el viernes) o quincenal (15 y 30).';

alter table public.empleados enable row level security;

create trigger empleados_touch_updated_at
  before update on public.empleados
  for each row execute function private.touch_updated_at();

-- ============================================================================
-- 3. Pago de cada empleado (solo Planilla)
-- ============================================================================
create table public.empleado_pago (
  empleado_id          uuid        primary key references public.empleados (id) on delete cascade,
  forma_pago           text        not null check (forma_pago in ('hora', 'fijo')),
  tarifa_hora_cents    integer     check (tarifa_hora_cents > 0 and tarifa_hora_cents < 100000),
  sueldo_mensual_cents integer     check (sueldo_mensual_cents > 0 and sueldo_mensual_cents < 10000000),
  banco                text        check (length(banco) <= 60),
  tipo_cuenta          text        check (tipo_cuenta in ('ahorros', 'corriente')),
  numero_cuenta        text        check (numero_cuenta ~ '^[0-9]{4,20}$'),
  id_beneficiario      text        check (length(id_beneficiario) <= 20),
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  constraint empleado_pago_monto_check check (
    (forma_pago = 'hora' and tarifa_hora_cents is not null)
    or (forma_pago = 'fijo' and sueldo_mensual_cents is not null)
  )
);

comment on table public.empleado_pago is 'Lo que se le paga a cada persona y a qué cuenta (ACH). Solo Planilla.';
comment on column public.empleado_pago.numero_cuenta is 'Número de cuenta, solo dígitos (se guarda como texto: no se pierden los ceros).';
comment on column public.empleado_pago.id_beneficiario is
  'ID del beneficiario en el archivo de Banco General si no es la cédula sin guiones. Vacío = la cédula.';

alter table public.empleado_pago enable row level security;

create trigger empleado_pago_touch_updated_at
  before update on public.empleado_pago
  for each row execute function private.touch_updated_at();

-- ============================================================================
-- 4. RLS
-- ============================================================================
create policy "cargos_select_personal"
  on public.cargos for select to authenticated
  using (private.has_module('personal'));

create policy "cargos_insert_personal"
  on public.cargos for insert to authenticated
  with check (private.has_module('personal'));

create policy "cargos_update_personal"
  on public.cargos for update to authenticated
  using (private.has_module('personal'))
  with check (private.has_module('personal'));

create policy "cargos_delete_admin"
  on public.cargos for delete to authenticated
  using (private.is_admin());

create policy "empleados_select_personal"
  on public.empleados for select to authenticated
  using (private.has_module('personal'));

create policy "empleados_insert_personal"
  on public.empleados for insert to authenticated
  with check (private.has_module('personal'));

create policy "empleados_update_personal"
  on public.empleados for update to authenticated
  using (private.has_module('personal'))
  with check (private.has_module('personal'));

create policy "empleados_delete_admin"
  on public.empleados for delete to authenticated
  using (private.is_admin());

create policy "empleado_pago_all_planilla"
  on public.empleado_pago for all to authenticated
  using (private.has_module('planilla'))
  with check (private.has_module('planilla'));

-- ============================================================================
-- 5. Grants — anon nada; authenticated, filtrado por RLS
-- ============================================================================
revoke all on public.cargos        from anon;
revoke all on public.empleados     from anon;
revoke all on public.empleado_pago from anon;
grant select, insert, update, delete on public.cargos        to authenticated;
grant select, insert, update, delete on public.empleados     to authenticated;
grant select, insert, update, delete on public.empleado_pago to authenticated;
