export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: '14.15';
  };
  public: {
    Tables: {
      accounts: {
        Row: {
          created_at: string;
          display_name: string;
          email: string;
          id: string;
          is_adult: boolean;
          parent_account_id: string | null;
        };
        Insert: {
          created_at?: string;
          display_name: string;
          email: string;
          id?: string;
          is_adult?: boolean;
          parent_account_id?: string | null;
        };
        Update: {
          created_at?: string;
          display_name?: string;
          email?: string;
          id?: string;
          is_adult?: boolean;
          parent_account_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'accounts_parent_account_id_fkey';
            columns: ['parent_account_id'];
            isOneToOne: false;
            referencedRelation: 'accounts';
            referencedColumns: ['id'];
          },
        ];
      };
      care_log: {
        Row: {
          action: string;
          created_at: string;
          id: string;
          pet_id: string;
        };
        Insert: {
          action: string;
          created_at?: string;
          id?: string;
          pet_id: string;
        };
        Update: {
          action?: string;
          created_at?: string;
          id?: string;
          pet_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'care_log_pet_id_fkey';
            columns: ['pet_id'];
            isOneToOne: false;
            referencedRelation: 'pets';
            referencedColumns: ['id'];
          },
        ];
      };
      conversations: {
        Row: {
          account_id: string;
          content: string;
          created_at: string;
          id: string;
          input_mode: string;
          pet_id: string;
          role: string;
        };
        Insert: {
          account_id: string;
          content: string;
          created_at?: string;
          id?: string;
          input_mode?: string;
          pet_id: string;
          role: string;
        };
        Update: {
          account_id?: string;
          content?: string;
          created_at?: string;
          id?: string;
          input_mode?: string;
          pet_id?: string;
          role?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'conversations_account_id_fkey';
            columns: ['account_id'];
            isOneToOne: false;
            referencedRelation: 'accounts';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'conversations_pet_id_fkey';
            columns: ['pet_id'];
            isOneToOne: false;
            referencedRelation: 'pets';
            referencedColumns: ['id'];
          },
        ];
      };
      encounter_rooms: {
        Row: {
          code: string;
          created_at: string;
          created_by_account_id: string;
          expires_at: string;
          id: string;
          pet_a_name: string | null;
          pet_b_name: string | null;
          pet_id_a: string;
          pet_id_b: string | null;
          status: string;
        };
        Insert: {
          code: string;
          created_at?: string;
          created_by_account_id: string;
          expires_at?: string;
          id?: string;
          pet_a_name?: string | null;
          pet_b_name?: string | null;
          pet_id_a: string;
          pet_id_b?: string | null;
          status?: string;
        };
        Update: {
          code?: string;
          created_at?: string;
          created_by_account_id?: string;
          expires_at?: string;
          id?: string;
          pet_a_name?: string | null;
          pet_b_name?: string | null;
          pet_id_a?: string;
          pet_id_b?: string | null;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'encounter_rooms_created_by_account_id_fkey';
            columns: ['created_by_account_id'];
            isOneToOne: false;
            referencedRelation: 'accounts';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'encounter_rooms_pet_id_a_fkey';
            columns: ['pet_id_a'];
            isOneToOne: false;
            referencedRelation: 'pets';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'encounter_rooms_pet_id_b_fkey';
            columns: ['pet_id_b'];
            isOneToOne: false;
            referencedRelation: 'pets';
            referencedColumns: ['id'];
          },
        ];
      };
      memories: {
        Row: {
          account_id: string;
          content: string;
          created_at: string;
          embedding: string;
          id: string;
          importance: number;
          pet_id: string;
        };
        Insert: {
          account_id: string;
          content: string;
          created_at?: string;
          embedding: string;
          id?: string;
          importance?: number;
          pet_id: string;
        };
        Update: {
          account_id?: string;
          content?: string;
          created_at?: string;
          embedding?: string;
          id?: string;
          importance?: number;
          pet_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'memories_account_id_fkey';
            columns: ['account_id'];
            isOneToOne: false;
            referencedRelation: 'accounts';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'memories_pet_id_fkey';
            columns: ['pet_id'];
            isOneToOne: false;
            referencedRelation: 'pets';
            referencedColumns: ['id'];
          },
        ];
      };
      pet_stats: {
        Row: {
          energia: number;
          fome: number;
          higiene: number;
          humor: number;
          pet_id: string;
          updated_at: string;
        };
        Insert: {
          energia?: number;
          fome?: number;
          higiene?: number;
          humor?: number;
          pet_id: string;
          updated_at?: string;
        };
        Update: {
          energia?: number;
          fome?: number;
          higiene?: number;
          humor?: number;
          pet_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'pet_stats_pet_id_fkey';
            columns: ['pet_id'];
            isOneToOne: true;
            referencedRelation: 'pets';
            referencedColumns: ['id'];
          },
        ];
      };
      pets: {
        Row: {
          bond_score: number;
          created_at: string;
          genome: Json;
          hatched_at: string | null;
          id: string;
          name: string;
          owner_account_id: string;
          species_id: string;
          stage: string;
        };
        Insert: {
          bond_score?: number;
          created_at?: string;
          genome: Json;
          hatched_at?: string | null;
          id?: string;
          name: string;
          owner_account_id: string;
          species_id: string;
          stage?: string;
        };
        Update: {
          bond_score?: number;
          created_at?: string;
          genome?: Json;
          hatched_at?: string | null;
          id?: string;
          name?: string;
          owner_account_id?: string;
          species_id?: string;
          stage?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'pets_owner_account_id_fkey';
            columns: ['owner_account_id'];
            isOneToOne: false;
            referencedRelation: 'accounts';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'pets_species_id_fkey';
            columns: ['species_id'];
            isOneToOne: false;
            referencedRelation: 'species';
            referencedColumns: ['id'];
          },
        ];
      };
      species: {
        Row: {
          base_traits: Json;
          class: string;
          id: string;
          name: string;
          rarity: string;
        };
        Insert: {
          base_traits: Json;
          class: string;
          id?: string;
          name: string;
          rarity: string;
        };
        Update: {
          base_traits?: Json;
          class?: string;
          id?: string;
          name?: string;
          rarity?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      advance_pet_stage: { Args: Record<string, never>; Returns: undefined };
      decay_pet_stats: { Args: Record<string, never>; Returns: undefined };
      update_bond_scores: { Args: Record<string, never>; Returns: undefined };
      match_memories: {
        Args: { match_count?: number; match_pet_id: string; query_embedding: string };
        Returns: { content: string; similarity: number }[];
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
