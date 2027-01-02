// Generated from live Supabase schema (project ppfwwtokgayuotgnosdf).
// Regenerate after applying new SQL migrations via:
// npx supabase gen types typescript --project-id ppfwwtokgayuotgnosdf --schema public > src/types/database.ts

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      audit_logs: {
        Row: {
          action: string;
          actor_id: string | null;
          created_at: string;
          details: NonNullable<Json>;
          entity_id: string | null;
          entity_type: string;
          id: string;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_id?: string | null;
          created_at?: string;
          details?: NonNullable<Json>;
          entity_id?: string | null;
          entity_type: string;
          id?: string;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          created_at?: string;
          details?: NonNullable<Json>;
          entity_id?: string | null;
          entity_type?: string;
          id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "audit_logs_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      block_allowlist: {
        Row: {
          added_by: string | null;
          created_at: string;
          default_role: Database["public"]["Enums"]["user_role"];
          default_track: Database["public"]["Enums"]["track_type"];
          email: string;
        };
        ComputedFields: never;
        Insert: {
          added_by?: string | null;
          created_at?: string;
          default_role?: Database["public"]["Enums"]["user_role"];
          default_track?: Database["public"]["Enums"]["track_type"];
          email: string;
        };
        Update: {
          added_by?: string | null;
          created_at?: string;
          default_role?: Database["public"]["Enums"]["user_role"];
          default_track?: Database["public"]["Enums"]["track_type"];
          email?: string;
        };
        Relationships: [];
      };
      courses: {
        Row: {
          code: string;
          color_token: string;
          id: string;
          is_active: boolean;
          nickname: string | null;
          semester_id: string;
          sort_order: number;
          title: string;
          track: Database["public"]["Enums"]["track_type"];
        };
        ComputedFields: never;
        Insert: {
          code: string;
          color_token?: string;
          id?: string;
          is_active?: boolean;
          nickname?: string | null;
          semester_id: string;
          sort_order?: number;
          title: string;
          track: Database["public"]["Enums"]["track_type"];
        };
        Update: {
          code?: string;
          color_token?: string;
          id?: string;
          is_active?: boolean;
          nickname?: string | null;
          semester_id?: string;
          sort_order?: number;
          title?: string;
          track?: Database["public"]["Enums"]["track_type"];
        };
        Relationships: [
          {
            foreignKeyName: "courses_semester_id_fkey";
            columns: ["semester_id"];
            isOneToOne: false;
            referencedRelation: "semesters";
            referencedColumns: ["id"];
          },
        ];
      };
      deadlines: {
        Row: {
          category: Database["public"]["Enums"]["deadline_category"];
          course_id: string | null;
          created_at: string;
          created_by: string | null;
          custom_date_text: string | null;
          date_precision: Database["public"]["Enums"]["date_precision"];
          description: string | null;
          end_at: string | null;
          group_label: string | null;
          id: string;
          is_all_day: boolean;
          is_anonymous: boolean;
          last_edit_anonymous: boolean;
          reference_url: string | null;
          rejection_reason: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          section_label: string | null;
          semester_id: string;
          start_at: string | null;
          status: Database["public"]["Enums"]["submission_status"];
          title: string;
          track: Database["public"]["Enums"]["track_type"];
          update_history: Json;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          category?: Database["public"]["Enums"]["deadline_category"];
          course_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          custom_date_text?: string | null;
          date_precision?: Database["public"]["Enums"]["date_precision"];
          description?: string | null;
          end_at?: string | null;
          group_label?: string | null;
          id?: string;
          is_all_day?: boolean;
          is_anonymous?: boolean;
          last_edit_anonymous?: boolean;
          reference_url?: string | null;
          rejection_reason?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          section_label?: string | null;
          semester_id: string;
          start_at?: string | null;
          status?: Database["public"]["Enums"]["submission_status"];
          title: string;
          track?: Database["public"]["Enums"]["track_type"];
          update_history?: Json;
          updated_at?: string;
        };
        Update: {
          category?: Database["public"]["Enums"]["deadline_category"];
          course_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          custom_date_text?: string | null;
          date_precision?: Database["public"]["Enums"]["date_precision"];
          description?: string | null;
          end_at?: string | null;
          group_label?: string | null;
          id?: string;
          is_all_day?: boolean;
          is_anonymous?: boolean;
          last_edit_anonymous?: boolean;
          reference_url?: string | null;
          rejection_reason?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          section_label?: string | null;
          semester_id?: string;
          start_at?: string | null;
          status?: Database["public"]["Enums"]["submission_status"];
          title?: string;
          track?: Database["public"]["Enums"]["track_type"];
          update_history?: Json;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "deadlines_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "deadlines_semester_id_fkey";
            columns: ["semester_id"];
            isOneToOne: false;
            referencedRelation: "semesters";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          board_layout: string | null;
          calendar_scale: string;
          created_at: string;
          display_name: string;
          email: string;
          first_name: string | null;
          id: string;
          list_scale: string;
          manual_trusted: boolean;
          notifications_seen_at: string | null;
          onboarding_semester_id: string | null;
          prestige_score: number;
          role: Database["public"]["Enums"]["user_role"];
          theme: string;
          track: Database["public"]["Enums"]["track_type"];
        };
        ComputedFields: never;
        Insert: {
          avatar_url?: string | null;
          board_layout?: string | null;
          calendar_scale?: string;
          created_at?: string;
          display_name: string;
          email: string;
          first_name?: string | null;
          id: string;
          list_scale?: string;
          manual_trusted?: boolean;
          notifications_seen_at?: string | null;
          onboarding_semester_id?: string | null;
          prestige_score?: number;
          role?: Database["public"]["Enums"]["user_role"];
          theme?: string;
          track?: Database["public"]["Enums"]["track_type"];
        };
        Update: {
          avatar_url?: string | null;
          board_layout?: string | null;
          calendar_scale?: string;
          created_at?: string;
          display_name?: string;
          email?: string;
          first_name?: string | null;
          id?: string;
          list_scale?: string;
          manual_trusted?: boolean;
          notifications_seen_at?: string | null;
          onboarding_semester_id?: string | null;
          prestige_score?: number;
          role?: Database["public"]["Enums"]["user_role"];
          theme?: string;
          track?: Database["public"]["Enums"]["track_type"];
        };
        Relationships: [
          {
            foreignKeyName: "profiles_onboarding_semester_id_fkey";
            columns: ["onboarding_semester_id"];
            isOneToOne: false;
            referencedRelation: "semesters";
            referencedColumns: ["id"];
          },
        ];
      };
      semesters: {
        Row: {
          created_at: string;
          ends_at: string | null;
          id: string;
          is_active: boolean;
          name: string;
          starts_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          ends_at?: string | null;
          id?: string;
          is_active?: boolean;
          name: string;
          starts_at?: string | null;
        };
        Update: {
          created_at?: string;
          ends_at?: string | null;
          id?: string;
          is_active?: boolean;
          name?: string;
          starts_at?: string | null;
        };
        Relationships: [];
      };
      user_courses: {
        Row: {
          course_id: string;
          created_at: string;
          section_label: string | null;
          semester_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          course_id: string;
          created_at?: string;
          section_label?: string | null;
          semester_id: string;
          user_id: string;
        };
        Update: {
          course_id?: string;
          created_at?: string;
          section_label?: string | null;
          semester_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_courses_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_courses_semester_id_fkey";
            columns: ["semester_id"];
            isOneToOne: false;
            referencedRelation: "semesters";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_courses_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      user_deadline_completions: {
        Row: {
          completed_at: string;
          deadline_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          completed_at?: string;
          deadline_id: string;
          user_id: string;
        };
        Update: {
          completed_at?: string;
          deadline_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_deadline_completions_deadline_id_fkey";
            columns: ["deadline_id"];
            isOneToOne: false;
            referencedRelation: "deadlines";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_deadline_completions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      public_deadlines: {
        Row: {
          author_avatar_url: string | null;
          author_display_name: string | null;
          category: Database["public"]["Enums"]["deadline_category"] | null;
          course_id: string | null;
          created_at: string | null;
          custom_date_text: string | null;
          date_precision: Database["public"]["Enums"]["date_precision"] | null;
          description: string | null;
          end_at: string | null;
          group_label: string | null;
          id: string | null;
          is_all_day: boolean | null;
          is_anonymous: boolean | null;
          reference_url: string | null;
          section_label: string | null;
          semester_id: string | null;
          start_at: string | null;
          title: string | null;
          track: Database["public"]["Enums"]["track_type"] | null;
          update_history: Json | null;
          updated_at: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "deadlines_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "deadlines_semester_id_fkey";
            columns: ["semester_id"];
            isOneToOne: false;
            referencedRelation: "semesters";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Functions: {
      forget_removed_member: {
        Args: { p_email: string };
        Returns: undefined;
      };
      list_removed_members: {
        Args: Record<PropertyKey, never>;
        Returns: {
          email: string;
          display_name: string | null;
          role: Database["public"]["Enums"]["user_role"];
          removed_at: string;
        }[];
      };
      restore_removed_member: {
        Args: { p_email: string };
        Returns: undefined;
      };
      review_deadline: {
        Args: {
          p_deadline_id: string;
          p_decision: Database["public"]["Enums"]["submission_status"];
          p_reason?: string;
        };
        Returns: {
          category: Database["public"]["Enums"]["deadline_category"];
          course_id: string | null;
          created_at: string;
          created_by: string | null;
          custom_date_text: string | null;
          date_precision: Database["public"]["Enums"]["date_precision"];
          description: string | null;
          end_at: string | null;
          group_label: string | null;
          id: string;
          is_all_day: boolean;
          is_anonymous: boolean;
          last_edit_anonymous: boolean;
          reference_url: string | null;
          rejection_reason: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          section_label: string | null;
          semester_id: string;
          start_at: string | null;
          status: Database["public"]["Enums"]["submission_status"];
          title: string;
          track: Database["public"]["Enums"]["track_type"];
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "deadlines";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
    };
    Enums: {
      date_precision: "exact" | "range" | "approximate" | "tba";
      deadline_category:
        | "task"
        | "exam"
        | "activity"
        | "academic"
        | "holiday"
        | "suspension";
      submission_status: "pending" | "approved" | "rejected";
      track_type: "statcomp" | "hi" | "both";
      user_role: "student" | "block_rep" | "admin";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      date_precision: ["exact", "range", "approximate", "tba"],
      deadline_category: [
        "task",
        "exam",
        "activity",
        "academic",
        "holiday",
        "suspension",
      ],
      submission_status: ["pending", "approved", "rejected"],
      track_type: ["statcomp", "hi", "both"],
      user_role: ["student", "block_rep", "admin"],
    },
  },
} as const;
