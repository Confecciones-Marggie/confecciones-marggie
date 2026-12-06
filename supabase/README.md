# Supabase — Confecciones Marggie

Proyecto propio de Marggie (nunca el de Ebony). Ref: `gfbcoxxerscdmwpquzud`. Migración de fundación aplicada el 6-Dic-26.

## migrations/

Los `.sql` son la fuente de verdad del esquema, en orden por nombre. No hay CLI
enlazada: se aplican con el MCP de Supabase (`apply_migration`) o pegándolos
en el SQL editor. Si se aplican por MCP, la versión remota en
`supabase_migrations.schema_migrations` no coincide con el nombre local; al
enlazar la CLI, conciliar una vez con `supabase migration repair`.

### 20261206120000_fundacion_auth_usuarios.sql

- `public.allowed_emails`: quién puede entrar y a qué (`role` `admin` |
  `usuario`, `modules`). La edita **Settings → Usuarios**.
- `public.profiles`: una fila por cuenta; copia de rol y módulos mantenida por
  trigger. Quitar el correo de la lista borra el perfil.
- `private.*`: funciones de permisos (`is_admin`, `has_module`) y triggers. El
  esquema `private` no lo expone la API.
- RLS en todo; `anon` sin acceso.

## Primer admin (a mano, una sola vez)

No se versionan correos. Después de aplicar la migración, en el SQL editor
(como `postgres`), con el correo real del admin:

```sql
insert into public.allowed_emails (email, first_name, last_name, role)
values ('<correo-del-admin>', '<Nombre>', '<Apellido>', 'admin');
```

Esa persona entra con Google y, desde **Settings → Usuarios**, invita al resto.

## templates/

Correos de Auth con la marca de Marggie (`invitacion.html`,
`enlace-de-acceso.html`). Se pegan a mano en **Authentication → Emails →
Templates** (ver SETUP.md §3b).
