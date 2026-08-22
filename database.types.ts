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
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      audit_logs: {
        Row: {
          action: string
          created_at: string | null
          details: Json | null
          entity_id: string
          entity_type: string
          id: string
          performed_by: string
        }
        Insert: {
          action: string
          created_at?: string | null
          details?: Json | null
          entity_id: string
          entity_type: string
          id?: string
          performed_by: string
        }
        Update: {
          action?: string
          created_at?: string | null
          details?: Json | null
          entity_id?: string
          entity_type?: string
          id?: string
          performed_by?: string
        }
        Relationships: []
      }
      bus_routes: {
        Row: {
          bus_number: string
          capacity: number
          created_at: string | null
          driver_name: string
          driver_phone: string
          id: string
          route_name: string
          stops: Json | null
        }
        Insert: {
          bus_number: string
          capacity: number
          created_at?: string | null
          driver_name: string
          driver_phone: string
          id?: string
          route_name: string
          stops?: Json | null
        }
        Update: {
          bus_number?: string
          capacity?: number
          created_at?: string | null
          driver_name?: string
          driver_phone?: string
          id?: string
          route_name?: string
          stops?: Json | null
        }
        Relationships: []
      }
      class_advisors: {
        Row: {
          created_at: string | null
          department_id: string | null
          faculty_id: string | null
          id: string
          section: string
          subject_id: string | null
          year: string
        }
        Insert: {
          created_at?: string | null
          department_id?: string | null
          faculty_id?: string | null
          id?: string
          section: string
          subject_id?: string | null
          year: string
        }
        Update: {
          created_at?: string | null
          department_id?: string | null
          faculty_id?: string | null
          id?: string
          section?: string
          subject_id?: string | null
          year?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_advisors_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "class_advisors_faculty_id_fkey"
            columns: ["faculty_id"]
            isOneToOne: false
            referencedRelation: "faculties"
            referencedColumns: ["faculty_id"]
          },
          {
            foreignKeyName: "class_advisors_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["subject_id"]
          },
        ]
      }

      departments: {
        Row: {
          created_at: string | null
          department_code: string
          department_name: string
          establishment_year: number | null
          hod_id: string | null
          id: string
          saturday_mapping: string | null
        }
        Insert: {
          created_at?: string | null
          department_code: string
          department_name: string
          establishment_year?: number | null
          hod_id?: string | null
          id?: string
          saturday_mapping?: string | null
        }
        Update: {
          created_at?: string | null
          department_code?: string
          department_name?: string
          establishment_year?: number | null
          hod_id?: string | null
          id?: string
          saturday_mapping?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "departments_hod_id_fkey"
            columns: ["hod_id"]
            isOneToOne: false
            referencedRelation: "faculties"
            referencedColumns: ["faculty_id"]
          },
        ]
      }
      faculties: {
        Row: {
          created_at: string | null
          department_id: string | null
          designation: string | null
          email: string
          experience_years: number | null
          faculty_id: string
          full_name: string
          joining_date: string
          must_change_password: boolean | null
          password_hash: string | null
          phone: string | null
          qualification: string | null
          role: string | null
          submission_history: Json | null
          timetable: Json | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          department_id?: string | null
          designation?: string | null
          email: string
          experience_years?: number | null
          faculty_id: string
          full_name: string
          joining_date: string
          must_change_password?: boolean | null
          password_hash?: string | null
          phone?: string | null
          qualification?: string | null
          role?: string | null
          submission_history?: Json | null
          timetable?: Json | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          department_id?: string | null
          designation?: string | null
          email?: string
          experience_years?: number | null
          faculty_id?: string
          full_name?: string
          joining_date?: string
          must_change_password?: boolean | null
          password_hash?: string | null
          phone?: string | null
          qualification?: string | null
          role?: string | null
          submission_history?: Json | null
          timetable?: Json | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "faculties_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      faculty_subject_mappings: {
        Row: {
          created_at: string | null
          department_id: string | null
          faculty_id: string | null
          id: string
          section: string
          subject_id: string | null
          year: string
        }
        Insert: {
          created_at?: string | null
          department_id?: string | null
          faculty_id?: string | null
          id?: string
          section: string
          subject_id?: string | null
          year: string
        }
        Update: {
          created_at?: string | null
          department_id?: string | null
          faculty_id?: string | null
          id?: string
          section?: string
          subject_id?: string | null
          year?: string
        }
        Relationships: [
          {
            foreignKeyName: "faculty_subject_mappings_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "faculty_subject_mappings_faculty_id_fkey"
            columns: ["faculty_id"]
            isOneToOne: false
            referencedRelation: "faculties"
            referencedColumns: ["faculty_id"]
          },
          {
            foreignKeyName: "faculty_subject_mappings_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["subject_id"]
          },
        ]
      }
      fee_details: {
        Row: {
          amount: number
          date: string | null
          description: string
          id: string
          status: string | null
          student_id: string | null
        }
        Insert: {
          amount: number
          date?: string | null
          description: string
          id?: string
          status?: string | null
          student_id?: string | null
        }
        Update: {
          amount?: number
          date?: string | null
          description?: string
          id?: string
          status?: string | null
          student_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fee_details_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["roll_number"]
          },
        ]
      }
      hall_ticket_requests: {
        Row: {
          college_class: string | null
          created_at: string | null
          department: string | null
          id: string
          section: string | null
          status: string | null
          student_id: string | null
          student_name: string | null
        }
        Insert: {
          college_class?: string | null
          created_at?: string | null
          department?: string | null
          id?: string
          section?: string | null
          status?: string | null
          student_id?: string | null
          student_name?: string | null
        }
        Update: {
          college_class?: string | null
          created_at?: string | null
          department?: string | null
          id?: string
          section?: string | null
          status?: string | null
          student_id?: string | null
          student_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hall_ticket_requests_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["roll_number"]
          },
        ]
      }
      hostel_rooms: {
        Row: {
          block_name: string
          capacity: number
          created_at: string | null
          current_occupancy: number | null
          id: string
          room_number: string
        }
        Insert: {
          block_name: string
          capacity: number
          created_at?: string | null
          current_occupancy?: number | null
          id?: string
          room_number: string
        }
        Update: {
          block_name?: string
          capacity?: number
          created_at?: string | null
          current_occupancy?: number | null
          id?: string
          room_number?: string
        }
        Relationships: []
      }
      password_reset_logs: {
        Row: {
          id: string
          reset_at: string | null
          role: string
          user_id: string
        }
        Insert: {
          id?: string
          reset_at?: string | null
          role: string
          user_id: string
        }
        Update: {
          id?: string
          reset_at?: string | null
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      pending_registrations: {
        Row: {
          college_class: string | null
          created_at: string | null
          department_id: string | null
          dob: string | null
          email: string | null
          faculty_role: string | null
          gender: string | null
          id: string
          name: string
          password: string | null
          phone: string | null
          residential_status: string | null
          role: string
          section: string | null
          status: string | null
          username: string | null
        }
        Insert: {
          college_class?: string | null
          created_at?: string | null
          department_id?: string | null
          dob?: string | null
          email?: string | null
          faculty_role?: string | null
          gender?: string | null
          id?: string
          name: string
          password?: string | null
          phone?: string | null
          residential_status?: string | null
          role: string
          section?: string | null
          status?: string | null
          username?: string | null
        }
        Update: {
          college_class?: string | null
          created_at?: string | null
          department_id?: string | null
          dob?: string | null
          email?: string | null
          faculty_role?: string | null
          gender?: string | null
          id?: string
          name?: string
          password?: string | null
          phone?: string | null
          residential_status?: string | null
          role?: string
          section?: string | null
          status?: string | null
          username?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pending_registrations_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      requests: {
        Row: {
          approval_timestamp: string | null
          approved_by: string | null
          created_at: string | null
          date: string | null
          from_date: string | null
          hod_approval: string | null
          reason: string
          rejection_reason: string | null
          request_id: string
          request_type: string | null
          status: string | null
          student_roll_number: string | null
          to_date: string | null
          updated_at: string | null
          warden_approval: string | null
        }
        Insert: {
          approval_timestamp?: string | null
          approved_by?: string | null
          created_at?: string | null
          date?: string | null
          from_date?: string | null
          hod_approval?: string | null
          reason: string
          rejection_reason?: string | null
          request_id?: string
          request_type?: string | null
          status?: string | null
          student_roll_number?: string | null
          to_date?: string | null
          updated_at?: string | null
          warden_approval?: string | null
        }
        Update: {
          approval_timestamp?: string | null
          approved_by?: string | null
          created_at?: string | null
          date?: string | null
          from_date?: string | null
          hod_approval?: string | null
          reason?: string
          rejection_reason?: string | null
          request_id?: string
          request_type?: string | null
          status?: string | null
          student_roll_number?: string | null
          to_date?: string | null
          updated_at?: string | null
          warden_approval?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "requests_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "faculties"
            referencedColumns: ["faculty_id"]
          },
          {
            foreignKeyName: "requests_student_roll_number_fkey"
            columns: ["student_roll_number"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["roll_number"]
          },
        ]
      }
      student_subjects: {
        Row: {
          attendance_percentage: number | null
          created_at: string | null
          faculty_id: string | null
          id: string
          internal_marks: Json | null
          is_arrear: boolean | null
          no_due_status: string | null
          student_id: string | null
          subject_id: string | null
          subject_name: string | null
          updated_at: string | null
        }
        Insert: {
          attendance_percentage?: number | null
          created_at?: string | null
          faculty_id?: string | null
          id?: string
          internal_marks?: Json | null
          is_arrear?: boolean | null
          no_due_status?: string | null
          student_id?: string | null
          subject_id?: string | null
          subject_name?: string | null
          updated_at?: string | null
        }
        Update: {
          attendance_percentage?: number | null
          created_at?: string | null
          faculty_id?: string | null
          id?: string
          internal_marks?: Json | null
          is_arrear?: boolean | null
          no_due_status?: string | null
          student_id?: string | null
          subject_id?: string | null
          subject_name?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "student_subjects_faculty_id_fkey"
            columns: ["faculty_id"]
            isOneToOne: false
            referencedRelation: "faculties"
            referencedColumns: ["faculty_id"]
          },
          {
            foreignKeyName: "student_subjects_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["roll_number"]
          },
          {
            foreignKeyName: "student_subjects_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["subject_id"]
          },
        ]
      }
      students: {
        Row: {
          accommodation_type: string | null
          address: string | null
          attendance_percentage: number | null
          blood_group: string | null
          bus_number: string | null
          cgpa: number | null
          created_at: string | null
          department_id: string | null
          email: string
          full_name: string
          must_change_password: boolean | null
          parent_names: string | null
          parent_phone_numbers: string | null
          password_hash: string | null
          phone: string | null
          roll_number: string
          room_number: string | null
          section: string
          submission_history: Json | null
          updated_at: string | null
          user_id: string
          year: string
        }
        Insert: {
          accommodation_type?: string | null
          address?: string | null
          attendance_percentage?: number | null
          blood_group?: string | null
          bus_number?: string | null
          cgpa?: number | null
          created_at?: string | null
          department_id?: string | null
          email: string
          full_name: string
          must_change_password?: boolean | null
          parent_names?: string | null
          parent_phone_numbers?: string | null
          password_hash?: string | null
          phone?: string | null
          roll_number: string
          room_number?: string | null
          section: string
          submission_history?: Json | null
          updated_at?: string | null
          user_id: string
          year: string
        }
        Update: {
          accommodation_type?: string | null
          address?: string | null
          attendance_percentage?: number | null
          blood_group?: string | null
          bus_number?: string | null
          cgpa?: number | null
          created_at?: string | null
          department_id?: string | null
          email?: string
          full_name?: string
          must_change_password?: boolean | null
          parent_names?: string | null
          parent_phone_numbers?: string | null
          password_hash?: string | null
          phone?: string | null
          roll_number?: string
          room_number?: string | null
          section?: string
          submission_history?: Json | null
          updated_at?: string | null
          user_id?: string
          year?: string
        }
        Relationships: [
          {
            foreignKeyName: "students_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      subjects: {
        Row: {
          created_at: string | null
          created_by: string | null
          credits: number
          department_id: string | null
          is_active: boolean | null
          semester: number | null
          subject_code: string
          subject_id: string
          subject_name: string
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          credits: number
          department_id?: string | null
          is_active?: boolean | null
          semester?: number | null
          subject_code: string
          subject_id?: string
          subject_name: string
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          credits?: number
          department_id?: string | null
          is_active?: boolean | null
          semester?: number | null
          subject_code?: string
          subject_id?: string
          subject_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "subjects_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "faculties"
            referencedColumns: ["faculty_id"]
          },
          {
            foreignKeyName: "subjects_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      timetables: {
        Row: {
          created_at: string | null
          day_of_week: string | null
          department_id: string | null
          faculty_id: string | null
          id: string
          room_number: string
          section: string
          subject_id: string | null
          time_slot: string
          year: string
        }
        Insert: {
          created_at?: string | null
          day_of_week?: string | null
          department_id?: string | null
          faculty_id?: string | null
          id?: string
          room_number: string
          section: string
          subject_id?: string | null
          time_slot: string
          year: string
        }
        Update: {
          created_at?: string | null
          day_of_week?: string | null
          department_id?: string | null
          faculty_id?: string | null
          id?: string
          room_number?: string
          section?: string
          subject_id?: string | null
          time_slot?: string
          year?: string
        }
        Relationships: [
          {
            foreignKeyName: "timetables_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timetables_faculty_id_fkey"
            columns: ["faculty_id"]
            isOneToOne: false
            referencedRelation: "faculties"
            referencedColumns: ["faculty_id"]
          },
          {
            foreignKeyName: "timetables_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["subject_id"]
          },
        ]
      }
      student_attendance: {
        Row: {
          id: string
          student_id: string
          date: string
          status: string
          period: string
          faculty_id: string | null
          faculty_name: string | null
          created_at: string | null
        }
        Insert: {
          id?: string
          student_id: string
          date: string
          status: string
          period: string
          faculty_id?: string | null
          faculty_name?: string | null
          created_at?: string | null
        }
        Update: {
          id?: string
          student_id?: string
          date?: string
          status?: string
          period?: string
          faculty_id?: string | null
          faculty_name?: string | null
          created_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "student_attendance_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["roll_number"]
          },
          {
            foreignKeyName: "student_attendance_faculty_id_fkey"
            columns: ["faculty_id"]
            isOneToOne: false
            referencedRelation: "faculties"
            referencedColumns: ["id"]
          }
        ]
      }
      internal_marks: {
        Row: {
          id: string
          student_id: string
          subject_id: string
          faculty_id: string | null
          mark: number
          max_mark: number
          created_at: string | null
          updated_at: string | null
        }
        Insert: {
          id?: string
          student_id: string
          subject_id: string
          faculty_id?: string | null
          mark: number
          max_mark?: number
          created_at?: string | null
          updated_at?: string | null
        }
        Update: {
          id?: string
          student_id?: string
          subject_id?: string
          faculty_id?: string | null
          mark?: number
          max_mark?: number
          created_at?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "internal_marks_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["roll_number"]
          },
          {
            foreignKeyName: "internal_marks_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "internal_marks_faculty_id_fkey"
            columns: ["faculty_id"]
            isOneToOne: false
            referencedRelation: "faculties"
            referencedColumns: ["id"]
          }
        ]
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
