/**
 * Supabase Database types for profiles and tasks.
 * Regenerate with: npx supabase gen types typescript --project-id <ref> > types/supabase.ts
 */

export type TaskPriority = 'none' | 'low' | 'medium' | 'high';

export type TaskPenaltyType = 'push_ups' | 'squats' | 'plank_sec' | 'burpees' | 'custom';

export type HabitFrequencyType = 'daily' | 'days_of_week' | 'times_per_week';

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string | null;
          full_name: string | null;
          avatar_url: string | null;
          last_active_date: string | null;
          current_streak: number;
          longest_streak: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email?: string | null;
          full_name?: string | null;
          avatar_url?: string | null;
          last_active_date?: string | null;
          current_streak?: number;
          longest_streak?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string | null;
          full_name?: string | null;
          avatar_url?: string | null;
          last_active_date?: string | null;
          current_streak?: number;
          longest_streak?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      tasks: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          description: string | null;
          due_date: string | null;
          completed: boolean;
          priority: string;
          penalty_type: string | null;
          penalty_id: string | null;
          penalty_completed_at: string | null;
          list_id: string | null;
          remind_at: string | null;
          reminder_notification_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          description?: string | null;
          due_date?: string | null;
          completed?: boolean;
          priority?: string;
          penalty_type?: string | null;
          penalty_id?: string | null;
          penalty_completed_at?: string | null;
          list_id?: string | null;
          remind_at?: string | null;
          reminder_notification_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          description?: string | null;
          due_date?: string | null;
          completed?: boolean;
          priority?: string | null;
          penalty_type?: string | null;
          penalty_id?: string | null;
          penalty_completed_at?: string | null;
          list_id?: string | null;
          remind_at?: string | null;
          reminder_notification_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      lists: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          color: string;
          icon: string;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          color?: string;
          icon?: string;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          color?: string;
          icon?: string;
          sort_order?: number;
          created_at?: string;
        };
      };
      labels: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          color: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          color?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          color?: string;
          created_at?: string;
        };
      };
      task_labels: {
        Row: {
          task_id: string;
          label_id: string;
        };
        Insert: {
          task_id: string;
          label_id: string;
        };
        Update: {
          task_id?: string;
          label_id?: string;
        };
      };
      user_penalties: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          created_at?: string;
        };
      };
      habits: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          description: string | null;
          frequency_type: string;
          frequency_value: Json | null;
          color: string | null;
          icon: string | null;
          is_archived: boolean;
          start_date: string | null;
          remind_at: string | null;
          reminder_notification_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          description?: string | null;
          frequency_type?: string;
          frequency_value?: Json | null;
          color?: string | null;
          icon?: string | null;
          is_archived?: boolean;
          start_date?: string | null;
          remind_at?: string | null;
          reminder_notification_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          description?: string | null;
          frequency_type?: string;
          frequency_value?: Json | null;
          color?: string | null;
          icon?: string | null;
          is_archived?: boolean;
          start_date?: string | null;
          remind_at?: string | null;
          reminder_notification_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      habit_completions: {
        Row: {
          id: string;
          habit_id: string;
          user_id: string;
          completed_date: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          habit_id: string;
          user_id: string;
          completed_date: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          habit_id?: string;
          user_id?: string;
          completed_date?: string;
          created_at?: string;
        };
      };
    };
    Views: Record<string, unknown>;
    Functions: Record<string, unknown>;
    Enums: Record<string, unknown>;
  };
}

/** Task row with optional labels from join (e.g. select with task_labels + labels) */
export type TaskWithLabels = Database['public']['Tables']['tasks']['Row'] & {
  labels?: Database['public']['Tables']['labels']['Row'][];
};
