# FOUNDATION.md — Base técnica de Marggie

La base es la misma de Ebony Manager (copiada y limpiada), para que lo
aprendido allá sirva acá. Proyectos separados: ver la regla de separación en
[CLAUDE.md](./CLAUDE.md).

## 1. Stack

| Pieza | Qué |
|---|---|
| Framework | Next.js 16, App Router (`src/proxy.ts` reemplaza al middleware) |
| UI | React 19, TypeScript estricto |
| Estilos | Tailwind v4 (CSS-first: tokens en `src/app/globals.css`, `@theme inline`) |
| Componentes | shadcn/ui sobre Radix en `src/components/ui/` |
| Datos y login | Supabase (`@supabase/ssr`): Postgres + Auth con Google y enlace por correo |
| Pruebas | vitest (`npm test`) |
| Íconos / avisos | lucide-react, react-hot-toast |
| Hosting | Vercel |

`npm run dev` levanta la app en `http://localhost:4002` (Ebony usa 4001: se
pueden correr las dos a la vez).

## 2. Estructura

```
src/
  proxy.ts                 refresca la sesión y manda a /login a quien no entró
  app/
    layout.tsx             raíz: fuentes, tema, idioma, metadatos
    page.tsx               "/" → /inicio
    login/                 pantalla de entrada (Google)
    auth/                  callback de Google, confirmación del enlace, error
    (app)/                 todo lo protegido: layout con requireProfile() + AppShell
      inicio/              pantalla de entrada
      settings/usuarios/   usuarios y permisos (solo admin)
  components/
    ui/                    piezas shadcn (botón, diálogo, input…)
    shared/                piezas propias que usan todas las pantallas (ver UI-RULES.md)
    layout/                menú (rail + panel), barra del celular, menú de perfil
    brand/                 logo (logo.json) y sus componentes
  context/                 sesión, idioma, tema
  lib/
    auth/                  modules.ts (roles y módulos), dal.ts (requireX en el servidor)
    supabase/              clientes de navegador, servidor y proxy
    ui/concepts.ts         un concepto, un ícono
    i18n.ts                todos los textos ES/EN
    format.ts              fechas (America/Panama)
  services/                acceso a datos por módulo (hoy: app-users)
  types/                   database.ts (tipos de Supabase) y tipos de la app
supabase/
  migrations/              el esquema, en orden
  templates/               correos de invitación y de enlace (se pegan en Supabase)
scripts/generate-icons.mjs íconos de la app y logo de correos, desde logo.json
```

## 3. Tema

Tema de tweakcn (oklch) con modo claro y oscuro en `globals.css`, en grises
neutros: `--primary` es negro (blanco en oscuro). El rojo del logo es
`--brand` (`bg-brand`, `fill-brand`) y se usa solo para la marca y acentos
chicos, para no confundirse con lo destructivo. El logo está en
`src/components/brand/logo.json` (trazos del vectorizado); de ahí salen
`BrandMark`/`BrandWordmark` y, con `node scripts/generate-icons.mjs`, los
íconos y el logo de los correos. Las pantallas usan
solo colores del tema (`bg-primary`, `text-muted-foreground`…), nunca la paleta
de Tailwind: así un cambio de marca es un cambio de tokens.

## 4. Supabase

- Clientes: `src/lib/supabase/client.ts` (navegador), `server.ts` (servidor,
  cookies), `proxy.ts` (sesión en cada pedido).
- Solo `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`. La
  `service_role` no se usa.
- Esquema versionado en `supabase/migrations/`; tipos en
  `src/types/database.ts` (regenerar después de cada migración).

## 5. Login, usuarios y permisos

1. **Entrada**: Google (OAuth del lado del servidor) o enlace de invitación por
   correo (`signInWithOtp`, flujo implícito → `/auth/confirm`).
2. **Lista de acceso**: `public.allowed_emails`. Un trigger en `auth.users`
   rechaza el alta de cualquier correo que no esté (`ACCESO_NO_AUTORIZADO`) y
   crea el perfil con su rol y módulos.
3. **Perfil**: `public.profiles` guarda copia de rol y módulos (la mantiene un
   trigger). Quitar a alguien de la lista borra su perfil: sin perfil no entra.
4. **Servidor**: `getClaims()` verifica la sesión; `requireProfile()`,
   `requireAdmin()`, `requireModule(m)` en `src/lib/auth/dal.ts`.
5. **Base**: RLS con `private.is_admin()` y `private.has_module(m)` (el admin
   pasa siempre). `anon` no tiene acceso a nada.
6. **Módulos hijos**: `asistencia` y `planilla` cuelgan de `personal`
   (`MODULE_PARENT`): tener el hijo da acceso de lectura a lo que necesita del
   padre.

## 6. Menú

`src/components/layout/nav-items.ts`: `RAIL_ITEMS` (íconos de la izquierda),
`WORK_PANELS` (un panel por módulo, vacío por ahora) y `SETTINGS_PANEL`. Cada
módulo nuevo agrega su panel ahí; el menú, el celular, las migas y el título de
la pestaña lo toman solos.
