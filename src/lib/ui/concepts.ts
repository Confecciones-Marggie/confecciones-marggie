import {
  BriefcaseBusiness,
  CalendarCheck,
  CalendarDays,
  CalendarHeart,
  CircleMinus,
  Clock,
  Contact,
  Hash,
  IdCard,
  Landmark,
  Banknote,
  LifeBuoy,
  List,
  Mail,
  MapPin,
  MessageSquare,
  Paperclip,
  Phone,
  ShieldCheck,
  StickyNote,
  Tag,
  User,
  UserPlus,
  Users,
  Wallet,
  Warehouse,
  type LucideIcon,
} from "lucide-react";

/**
 * Un concepto, un ícono (ver UI-RULES.md): el mismo en el menú, en los
 * campos, en los grupos y en las listas. Para un campo, `<Field icon={ICON.owner}>`.
 * Si un concepto no está acá, el campo no lleva ícono; si va a repetirse, se
 * agrega acá primero. Cada módulo suma los suyos (Personal, Asistencia,
 * Planilla, Almacén) cuando llega.
 */
export const ICON = {
  /** Persona que se encarga de algo (responsable, quien recibe…). */
  owner: User,
  people: Users,
  /** Personal (el módulo y la ficha de una persona). */
  staff: Contact,
  /** Solicitudes de ingreso (personal nuevo por aprobar). */
  intake: UserPlus,
  /** Cargo de una persona. */
  cargo: BriefcaseBusiness,
  /** Horario de trabajo. */
  schedule: Clock,
  /** Filtro «Todos». */
  all: List,
  /** Agrupar o clasificar por categoría. */
  category: Tag,
  /** Sueldo / dinero de la persona. */
  salary: Wallet,
  /** Banco / cuenta bancaria, documento de identidad y contacto de emergencia (fichas de personal). */
  bank: Landmark,
  idDoc: IdCard,
  emergency: LifeBuoy,
  phone: Phone,
  email: Mail,
  location: MapPin,
  unit: Hash,
  date: CalendarDays,
  notes: StickyNote,
  note: MessageSquare,
  files: Paperclip,
  /** Planilla (el módulo y cada pago). */
  payroll: Banknote,
  /** Lo que se descuenta por ley (Seguro Social, Seguro Educativo, renta) y los demás descuentos. */
  statutory: ShieldCheck,
  deduction: CircleMinus,
  holiday: CalendarHeart,
  /** Módulos que vienen. */
  attendance: CalendarCheck,
  warehouse: Warehouse,
} satisfies Record<string, LucideIcon>;
