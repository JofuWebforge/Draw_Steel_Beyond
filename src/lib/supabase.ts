import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
})

// Type-safe database helpers
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      ancestries: {
        Row: {
          id: string
          name: string
          slug: string
          description: string | null
          image_url: string | null
          source_book: string | null
          source_page: number | null
          source_license: string | null
          source_revision: number | null
          system_data: Json | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          slug: string
          description?: string | null
          image_url?: string | null
          source_book?: string | null
          source_page?: number | null
          source_license?: string | null
          source_revision?: number | null
          system_data?: Json | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          slug?: string
          description?: string | null
          image_url?: string | null
          source_book?: string | null
          source_page?: number | null
          source_license?: string | null
          source_revision?: number | null
          system_data?: Json | null
          created_at?: string
          updated_at?: string
        }
      }
      classes: {
        Row: {
          id: string
          name: string
          slug: string
          description: string | null
          image_url: string | null
          source_book: string | null
          source_page: number | null
          source_license: string | null
          source_revision: number | null
          heroic_resource_name: string | null
          base_stamina: number | null
          stamina_per_level: number | null
          base_recoveries: number | null
          system_data: Json | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          slug: string
          description?: string | null
          image_url?: string | null
          source_book?: string | null
          source_page?: number | null
          source_license?: string | null
          source_revision?: number | null
          heroic_resource_name?: string | null
          base_stamina?: number | null
          stamina_per_level?: number | null
          base_recoveries?: number | null
          system_data?: Json | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          slug?: string
          description?: string | null
          image_url?: string | null
          source_book?: string | null
          source_page?: number | null
          source_license?: string | null
          source_revision?: number | null
          heroic_resource_name?: string | null
          base_stamina?: number | null
          stamina_per_level?: number | null
          base_recoveries?: number | null
          system_data?: Json | null
          created_at?: string
          updated_at?: string
        }
      }
      characters: {
        Row: {
          id: string
          user_id: string | null
          name: string
          level: number | null
          experience_points: number | null
          ancestry_id: string | null
          class_id: string | null
          subclass_id: string | null
          kit_id: string | null
          current_stamina: number | null
          current_recoveries: number | null
          current_heroic_resource: number | null
          backstory: string | null
          system_data: Json | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id?: string | null
          name: string
          level?: number | null
          experience_points?: number | null
          ancestry_id?: string | null
          class_id?: string | null
          subclass_id?: string | null
          kit_id?: string | null
          current_stamina?: number | null
          current_recoveries?: number | null
          current_heroic_resource?: number | null
          backstory?: string | null
          system_data?: Json | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string | null
          name?: string
          level?: number | null
          experience_points?: number | null
          ancestry_id?: string | null
          class_id?: string | null
          subclass_id?: string | null
          kit_id?: string | null
          current_stamina?: number | null
          current_recoveries?: number | null
          current_heroic_resource?: number | null
          backstory?: string | null
          system_data?: Json | null
          created_at?: string
          updated_at?: string
        }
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