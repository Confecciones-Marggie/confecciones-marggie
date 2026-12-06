# SETUP.md — Configuración

Todo bajo las cuentas de Carlos, en proyectos **propios de Marggie** (nunca
los de Ebony).

## 1. Desarrollo local

```bash
npm install
cp .env.example .env.local   # y llenar las dos variables
npm run dev                  # http://localhost:4002
```

## 2. Login con Google

1. [Google Cloud Console](https://console.cloud.google.com/) → **APIs &
   Services → Credentials → Create OAuth client** (tipo *Web application*),
   en un proyecto de Google de Marggie.
   - **Authorized redirect URIs**: `https://<ref-de-marggie>.supabase.co/auth/v1/callback`.
   - Pantalla de consentimiento: nombre «Marggie», dominio `cmarggie.com`.
2. En Supabase → **Authentication → Sign In / Providers → Google**:
   habilitar y pegar Client ID + Client Secret (el secret vive en Supabase,
   no en el repo).
3. **Authentication → URL Configuration**:
   - Site URL: `https://admin.cmarggie.com`
   - Redirect URLs: `https://admin.cmarggie.com/**`,
     `https://<proyecto>.vercel.app/**`, `http://localhost:4002/**`

## 3. Supabase (base de datos)

1. Crear el proyecto **Confecciones Marggie** (región `us-east-1`, la más
   cercana a Panamá entre las disponibles).
2. **Project Settings → API**: la Project URL y la *anon / publishable key* van
   en las variables (§4). La `service_role` **no se usa**.
3. Aplicar `supabase/migrations/` en orden (MCP de Supabase o SQL editor).
4. Agregar el primer admin a mano: ver `supabase/README.md`.

### 3b. Correos de invitación

Las invitaciones salen de Supabase Auth. Sin SMTP propio, Supabase solo
entrega a miembros del equipo del proyecto y con un límite muy bajo.

1. **Resend** (recomendado): agregar el dominio `cmarggie.com` y poner sus
   registros DNS (DKIM en `resend._domainkey`, MX + SPF en `send`; no tocan
   el correo actual). Cuando quede *Verified*, crear una API key con permiso
   de envío.
2. Supabase → **Authentication → SMTP Settings**: Sender
   `no-reply@cmarggie.com`, nombre `Marggie`, host `smtp.resend.com`, puerto
   `465`, usuario `resend`, contraseña = la API key.
3. **Authentication → Rate Limits → Emails sent**: subirlo (ej. 30/hora).
4. **Authentication → Emails → Templates** (se pegan a mano):
   - *Confirm signup*: asunto «Te invitaron a Marggie», cuerpo
     `supabase/templates/invitacion.html`.
   - *Magic link*: asunto «Tu enlace para entrar a Marggie», cuerpo
     `supabase/templates/enlace-de-acceso.html`.

Si el correo falla, el usuario igual queda agregado: puede entrar con Google
o se le reenvía la invitación desde la lista.

## 4. Variables de entorno

Solo dos, las dos públicas (la anon key solo permite lo que deja la RLS):

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

En `.env.local` para desarrollo y en Vercel (Production, Preview y
Development).

## 5. Vercel

1. Proyecto nuevo **confecciones-marggie**, enlazado a este repositorio.
2. Framework: Next.js. El build lo fija `vercel.json`.
3. Variables del §4.
4. **Domains**: `admin.cmarggie.com` (por confirmar) → un registro `CNAME`
   `admin` → `cname.vercel-dns.com` en el DNS de `cmarggie.com`.
5. Agregar el dominio final en las Redirect URLs de Supabase (§2.3).
