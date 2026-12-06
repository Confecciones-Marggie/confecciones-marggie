// Textos de la app en dos idiomas — ES (principal) / EN.
//
// Un solo diccionario, por sección. Toda palabra que ve el usuario sale de
// aquí con `t(lang, strings.seccion.clave)`; nada de texto suelto en las
// pantallas. Cada módulo nuevo agrega su sección.

export type Lang = "es" | "en";

interface Entry {
  es: string;
  en: string;
}

export const strings = {
  nav: {
    confirm_back: { es: "No, volver", en: "No, go back" },
    discard_title: { es: "¿Descartar los cambios?", en: "Discard your changes?" },
    discard_message: { es: "Escribiste cosas que no se han guardado. Si cierras ahora, se pierden.", en: "You have unsaved changes. If you close now, they will be lost." },
    discard_confirm: { es: "Descartar", en: "Discard" },
    confirm_signout: { es: "¿Salir? Toca otra vez", en: "Sign out? Tap again" },
    // Rail: los módulos de trabajo (hoy solo Inicio; Personal y Almacén llegan con sus fases).
    inicio: { es: "Inicio", en: "Home" },
    // Engranaje al pie del rail: abre el panel "Settings" (hoy, Usuarios).
    settings: { es: "Settings", en: "Settings" },
    usuarios: { es: "Usuarios", en: "Users" },
    // Menú de perfil, abajo a la izquierda del rail (ver user-menu.tsx).
    profile: { es: "Mi perfil", en: "My profile" },
    language: { es: "Idioma", en: "Language" },
    theme: { es: "Tema", en: "Theme" },
    theme_light: { es: "Claro", en: "Light" },
    theme_dark: { es: "Oscuro", en: "Dark" },
    theme_system: { es: "Automático", en: "Automatic" },
    menu: { es: "Menú", en: "Menu" },
    // Última pestaña de la barra de abajo en el celular: abre el menú completo.
    more: { es: "Más", en: "More" },
    close_menu: { es: "Cerrar menú", en: "Close menu" },
    close: { es: "Cerrar", en: "Close" },
    loading: { es: "Cargando", en: "Loading" },
    // Franja para instalar la app en el celular (install-banner.tsx).
    install_title: { es: "Instala Marggie en tu teléfono", en: "Install Marggie on your phone" },
    install_body: { es: "Se abre como app, a pantalla completa y sin la barra del navegador.", en: "It opens like an app, full screen, without the browser bar." },
    install_ios_1: { es: "En Safari, toca «⋯» o", en: "In Safari, tap “⋯” or" },
    install_share: { es: "Compartir", en: "Share" },
    install_ios_2: { es: "y luego", en: "and then" },
    install_ios_3: { es: "Agregar a pantalla de inicio", en: "Add to Home Screen" },
    install_android: {
      es: "En Chrome, toca el menú ⋮ y luego «Instalar app» o «Agregar a pantalla de inicio».",
      en: "In Chrome, tap the ⋮ menu, then “Install app” or “Add to Home screen”.",
    },
    install_btn: { es: "Instalar", en: "Install" },
    install_later: { es: "Ahora no", en: "Not now" },
    pending: { es: "por revisar", en: "to review" },
  },

  usuarios: {
    title: { es: "Usuarios", en: "Users" },
    subtitle: {
      es: "Quién puede entrar a la app y a qué módulos. Cada usuario se agrega por correo y le llega una invitación.",
      en: "Who can sign in to the app and which modules they see. Each user is added by email and receives an invitation.",
    },
    invite: { es: "Invitar usuario", en: "Invite user" },
    col_user: { es: "Usuario", en: "User" },
    col_role: { es: "Rol", en: "Role" },
    col_modules: { es: "Módulos", en: "Modules" },
    col_status: { es: "Estado", en: "Status" },
    role_admin: { es: "Administrador", en: "Administrator" },
    role_user: { es: "Usuario", en: "User" },
    role_admin_hint: { es: "Entra a todo, incluida esta pantalla de Usuarios.", en: "Full access, including this Users screen." },
    role_user_hint: { es: "Entra solo a los módulos marcados.", en: "Only sees the modules checked below." },
    all_modules: { es: "Todos", en: "All" },
    no_modules: { es: "Ninguno", en: "None" },
    status_active: { es: "Activo", en: "Active" },
    status_pending: { es: "Invitación pendiente", en: "Invitation pending" },
    last_sign_in: { es: "Último acceso", en: "Last sign-in" },
    invited_on: { es: "Invitado", en: "Invited" },
    you: { es: "Tú", en: "You" },
    empty: { es: "Todavía no hay usuarios.", en: "No users yet." },
    edit: { es: "Editar usuario", en: "Edit user" },
    resend: { es: "Reenviar invitación", en: "Resend invitation" },
    remove: { es: "Quitar acceso", en: "Remove access" },
    more_actions: { es: "Más acciones", en: "More actions" },
    dlg_invite_title: { es: "Invitar usuario", en: "Invite user" },
    dlg_invite_desc: {
      es: "Le llega un correo con un enlace para entrar. También puede entrar con su cuenta de Google si el correo es de Google.",
      en: "They get an email with a sign-in link. They can also sign in with Google if the address is a Google account.",
    },
    dlg_edit_title: { es: "Editar a", en: "Edit" },
    field_email: { es: "Correo", en: "Email" },
    field_first_name: { es: "Nombre", en: "First name" },
    field_last_name: { es: "Apellido", en: "Last name" },
    field_role: { es: "Rol", en: "Role" },
    field_modules: { es: "Módulos", en: "Modules" },
    field_note: { es: "Nota", en: "Note" },
    first_name_required: { es: "Falta el nombre.", en: "First name is required." },
    last_name_required: { es: "Falta el apellido.", en: "Last name is required." },
    email_required: { es: "Falta el correo.", en: "Email is required." },
    email_invalid: { es: "El correo no es válido.", en: "That email isn't valid." },
    sec_person: { es: "Persona", en: "Person" },
    sec_access: { es: "Acceso", en: "Access" },
    note_placeholder: { es: "Ej. Jefa de producción", en: "e.g. Production lead" },
    sub_of: { es: "Requiere", en: "Requires" },
    cancel: { es: "Cancelar", en: "Cancel" },
    save: { es: "Guardar", en: "Save" },
    send_invite: { es: "Enviar invitación", en: "Send invitation" },
    saving: { es: "Guardando…", en: "Saving…" },
    sending: { es: "Enviando…", en: "Sending…" },
    saved: { es: "Permisos guardados", en: "Permissions saved" },
    invited: { es: "Invitación enviada", en: "Invitation sent" },
    invited_no_email: {
      es: "Usuario agregado, pero no se pudo enviar el correo",
      en: "User added, but the email could not be sent",
    },
    invited_no_email_hint: {
      es: "Puede entrar con Google, o reenvía la invitación más tarde desde el menú del usuario.",
      en: "They can sign in with Google, or resend the invitation later from the user menu.",
    },
    resent: { es: "Invitación reenviada", en: "Invitation resent" },
    removed: { es: "Acceso quitado", en: "Access removed" },
    del_title: { es: "Quitar acceso", en: "Remove access" },
    del_desc: {
      es: "Esta persona ya no podrá entrar a la app. No se borra nada de lo que registró. Se le puede volver a invitar después.",
      en: "This person will no longer be able to sign in to the app. Nothing they recorded is deleted. They can be invited again later.",
    },
    del_confirm: { es: "Quitar acceso", en: "Remove access" },
    mod_personal: { es: "Personal", en: "Staff" },
    mod_personal_hint: {
      es: "La lista del personal, su ficha, contacto y documentos. Sin dinero.",
      en: "The staff list, each person's profile, contact details and documents. No money.",
    },
    mod_asistencia: { es: "Asistencia", en: "Attendance" },
    mod_asistencia_hint: {
      es: "Ver las ponchadas del reloj y ajustar días (justificar o corregir horas). Sin Planilla no ve dinero.",
      en: "See time-clock punches and adjust days (excuse or fix times). Without Payroll sees no money.",
    },
    mod_planilla: { es: "Planilla", en: "Payroll" },
    mod_planilla_hint: {
      es: "El dinero del personal: sueldos, planilla quincenal y semanal, préstamos, prestaciones y cuentas de banco.",
      en: "Staff money: salaries, bi-weekly and weekly payroll, loans, benefits and bank accounts.",
    },
    mod_almacen: { es: "Almacén", en: "Warehouse" },
    mod_almacen_hint: {
      es: "Telas, hilos, botones, cierres: existencias, salidas y compras.",
      en: "Fabric, thread, buttons, zippers: stock, issues and purchasing.",
    },
    dashboard_note: {
      es: "Los módulos se van activando por fases: hoy se pueden asignar, y cada uno aparece en el menú cuando esté listo.",
      en: "Modules are switched on in phases: you can assign them now, and each one shows up in the menu when it's ready.",
    },
  },

  // Inicio: la pantalla de entrada (lo que cada quien puede abrir y lo que viene).
  inicio: {
    title: { es: "Inicio", en: "Home" },
    greeting: { es: "Hola", en: "Hi" },
    subtitle: { es: "Sistema de gestión de Confecciones Marggie.", en: "Confecciones Marggie management system." },
    roadmap_title: { es: "Lo que viene", en: "Coming next" },
    roadmap_hint: {
      es: "La app se construye por fases. Cada módulo aparece en el menú cuando está listo.",
      en: "The app is built in phases. Each module shows up in the menu when it's ready.",
    },
    phase_ready: { es: "Listo", en: "Ready" },
    phase_next: { es: "Siguiente", en: "Next" },
    phase_later: { es: "Más adelante", en: "Later" },
    phase_fundacion: { es: "Fundación: acceso con Google, usuarios y permisos", en: "Foundation: Google sign-in, users and permissions" },
    phase_personal: { es: "Personal: la lista del personal y su ficha", en: "Staff: the staff list and profiles" },
    phase_asistencia: { es: "Asistencia: ponchadas del reloj ZKTeco", en: "Attendance: ZKTeco time-clock punches" },
    phase_planilla: { es: "Planilla: quincenal y semanal, con las leyes de Panamá", en: "Payroll: bi-weekly and weekly, under Panama law" },
    phase_almacen: { es: "Almacén: telas, hilos, botones y cierres", en: "Warehouse: fabric, thread, buttons and zippers" },
    users_cta: { es: "Invitar usuarios", en: "Invite users" },
  },

  common: {
    loading: { es: "Cargando…", en: "Loading…" },
    back: { es: "Volver", en: "Back" },
  },

  auth: {
    confirming: { es: "Entrando…", en: "Signing you in…" },
    confirm_failed: {
      es: "El enlace no es válido o ya expiró. Pide que te reenvíen la invitación, o entra con Google.",
      en: "The link is invalid or has expired. Ask for the invitation to be resent, or sign in with Google.",
    },
    back_to_login: { es: "Ir a iniciar sesión", en: "Go to sign in" },
    access_note: {
      es: "Solo para el equipo de Confecciones Marggie. Si no tienes acceso, pide a un administrador que te invite.",
      en: "For the Confecciones Marggie team only. If you don't have access, ask an administrator to invite you.",
    },
    error_title: { es: "No se pudo iniciar sesión", en: "Couldn't sign you in" },
    error_body: {
      es: "Tu cuenta no está autorizada para entrar a la app, o el enlace de acceso expiró. Si crees que deberías tener acceso, pide a un administrador que te invite desde Settings → Usuarios.",
      en: "Your account isn't authorized to use the app, or the sign-in link expired. If you think you should have access, ask an administrator to invite you from Settings → Users.",
    },
    retry: { es: "Volver a intentar", en: "Try again" },
    signIn: { es: "Iniciar sesión con Google", en: "Sign in with Google" },
    signOut: { es: "Cerrar sesión", en: "Sign out" },
  },
} as const satisfies Record<string, Record<string, Entry>>;

/** Get a string in the current language. Usage: t(lang, strings.nav.inicio) */
export function t(lang: Lang, entry: Entry): string {
  if (!entry) return "";
  return entry[lang] ?? entry.es ?? "";
}
