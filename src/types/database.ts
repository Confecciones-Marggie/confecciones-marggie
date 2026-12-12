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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
