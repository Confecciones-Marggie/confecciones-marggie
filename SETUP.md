# SETUP.md — Configuración

Todo bajo las cuentas de Carlos, en proyectos **propios de Marggie** (nunca
los de Ebony).

## 1. Desarrollo local

```bash
npm install
cp .env.example .env.local   # y llenar las dos variables
npm run dev                  # http://localhost:4002
```

## 2. Login con Google (paso a paso)

Se hace una vez. Lo secreto (Client Secret) se pega directo en Supabase: no
va al repositorio ni al chat.

**A. Google Cloud: proyecto y pantalla de consentimiento**

1. Entrar a <https://console.cloud.google.com/> con la cuenta de Google de
   Marggie.
2. Arriba, en el selector de proyecto → **New Project** → nombre
   `Confecciones Marggie` → **Create**. Dejarlo seleccionado.
3. Menú ☰ → **APIs & Services → OAuth consent screen** (en consolas nuevas:
   **Google Auth Platform → Branding**) → **Get started**:
   - App name: `Marggie` · User support email: tu correo.
   - Audience: **External**.
   - Contact information: tu correo → aceptar → **Create**.
4. En **Branding**, *Authorized domains*: agregar `cmarggie.com` y
   `gfbcoxxerscdmwpquzud.supabase.co` (Google no acepta `supabase.co` solo;
   si tampoco acepta el completo, se deja solo `cmarggie.com`). Guardar.
5. En **Audience**: tocar **Publish app** (pasa de *Testing* a *In
   production*). Sin esto, solo entran los correos que pongas como
   *test users*. Como la app solo pide nombre, correo y foto, Google no exige
   revisión.

**B. Google Cloud: el cliente OAuth**

6. **Clients** (o *APIs & Services → Credentials → Create credentials →
   OAuth client ID*):
   - Application type: **Web application** · Name: `Marggie web`.
   - **Authorized JavaScript origins**: `https://admin.cmarggie.com`
   - **Authorized redirect URIs**:
     `https://gfbcoxxerscdmwpquzud.supabase.co/auth/v1/callback`
   - **Create**.
7. Aparece el **Client ID** y el **Client Secret**: dejar esa ventana abierta
   (o descargar el JSON).

**C. Supabase**

8. <https://supabase.com/dashboard> → proyecto de Marggie →
   **Authentication → Sign In / Providers → Google** → activar **Enable
   Sign in with Google**, pegar Client ID y Client Secret → **Save**.
9. **Authentication → URL Configuration**:
   - **Site URL**: `https://admin.cmarggie.com`
   - **Redirect URLs** (Add URL, una por una):
     `https://admin.cmarggie.com/**`,
     `https://confecciones-marggie-*-confecciones-marggie.vercel.app/**`,
     `http://localhost:4002/**`
10. Probar: abrir `https://admin.cmarggie.com` (o la URL de Vercel mientras el
    dominio se activa) → **Iniciar sesión con Google** → con el correo admin.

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
   DMARC: `cmarggie.com` ya tiene uno (`_dmarc`, `p=none`, reportes a Brevo).
   No agregar otro: dos registros `_dmarc` invalidan los dos.
3. **Authentication → Rate Limits → Emails sent**: subirlo (ej. 30/hora).
4. **Authentication → Emails → Templates** (se pegan a mano):
   - *Confirm signup*: asunto «Te invitaron a Marggie», cuerpo
     `supabase/templates/invitacion.html`.
   - *Magic link*: asunto «Tu enlace para entrar a Marggie», cuerpo
     `supabase/templates/enlace-de-acceso.html`.

Si el correo falla, el usuario igual queda agregado: puede entrar con Google
o se le reenvía la invitación desde la lista.

## 4. Variables de entorno

Las dos de Supabase son públicas (la anon key solo permite lo que deja la
RLS). La de feriados.io es secreta: propia de Marggie, no la de Ebony.

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
FERIADOS_API_KEY=
RESEND_API_KEY=      # comprobantes de pago; la de Marggie, con permiso de envío
AVISOS_INGRESO=      # correos (separados por coma) que reciben los avisos de ingreso
```

En `.env.local` para desarrollo y en Vercel (Production, Preview y
Development).

## 5. Vercel

1. Proyecto nuevo **confecciones-marggie**, enlazado a este repositorio.
2. Framework: Next.js. El build lo fija `vercel.json`.
3. Variables del §4.
4. **Domains**: `admin.cmarggie.com` ya está agregado al proyecto. El DNS de
   `cmarggie.com` está en GoDaddy: **My Products → cmarggie.com → DNS → Add
   New Record** → Type `CNAME`, Name `admin`, Value
   `c60ae7e400607f5f.vercel-dns-017.com`, TTL 1 hora → Save. Vercel emite el
   certificado solo cuando el registro se propaga (minutos, a veces horas).
5. Agregar el dominio final en las Redirect URLs de Supabase (§2, paso 9).
