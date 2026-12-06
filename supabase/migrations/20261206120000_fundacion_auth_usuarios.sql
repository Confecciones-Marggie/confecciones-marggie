-- Fundación — Supabase Auth + usuarios + permisos por módulo + RLS.
--
-- Es el estado final del modelo de usuarios de Ebony Manager, en una sola
-- migración limpia para Confecciones Marggie (proyecto de Supabase propio:
-- los datos de las dos empresas nunca se mezclan).
--
-- Modelo
--   * public.allowed_emails es la lista de quién puede entrar y a qué:
--     `role` ('admin' = todo, 'usuario' = solo sus módulos) + `modules`.
--     Es lo que edita la pantalla Settings → Usuarios.
--   * public.profiles: una fila por persona con cuenta (id de auth.users),
--     con una copia de role + modules que es la que leen la RLS y el
--     servidor. Un trigger la mantiene igual a allowed_emails; al quitar un
--     correo se BORRA el perfil — sin perfil no se entra.
--   * Una cuenta de Google (o un enlace de correo) cuyo correo no está en la
--     lista se rechaza en el alta: el insert en auth.users se revierte.
--   * private.has_module(m): el admin pasa siempre; el resto, solo si tiene
--     `m`. Es lo que usan las policies de cada módulo.
--
-- Seguridad
--   * Las funciones auxiliares viven en el esquema `private` (no expuesto por
--     PostgREST). Las que leen profiles desde una policy son SECURITY
--     DEFINER a propósito (sin eso, la policy de profiles se llama a sí misma).
--   * anon no tiene acceso a nada. Nunca se usa la service_role desde la app.
--
-- El primer admin NO va en esta migración (no se versionan correos): se
-- agrega una vez, a mano, con el insert del final de supabase/README.md.

-- ============================================================================
-- 0. Esquema private
-- ============================================================================
create schema if not exists private;

revoke all on schema private from public;
grant usage on schema private to authenticated;
grant usage on schema private to supabase_auth_admin;

-- ============================================================================
-- 1. Tablas
-- ============================================================================
create table public.profiles (
  id              uuid        primary key references auth.users (id) on delete cascade,
  email           text        not null,
  full_name       text,
  avatar_url      text,
  role            text        not null default 'usuario' check (role in ('admin', 'usuario')),
  modules         text[]      not null default '{}',
  last_sign_in_at timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

comment on table public.profiles is
  'Perfil y permisos de cada usuario con cuenta. Lo crea private.handle_new_user() en el alta y lo mantiene private.sync_profile_from_allowed_email(); nunca el cliente.';
comment on column public.profiles.modules is
  'Copia de allowed_emails.modules (la mantiene un trigger). No se edita directo.';

alter table public.profiles enable row level security;

create table public.allowed_emails (
  email      text        primary key,
  first_name text,
  last_name  text,
  role       text        not null default 'usuario' check (role in ('admin', 'usuario')),
  modules    text[]      not null default '{}',
  note       text,
  invited_at timestamptz,
  invited_by uuid        references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint allowed_emails_modules_check
    check (modules <@ array['personal', 'asistencia', 'planilla', 'almacen']::text[])
);

comment on table public.allowed_emails is
  'Lista de usuarios: quién puede entrar (cualquier otro correo se rechaza en el alta) y a qué módulos. Solo admin.';
comment on column public.allowed_emails.modules is
  'Módulos de un usuario con role usuario. El admin entra a todo y esto se ignora.';
comment on column public.allowed_emails.first_name is 'Nombre, puesto por el admin. Si hay nombre o apellido, manda sobre el de Google.';
comment on column public.allowed_emails.invited_at is 'Última vez que se le envió la invitación por correo.';

create unique index allowed_emails_email_lower_key on public.allowed_emails (lower(email));

alter table public.allowed_emails enable row level security;

-- ============================================================================
-- 2. Funciones de permisos (las llaman las policies)
-- ============================================================================
create or replace function private.current_app_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profiles where id = (select auth.uid());
$$;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(private.current_app_role() = 'admin', false);
$$;

create or replace function private.has_module(p_module text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select p.role = 'admin' or p_module = any (p.modules)
       from public.profiles p
      where p.id = (select auth.uid())),
    false
  );
$$;

comment on function private.is_admin() is 'True si el usuario actual es admin.';
comment on function private.has_module(text) is
  'True si el usuario actual es admin o tiene el módulo asignado. Lo usan las policies de cada módulo.';

revoke all on function private.current_app_role() from public;
revoke all on function private.is_admin()          from public;
revoke all on function private.has_module(text)    from public;
grant execute on function private.current_app_role() to authenticated;
grant execute on function private.is_admin()          to authenticated;
grant execute on function private.has_module(text)    to authenticated;

-- "Nombre Apellido", o NULL si no hay ninguno de los dos.
create or replace function private.allowed_full_name(p_first text, p_last text)
returns text
language sql
immutable
set search_path = ''
as $$
  select nullif(concat_ws(' ', nullif(trim(p_first), ''), nullif(trim(p_last), '')), '');
$$;

revoke all on function private.allowed_full_name(text, text) from public;

-- ============================================================================
-- 3. Alta en Auth: solo correos de la lista; el perfil nace con sus permisos
-- ============================================================================
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role    text;
  v_modules text[];
  v_name    text;
begin
  select role, modules, private.allowed_full_name(first_name, last_name)
    into v_role, v_modules, v_name
  from public.allowed_emails
  where lower(email) = lower(new.email);

  if v_role is null then
    raise exception 'ACCESO_NO_AUTORIZADO: % no esta en la lista de correos autorizados', new.email
      using errcode = 'check_violation';
  end if;

  insert into public.profiles (id, email, full_name, avatar_url, role, modules, last_sign_in_at)
  values (
    new.id,
    new.email,
    coalesce(v_name, new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url',
    v_role,
    coalesce(v_modules, '{}'),
    new.last_sign_in_at
  )
  on conflict (id) do update
    set email      = excluded.email,
        full_name  = coalesce(excluded.full_name, public.profiles.full_name),
        avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url),
        updated_at = now();

  return new;
end;
$$;

revoke all on function private.handle_new_user() from public;
grant execute on function private.handle_new_user() to supabase_auth_admin;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- ============================================================================
-- 4. allowed_emails → profiles (rol, módulos y nombre; quitar = sin perfil)
-- ============================================================================
create or replace function private.sync_profile_from_allowed_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  if tg_op = 'DELETE' then
    delete from public.profiles where lower(email) = lower(old.email);
    return old;
  end if;

  if tg_op = 'UPDATE' and lower(new.email) is distinct from lower(old.email) then
    raise exception 'No se puede cambiar el correo de un usuario: quítalo e invítalo de nuevo';
  end if;

  v_name := private.allowed_full_name(new.first_name, new.last_name);

  update public.profiles
     set role = new.role,
         modules = new.modules,
         full_name = coalesce(v_name, full_name)
   where lower(email) = lower(new.email);

  -- Alguien que ya tenía cuenta (ej. lo quitaron y lo vuelven a agregar):
  -- su perfil se recrea desde auth.users.
  if not found then
    insert into public.profiles (id, email, full_name, avatar_url, role, modules, last_sign_in_at)
    select u.id,
           u.email,
           coalesce(v_name, u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name'),
           u.raw_user_meta_data ->> 'avatar_url',
           new.role,
           new.modules,
           u.last_sign_in_at
      from auth.users u
     where lower(u.email) = lower(new.email)
    on conflict (id) do update
      set role = excluded.role, modules = excluded.modules, full_name = excluded.full_name;
  end if;

  return new;
end;
$$;

revoke all on function private.sync_profile_from_allowed_email() from public;

create trigger allowed_emails_sync_profile
  after insert or update or delete on public.allowed_emails
  for each row execute function private.sync_profile_from_allowed_email();

-- ============================================================================
-- 5. auth.users.last_sign_in_at → profiles (quién ya aceptó la invitación)
-- ============================================================================
create or replace function private.sync_profile_last_sign_in()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set last_sign_in_at = new.last_sign_in_at where id = new.id;
  return new;
end;
$$;

revoke all on function private.sync_profile_last_sign_in() from public;
grant execute on function private.sync_profile_last_sign_in() to supabase_auth_admin;

create trigger on_auth_user_signed_in
  after update of last_sign_in_at on auth.users
  for each row
  when (new.last_sign_in_at is distinct from old.last_sign_in_at)
  execute function private.sync_profile_last_sign_in();

-- ============================================================================
-- 6. updated_at y columnas protegidas
-- ============================================================================
create or replace function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function private.touch_updated_at() from public;

create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function private.touch_updated_at();

create trigger allowed_emails_touch_updated_at
  before update on public.allowed_emails
  for each row execute function private.touch_updated_at();

-- Un no-admin puede editar su perfil, pero no darse rol ni módulos, ni
-- cambiar su id o su correo.
create or replace function private.protect_profile_privileged_columns()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    if new.role is distinct from old.role then
      raise exception 'No puedes cambiar tu propio rol';
    end if;
    if new.modules is distinct from old.modules then
      raise exception 'No puedes cambiar tus propios permisos';
    end if;
    if new.id is distinct from old.id
       or lower(new.email) is distinct from lower(old.email) then
      raise exception 'No puedes cambiar id o email del perfil';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function private.protect_profile_privileged_columns() from public;

create trigger profiles_protect_privileged_columns
  before update on public.profiles
  for each row execute function private.protect_profile_privileged_columns();

-- ============================================================================
-- 7. RLS
-- ============================================================================
-- profiles: cada quien su fila; el admin, todas. Sin INSERT/DELETE: los
-- perfiles nacen y mueren por triggers.
create policy "profiles_select_self_or_admin"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()) or private.is_admin());

create policy "profiles_update_self_or_admin"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()) or private.is_admin())
  with check (id = (select auth.uid()) or private.is_admin());

-- allowed_emails: solo admin; invisible para el resto.
create policy "allowed_emails_admin_all"
  on public.allowed_emails for all
  to authenticated
  using (private.is_admin())
  with check (private.is_admin());

-- ============================================================================
-- 8. Grants — anon nada; authenticated, filtrado por RLS
-- ============================================================================
revoke all on public.profiles       from anon;
revoke all on public.allowed_emails from anon;
grant select, update                 on public.profiles       to authenticated;
grant select, insert, update, delete on public.allowed_emails to authenticated;
