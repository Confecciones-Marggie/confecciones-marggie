# PLAN.md — Fases

| # | Fase | Estado |
|---|---|---|
| 1 | **Fundación**: login con Google, usuarios y permisos, menú, tema, ES/EN | ✅ código listo · Supabase y Vercel conectados · login con Google, dominio e invitaciones funcionando |
| 2 | **Personal**: lista y ficha de empleados (con frecuencia de pago) | siguiente |
| 3 | **Asistencia**: subir el archivo del reloj ZKTeco; luego envío automático | después |
| 4 | **Planilla**: quincenal **y** semanal, leyes de Panamá | después |
| 5 | **Almacén**: telas, hilos, botones, cierres | más adelante |
| — | Costureras externas por lote | fuera de alcance por ahora |

## Fase 1 — Fundación (pendiente para cerrarla)

- [x] Proyecto de Supabase de Marggie (`gfbcoxxerscdmwpquzud`): aplicar
      `supabase/migrations/20261206120000_fundacion_auth_usuarios.sql`.
- [x] Agregar el primer admin a mano (`supabase/README.md`).
- [x] Regenerar `src/types/database.ts` y revisar los avisos de seguridad (sin avisos).
- [x] Google OAuth en Supabase (SETUP.md §2): login probado con el admin.
- [x] SMTP con `cmarggie.com` (Resend) y plantillas de correo (SETUP.md §3b).
- [x] DMARC: ya existía (`p=none`, reportes a Brevo); no se agrega otro.
- [x] Proyecto de Vercel propio (equipo «Confecciones Marggie») + variables.
- [x] Dominio `admin.cmarggie.com` en Vercel.
- [x] Registro CNAME `admin` en GoDaddy (SETUP.md §5).

## Fase 2 — Personal (en curso)

Hecho (migración `20261212120000_personal.sql`):
- `cargos` (lista editable en Settings → Cargos, con área y horario por
  defecto), `empleados` (datos personales, contacto, emergencia, número del
  reloj, cargo, horario, vínculo, frecuencia, jubilado, contrato, activo /
  salida) y `empleado_pago` (forma de pago, tarifa o sueldo en centavos,
  banco y cuenta del ACH; RLS solo `planilla`).
- Ficha con la forma de Ebony: tarjeta de la persona arriba (cargo, área y
  tarifa) y debajo Trabajo, Pago y Datos personales en columnas.
- Lista con búsqueda (nombre, cédula, número) y filtros (área, frecuencia,
  inactivos); ficha; alta y edición; diálogo de Pago para Planilla.

Falta:
- Importar la hoja que completa Yolanda (personal, cuentas y descuentos).
- Documentos de la persona.

### Quehacer: ingreso formal de personal (definido por Carlos, 29-Dic-26)

**Problema:** la jefa de taller pone a alguien a trabajar y avisa después.
También hay personas que vienen un día a la semana.

**Cómo será:** un solo formulario y una aprobación.
- [ ] **Formulario** público, el mismo enlace para todos, que se manda por
      WhatsApp. La persona llena todo lo suyo: datos personales, contacto,
      emergencia, cuenta de banco y foto de la cédula.
- [ ] **Bandeja de entrada** en Personal: Yolanda o Lil revisa, completa lo que
      la persona no sabe (cargo, vínculo, frecuencia, tarifa, fecha de ingreso,
      número del reloj) y **aprueba o rechaza**. Al aprobar se crea la ficha.
      Queda quién y cuándo. Avisa si la cédula ya existe (reingreso).

**Fuera de la app (lo ve Carlos):** Lil no agrega a nadie al reloj hasta que
esté aprobado. Quienes vienen por días pasan por el mismo formulario.

**Seguridad:** quien abre el enlace solo puede enviar, nunca leer; límite de
envíos; fotos en almacenamiento privado; la tarifa no sale en el formulario.

**Por decidir:** si aprueban las dos o solo una (hoy la tarifa y la cuenta
exigen el módulo Planilla); contrato y Seguro Social de quien viene por días
(confirmar con Raúl).

## Fase 3 — Asistencia

- Leer el archivo de ponchadas del ZKTeco (formato exacto por confirmar con un
  archivo real: `.dat` / `attlog` o exportación a Excel/CSV).
- Enlazar empleado ↔ número en el reloj; horario; tardanzas, ausencias, horas
  extra; ajustes del día con motivo.
- Después: ADMS (push del reloj a un endpoint de la app) o un programa en una
  PC de la oficina.

## Fase 4 — Planilla

- Mismas reglas que Ebony (CSS, seguro educativo, décimo, vacaciones, horas
  extra), con **períodos semanales además de quincenales**.
- Cada período se arma desde Asistencia, se revisa y se cierra.
- [x] Préstamos y descuentos: pantalla propia y bloque en la ficha (agregar,
  editar, terminar con el paz y salvo). Lo que no alcanza pasa
  al siguiente pago (regla 43).
- [x] Comprobantes de pago: por correo (Resend) o impresos, desde la planilla
  cerrada.

## Fase 5 — Almacén

- Insumos con unidad (metro, yarda, cono, unidad), existencias, salidas,
  compras. Partir del Almacén de Ebony, adaptado a confección.
