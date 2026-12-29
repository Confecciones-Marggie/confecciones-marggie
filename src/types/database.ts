// Generado desde el proyecto de Supabase de Marggie (MCP `generate_typescript_types`).
// Regenerar después de cada migración; no editar a mano.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      allowed_emails: {
        Row: {
          created_at: string
          email: string
          first_name: string | null
          invited_at: string | null
          invited_by: string | null
          last_name: string | null
          modules: string[]
          note: string | null
          role: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          first_name?: string | null
          invited_at?: string | null
          invited_by?: string | null
          last_name?: string | null
          modules?: string[]
          note?: string | null
          role?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          first_name?: string | null
          invited_at?: string | null
          invited_by?: string | null
          last_name?: string | null
          modules?: string[]
          note?: string | null
          role?: string
          updated_at?: string
        }
        Relationships: []
      }
      cargos: {
        Row: {
          activo: boolean
          area: string
          created_at: string
          horario: string
          id: string
          nombre: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          area: string
          created_at?: string
          horario: string
          id?: string
          nombre: string
          updated_at?: string
        }
        Update: {
          activo?: boolean
          area?: string
          created_at?: string
          horario?: string
          id?: string
          nombre?: string
          updated_at?: string
        }
        Relationships: []
      }
      comprobante_envios: {
        Row: {
          correo: string
          enviado_at: string
          enviado_por: string | null
          linea_id: string
        }
        ComputedFields: never
        Insert: {
          correo: string
          enviado_at?: string
          enviado_por?: string | null
          linea_id: string
        }
        Update: {
          correo?: string
          enviado_at?: string
          enviado_por?: string | null
          linea_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comprobante_envios_linea_id_fkey"
            columns: ["linea_id"]
            isOneToOne: true
            referencedRelation: "planilla_lineas"
            referencedColumns: ["id"]
          },
        ]
      }
      descuento_pagos: {
        Row: {
          created_at: string
          descuento_id: string
          monto_cents: number
          planilla_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          descuento_id: string
          monto_cents: number
          planilla_id: string
        }
        Update: {
          created_at?: string
          descuento_id?: string
          monto_cents?: number
          planilla_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "descuento_pagos_descuento_id_fkey"
            columns: ["descuento_id"]
            isOneToOne: false
            referencedRelation: "descuentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "descuento_pagos_planilla_id_fkey"
            columns: ["planilla_id"]
            isOneToOne: false
            referencedRelation: "planillas"
            referencedColumns: ["id"]
          },
        ]
      }
      descuentos: {
        Row: {
          acreedor: string | null
          created_at: string
          desde: string | null
          empleado_id: string
          id: string
          monto_cents: number
          notas: string | null
          saldo_cents: number | null
          terminado_el: string | null
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          acreedor?: string | null
          created_at?: string
          desde?: string | null
          empleado_id: string
          id?: string
          monto_cents: number
          notas?: string | null
          saldo_cents?: number | null
          terminado_el?: string | null
          tipo: string
          updated_at?: string
        }
        Update: {
          acreedor?: string | null
          created_at?: string
          desde?: string | null
          empleado_id?: string
          id?: string
          monto_cents?: number
          notas?: string | null
          saldo_cents?: number | null
          terminado_el?: string | null
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "descuentos_empleado_id_fkey"
            columns: ["empleado_id"]
            isOneToOne: false
            referencedRelation: "empleados"
            referencedColumns: ["id"]
          },
        ]
      }
      empleado_pago: {
        Row: {
          banco: string | null
          created_at: string
          empleado_id: string
          forma_pago: string
          id_beneficiario: string | null
          numero_cuenta: string | null
          sueldo_mensual_cents: number | null
          tarifa_hora_cents: number | null
          tipo_cuenta: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          banco?: string | null
          created_at?: string
          empleado_id: string
          forma_pago: string
          id_beneficiario?: string | null
          numero_cuenta?: string | null
          sueldo_mensual_cents?: number | null
          tarifa_hora_cents?: number | null
          tipo_cuenta?: string | null
          updated_at?: string
        }
        Update: {
          banco?: string | null
          created_at?: string
          empleado_id?: string
          forma_pago?: string
          id_beneficiario?: string | null
          numero_cuenta?: string | null
          sueldo_mensual_cents?: number | null
          tarifa_hora_cents?: number | null
          tipo_cuenta?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "empleado_pago_empleado_id_fkey"
            columns: ["empleado_id"]
            isOneToOne: true
            referencedRelation: "empleados"
            referencedColumns: ["id"]
          },
        ]
      }
      empleados: {
        Row: {
          activo: boolean
          apellido: string
          cargo_id: string
          cedula: string
          correo: string | null
          created_at: string
          created_by: string | null
          direccion: string | null
          emergencia_nombre: string | null
          emergencia_parentesco: string | null
          emergencia_telefono: string | null
          fecha_ingreso: string
          fecha_nacimiento: string | null
          fecha_salida: string | null
          frecuencia: string
          horario: string
          id: string
          jubilado: boolean
          nombre: string
          notas: string | null
          numero: number | null
          sexo: string | null
          telefono: string | null
          tipo_contrato: string | null
          updated_at: string
          vinculo: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          apellido: string
          cargo_id: string
          cedula: string
          correo?: string | null
          created_at?: string
          created_by?: string | null
          direccion?: string | null
          emergencia_nombre?: string | null
          emergencia_parentesco?: string | null
          emergencia_telefono?: string | null
          fecha_ingreso: string
          fecha_nacimiento?: string | null
          fecha_salida?: string | null
          frecuencia: string
          horario: string
          id?: string
          jubilado?: boolean
          nombre: string
          notas?: string | null
          numero?: number | null
          sexo?: string | null
          telefono?: string | null
          tipo_contrato?: string | null
          updated_at?: string
          vinculo?: string
        }
        Update: {
          activo?: boolean
          apellido?: string
          cargo_id?: string
          cedula?: string
          correo?: string | null
          created_at?: string
          created_by?: string | null
          direccion?: string | null
          emergencia_nombre?: string | null
          emergencia_parentesco?: string | null
          emergencia_telefono?: string | null
          fecha_ingreso?: string
          fecha_nacimiento?: string | null
          fecha_salida?: string | null
          frecuencia?: string
          horario?: string
          id?: string
          jubilado?: boolean
          nombre?: string
          notas?: string | null
          numero?: number | null
          sexo?: string | null
          telefono?: string | null
          tipo_contrato?: string | null
          updated_at?: string
          vinculo?: string
        }
        Relationships: [
          {
            foreignKeyName: "empleados_cargo_id_fkey"
            columns: ["cargo_id"]
            isOneToOne: false
            referencedRelation: "cargos"
            referencedColumns: ["id"]
          },
        ]
      }
      feriados: {
        Row: {
          cambiaron: string[] | null
          created_at: string
          fecha: string
          id: string
          nombre: string
          se_descansa: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cambiaron?: string[] | null
          created_at?: string
          fecha: string
          id?: string
          nombre: string
          se_descansa: string
          updated_at?: string
        }
        Update: {
          cambiaron?: string[] | null
          created_at?: string
          fecha?: string
          id?: string
          nombre?: string
          se_descansa?: string
          updated_at?: string
        }
        Relationships: []
      }
      ganado_mensual: {
        Row: {
          created_at: string
          cuenta_prestaciones: boolean
          decimo_cents: number
          empleado_id: string
          ganado_cents: number
          mes: string
          notas: string | null
          updated_at: string
          vacaciones_cents: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          cuenta_prestaciones?: boolean
          decimo_cents?: number
          empleado_id: string
          ganado_cents?: number
          mes: string
          notas?: string | null
          updated_at?: string
          vacaciones_cents?: number
        }
        Update: {
          created_at?: string
          cuenta_prestaciones?: boolean
          decimo_cents?: number
          empleado_id?: string
          ganado_cents?: number
          mes?: string
          notas?: string | null
          updated_at?: string
          vacaciones_cents?: number
        }
        Relationships: [
          {
            foreignKeyName: "ganado_mensual_empleado_id_fkey"
            columns: ["empleado_id"]
            isOneToOne: false
            referencedRelation: "empleados"
            referencedColumns: ["id"]
          },
        ]
      }
      planilla_lineas: {
        Row: {
          ajuste_cents: number
          ajuste_motivo: string | null
          banco: string | null
          bruto_cents: number
          created_at: string
          css_cents: number
          descuentos: NonNullable<Json>
          descuentos_cents: number
          dias_descontados: number
          empleado_id: string
          forma_pago: string
          horas: number
          horas_a_mano: boolean
          id: string
          isr_cents: number
          neto_cents: number
          numero_cuenta: string | null
          planilla_id: string
          se_cents: number
          sueldo_mensual_cents: number | null
          tarifa_hora_cents: number | null
          tipo_cuenta: string | null
          updated_at: string
          vinculo: string
        }
        ComputedFields: never
        Insert: {
          ajuste_cents?: number
          ajuste_motivo?: string | null
          banco?: string | null
          bruto_cents?: number
          created_at?: string
          css_cents?: number
          descuentos?: NonNullable<Json>
          descuentos_cents?: number
          dias_descontados?: number
          empleado_id: string
          forma_pago: string
          horas?: number
          horas_a_mano?: boolean
          id?: string
          isr_cents?: number
          neto_cents?: number
          numero_cuenta?: string | null
          planilla_id: string
          se_cents?: number
          sueldo_mensual_cents?: number | null
          tarifa_hora_cents?: number | null
          tipo_cuenta?: string | null
          updated_at?: string
          vinculo: string
        }
        Update: {
          ajuste_cents?: number
          ajuste_motivo?: string | null
          banco?: string | null
          bruto_cents?: number
          created_at?: string
          css_cents?: number
          descuentos?: NonNullable<Json>
          descuentos_cents?: number
          dias_descontados?: number
          empleado_id?: string
          forma_pago?: string
          horas?: number
          horas_a_mano?: boolean
          id?: string
          isr_cents?: number
          neto_cents?: number
          numero_cuenta?: string | null
          planilla_id?: string
          se_cents?: number
          sueldo_mensual_cents?: number | null
          tarifa_hora_cents?: number | null
          tipo_cuenta?: string | null
          updated_at?: string
          vinculo?: string
        }
        Relationships: [
          {
            foreignKeyName: "planilla_lineas_empleado_id_fkey"
            columns: ["empleado_id"]
            isOneToOne: false
            referencedRelation: "empleados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "planilla_lineas_planilla_id_fkey"
            columns: ["planilla_id"]
            isOneToOne: false
            referencedRelation: "planillas"
            referencedColumns: ["id"]
          },
        ]
      }
      planillas: {
        Row: {
          cerrada_at: string | null
          cerrada_por: string | null
          created_at: string
          desde: string
          estado: string
          fecha_pago: string
          hasta: string
          id: string
          notas: string | null
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cerrada_at?: string | null
          cerrada_por?: string | null
          created_at?: string
          desde: string
          estado?: string
          fecha_pago: string
          hasta: string
          id?: string
          notas?: string | null
          tipo: string
          updated_at?: string
        }
        Update: {
          cerrada_at?: string | null
          cerrada_por?: string | null
          created_at?: string
          desde?: string
          estado?: string
          fecha_pago?: string
          hasta?: string
          id?: string
          notas?: string | null
          tipo?: string
          updated_at?: string
        }
        Relationships: []
      }
      prestaciones_arranque: {
        Row: {
          created_at: string
          dias_vacaciones_pendientes: number
          empleado_id: string
          ganado_16_31_dic_cents: number
          notas: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dias_vacaciones_pendientes?: number
          empleado_id: string
          ganado_16_31_dic_cents?: number
          notas?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          dias_vacaciones_pendientes?: number
          empleado_id?: string
          ganado_16_31_dic_cents?: number
          notas?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "prestaciones_arranque_empleado_id_fkey"
            columns: ["empleado_id"]
            isOneToOne: true
            referencedRelation: "empleados"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string
          full_name: string | null
          id: string
          last_sign_in_at: string | null
          modules: string[]
          role: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email: string
          full_name?: string | null
          id: string
          last_sign_in_at?: string | null
          modules?: string[]
          role?: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          last_sign_in_at?: string | null
          modules?: string[]
          role?: string
          updated_at?: string
        }
        Relationships: []
      }
      solicitudes_ingreso: {
        Row: {
          apellido: string
          banco: string | null
          cedula: string
          correo: string | null
          created_at: string
          direccion: string
          emergencia_nombre: string
          emergencia_parentesco: string | null
          emergencia_telefono: string
          empleado_id: string | null
          estado: string
          fecha_nacimiento: string
          foto_cedula: string | null
          id: string
          jubilado: boolean
          nombre: string
          numero_cuenta: string | null
          resuelta_at: string | null
          resuelta_por: string | null
          resuelta_por_nombre: string | null
          sexo: string | null
          telefono: string
          tipo_cuenta: string | null
        }
        ComputedFields: never
        Insert: {
          apellido: string
          banco?: string | null
          cedula: string
          correo?: string | null
          created_at?: string
          direccion: string
          emergencia_nombre: string
          emergencia_parentesco?: string | null
          emergencia_telefono: string
          empleado_id?: string | null
          estado?: string
          fecha_nacimiento: string
          foto_cedula?: string | null
          id: string
          jubilado?: boolean
          nombre: string
          numero_cuenta?: string | null
          resuelta_at?: string | null
          resuelta_por?: string | null
          resuelta_por_nombre?: string | null
          sexo?: string | null
          telefono: string
          tipo_cuenta?: string | null
        }
        Update: {
          apellido?: string
          banco?: string | null
          cedula?: string
          correo?: string | null
          created_at?: string
          direccion?: string
          emergencia_nombre?: string
          emergencia_parentesco?: string | null
          emergencia_telefono?: string
          empleado_id?: string | null
          estado?: string
          fecha_nacimiento?: string
          foto_cedula?: string | null
          id?: string
          jubilado?: boolean
          nombre?: string
          numero_cuenta?: string | null
          resuelta_at?: string | null
          resuelta_por?: string | null
          resuelta_por_nombre?: string | null
          sexo?: string | null
          telefono?: string
          tipo_cuenta?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "solicitudes_ingreso_empleado_id_fkey"
            columns: ["empleado_id"]
            isOneToOne: false
            referencedRelation: "empleados"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      aprobar_solicitud: {
        Args: { p_empleado: Json; p_id: string; p_pago: Json }
        Returns: string
      }
      cerrar_planilla: { Args: { p_id: string }; Returns: undefined }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
