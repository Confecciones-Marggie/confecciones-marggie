# CLAUDE.md — Confecciones Marggie

> **Antes de tocar cualquier pantalla, lee [UI-RULES.md](./UI-RULES.md):** qué
> componente va para qué y el protocolo de revisión. La prueba
> `src/ui-consistency.test.ts` vigila las reglas y corre con `npx vitest run`.
>
> **Stack y estructura:** [FOUNDATION.md](./FOUNDATION.md). **Fases:**
> [PLAN.md](./PLAN.md). **Configurar Supabase, Google y Vercel:** [SETUP.md](./SETUP.md).

## La empresa

**Confecciones Marggie**: fábrica de ropa y uniformes en Panamá. Empresa
familiar, hermana de Ebony Custom Woodwork. Unas **100 personas** en planilla.
Carlos administra la app.

**App:** «Marggie», el sistema interno de gestión. Español principal, inglés
secundario (todo texto en `src/lib/i18n.ts`, en los dos idiomas). Responsive:
igual de bien en computadora (oficina) y en el teléfono.

## Regla de separación (no negociable)

Marggie es un proyecto **aparte** de Ebony Manager: repositorio propio,
proyecto de Supabase propio y proyecto de Vercel propio, todos bajo las
cuentas de Carlos. **Los datos de las dos empresas nunca se mezclan.**

- Nunca usar el proyecto de Supabase de Ebony (ni ningún otro que no sea el
  de Marggie) desde este repositorio, ni para leer ni para escribir.
- Se copia de Ebony la **base y los módulos**, adaptados a Marggie, sin traer
  nada propio de Ebony: ni Jotform, ni Google Drive, ni cotizaciones,
  contratistas o taller, ni nombres, correos, logos o datos.
- La `service_role` de Supabase **nunca** se usa en la app. Lo privilegiado
  va por RLS + funciones `SECURITY DEFINER` en el esquema `private`.
- No se versionan correos ni credenciales: el primer admin se agrega a mano
  (ver `supabase/README.md`).

## Dominios

- `cmarggie.com`: correo (usuarios y avisos que manda la app).
- `confeccionesmarggie.com`: el sitio web público (no es esta app).
- `admin.cmarggie.com`: la app (dominio en Vercel; DNS en GoDaddy).

## Usuarios y permisos

Se agregan por correo desde **Settings → Usuarios** (solo admin) y les llega
una invitación; entran con Google o con el enlace del correo. Roles: `admin`
(todo) y `usuario` (solo los módulos marcados). Módulos
(`src/lib/auth/modules.ts`):

| Módulo | Qué abre | Depende de |
|---|---|---|
| `personal` | Lista del personal, ficha, contacto, documentos. Sin dinero. | — |
| `asistencia` | Ponchadas del reloj, ajustes de días. Sin dinero. | `personal` |
| `planilla` | Sueldos, planilla quincenal y semanal, préstamos, prestaciones, bancos. | `personal` |
| `almacen` | Telas, hilos, botones, cierres: existencias, salidas, compras. | — |

La lista vive en `public.allowed_emails` y se copia a `public.profiles`; se
exige con `requireModule()` en el servidor y `private.has_module()` en la RLS.
Un correo que no está en la lista no puede crear cuenta.

## Módulos (especificación de producto)

### 1. Fundación ✅
Login con Google, usuarios y permisos por módulo, menú lateral, tema claro y
oscuro, ES/EN, piezas de interfaz. Sin módulos de negocio.

### 2. Personal
La lista de empleados y su ficha: datos personales, cédula, contacto, contacto
de emergencia, puesto/área, fecha de ingreso, **frecuencia de pago (semanal,
quincenal o mensual)**, estado (activo/inactivo), documentos. Base: el módulo Personal de
Ebony, sin contratistas ni el registro por Jotform.

### 3. Asistencia
Reloj **ZKTeco** (con cara) en la red local de la fábrica. Solo poncha el
taller; administración no.

1. **Primero:** subir el archivo de ponchadas que se descarga del reloj
   (USB o software del reloj) y leerlo en la app. Cada empleado se enlaza con
   su número en el reloj.
2. **Después:** evaluar el envío automático del reloj (ADMS / «servidor en la
   nube» del ZKTeco hacia un endpoint de la app) o un programa pequeño en una
   PC de la oficina que lea el reloj y suba las ponchadas.

Horario, tardanzas, ausencias, horas extra; ajustes del día (justificar o
corregir) con su motivo.

### 4. Planilla
Las mismas leyes de Panamá que en Ebony: **CSS, seguro educativo, décimo
tercer mes, vacaciones, horas extra**. Diferencia clave: Ebony solo paga por
quincena; **Marggie paga quincenal y semanal**, según la frecuencia de cada
empleado. Cada período (quincena o semana) se arma, se revisa y se cierra por
separado. Préstamos y descuentos en cuotas por período.

- **Semanal (taller y diseño):** por **hora trabajada**, semana jueves–miércoles,
  se paga el viernes. **Quincenal (administración):** sueldo mensual, se paga
  el 15 y el 30. Todo por ACH.
- Ahorro navideño voluntario (se entrega la 1.ª semana de diciembre),
  financieras, préstamos internos semanales. Riesgos Profesionales 1.26 %.
  Vacaciones colectivas del taller (junio y diciembre).
- Lil arma la planilla; la aprueba el Sr. Henry en papel (no usa la app).
  Comprobante por correo. ISR solo a quien pase el mínimo (casi nadie).
- Personal: área (Administración/Taller/Tienda) + cargo de una lista; el
  horario va por cargo. «Tienda» es la tienda de venta (le dicen almacén).
- Por hora: 2 ponchadas/día; se resta el almuerzo del horario; se cuenta desde
  la hora de entrada (tardanza: cuarto de hora hacia arriba) y hasta la de
  salida (salida temprana: cuarto de hora hacia abajo). Salida ≥ 30 min tarde
  → día «por revisar». Horas extra a tarifa normal. Feriados pagados, con
  calendario anual (a veces se cambian por otro día).
- **Honorarios:** planilla aparte (semanal), sin CSS ni Seguro Educativo.
- Detalle en `docs/cuestionario-personal.md`.

### 5. Almacén (más adelante)
Telas, hilos, botones, cierres y demás insumos: existencias, unidades (metros,
yardas, conos, unidades), salidas y compras.

### Fuera de alcance por ahora
- **Costureras externas a domicilio pagadas por lote**: existen, pero **no se
  construyen todavía**.

## Cómo trabajar en este repo

- Rama de trabajo: la que indique la sesión; no se abren PR sin pedirlo.
- Antes de publicar: `npx tsc --noEmit -p .` → `npx eslint src` →
  `npx vitest run` → `npm run build`.
- Cada módulo nuevo: migración en `supabase/migrations/` (RLS con
  `private.has_module('<módulo>')`), su sección en `i18n.ts`, su panel en
  `src/components/layout/nav-items.ts` y sus íconos en `src/lib/ui/concepts.ts`.
- Dinero en centavos enteros; fechas de calendario como `date`; zona horaria
  `America/Panama`.
