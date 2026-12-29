# UI-RULES.md — Reglas de interfaz de Marggie

> **Una sola forma de hacer cada cosa.** Si lo que necesitas ya tiene componente,
> se usa. Si no lo tiene y lo vas a repetir en dos lugares, primero se crea en
> `src/components/shared/` y después se usa. Nunca se copia el estilo a mano.
> Las reglas marcadas con 🛡️ las vigila `src/ui-consistency.test.ts`
> (`npx vitest run`): si se rompen, la prueba falla y dice la línea.
>
> Son las mismas reglas de Ebony Manager. Algunas piezas que nombra la guardia
> (`LoadingBlock`, `ConfirmButton`, `BoardColumn`) todavía no existen aquí: se
> traen de Ebony, adaptadas, el día que una pantalla las necesite.

## 1. Qué componente va para qué

| Necesito… | Uso | Dónde |
|---|---|---|
| "Todavía no hay nada" / "no hay resultados" / "no se pudo cargar" | `<EmptyState>` (`size="page"` si es toda la vista; `icon` para el vacío de una lista) 🛡️ | `shared/page-header` |
| "Cargando…" | barras grises con la forma del contenido (`Skeleton`; `LoadingBlock` cuando se traiga), nunca un texto suelto 🛡️ | `ui/skeleton` |
| Un campo con su título | `<Field label required? error? icon? hint?>`, el único 🛡️ | `shared/field` |
| Un grupo de campos o un bloque de una ficha | `<FormSection icon title note? action? quiet?>` 🛡️ | `shared/form-section` |
| Validar un formulario | `useFormErrors` + `<Field error>` 🛡️ | `lib/ui/use-form-errors` |
| Cerrar un diálogo con cosas escritas | `useDiscardGuard` (+ `useFormBaseline` si el formulario se llena al abrir) | `shared/discard-guard` |
| Confirmar algo destructivo | `useConfirm()`, nunca `window.confirm` 🛡️ | `shared/confirm-dialog` |
| El ícono en círculo al inicio de una fila | `<RowIcon icon tone>`, solo si dice algo distinto en cada fila (tipo o estado); nunca el mismo ícono repetido | `shared/row-icon` |
| El ícono de un concepto | `ICON.x` | `lib/ui/concepts` |
| Fecha u hora | `<Input type="date">`, nunca `<input>` crudo 🛡️ | `ui/input` |
| Mostrar una fecha | `formatDateCompact` → «6-Dic-26» (zona `America/Panama`) | `lib/format` |
| Dinero en un campo | `<MoneyInput>` | `ui/money-input` |
| Encabezado de página, «volver», pestañas, selector con flechas | `PageHeader`, `BackLink`/`BackArrow`, `SubTabs`, `Stepper` | `shared/page-header` |
| "Mostrar inactivos / historial" | `<ShowToggle>` | `shared/page-header` |
| Contador de pendientes en el menú | `<PendingBadge>` | `shared/pending-badge` |
| Botón de agregar del encabezado | `ADD_BUTTON_CLASS` + `<AddLabel>`: en el teléfono solo «+» redondo | `shared/page-header` |

## 2. Reglas de estilo

- **Colores del tema**, nunca literales: `bg-primary`, `text-muted-foreground`,
  `text-destructive`… 🛡️
- **Un concepto, un ícono**: el del menú. No se inventan variantes.
- **Todo campo lleva su título arriba** (`<Field>`). El placeholder es solo un
  ejemplo, nunca el título.
- **Obligatorio = asterisco rojo** (`required`). Lo opcional no se marca: no se
  escribe «opcional» en ninguna parte 🛡️.
- **El ícono va DENTRO del campo** (`icon={ICON.phone}`), tenue; solo si el
  concepto está en `lib/ui/concepts.ts`. Los campos de texto largo no llevan
  ícono.
- **Pie de un diálogo**: Cancelar a la izquierda, Guardar a la derecha, también
  en el teléfono (`DialogFooter`).
- **En el teléfono (< 480 px) los campos van uno por fila.**
- **Lo que se toca** se marca al pasar el mouse con `hover:bg-muted/40`, nunca
  con `hover:border-ring` 🛡️.
- **Encabezado con más de dos acciones**: a la vista van la principal y la del
  paso siguiente, con su ícono; las demás, en el menú «…», y lo destructivo de
  último y en rojo.
- **En el teléfono, el nombre de la persona va completo**: las etiquetas bajan a
  otra línea y una fecha nunca se parte.
- **Las acciones de un bloque van en su encabezado** (`action=` de
  `FormSection`).
- **Web y celular iguales**: se prueba en 390 px además de escritorio. Teléfono
  y tablet vertical (< 1024 px) usan la forma de app (barra abajo, «Más»);
  desde 1024 px, el menú de la izquierda. El cambio usa `lg:`.
- **Textos en `src/lib/i18n.ts`**, siempre ES y EN.

## 3. Validación de formularios

- Se valida al tocar Guardar y se muestran **todos** los errores a la vez; la
  pantalla baja al primero 🛡️.
- El botón Guardar no se desactiva por campos vacíos; solo mientras guarda.
- Lo que falla en el servidor va en un aviso (`toast.error`).
- El formulario valida lo mismo que exige la base: la persona nunca ve un
  mensaje técnico.
- Cambios sin guardar: al cerrar se pregunta «¿Descartar los cambios?»; si no
  se cambió nada, no pregunta.
- Si la acción del servidor ya hace `revalidatePath`, no llamar además
  `router.refresh()`.

## 4. Protocolo para toda pantalla nueva o cambiada

1. **Antes de escribir**: ¿hay componente en la tabla? Úsalo. ¿Hay una pantalla
   parecida (aquí o en Ebony)? Copia su forma.
2. **Mientras escribes**: nada de `border-dashed`, `function Field`,
   `<input type="date">`, «opcional», `setError(...)` ni colores literales.
3. **Antes de publicar**: `npx tsc --noEmit -p .` → `npx eslint src` →
   `npx vitest run` → `npm run build` → captura en escritorio y en 390 px.
4. **Cambiar el aspecto de algo** = cambiar el componente compartido, una vez.
5. **Caso legítimo que la guardia rechaza**: comentario `ui-allow: motivo` en
   esa línea. No se apaga la regla.
6. **Regla nueva**: se arregla en todas partes, se agrega aquí y a la guardia.
