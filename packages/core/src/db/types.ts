export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      admin_actions: {
        Row: {
          action: string;
          actor_id: string | null;
          created_at: string;
          id: string;
          note: string | null;
          report_id: string | null;
          target_id: string | null;
          target_type: string | null;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_id?: string | null;
          created_at?: string;
          id?: string;
          note?: string | null;
          report_id?: string | null;
          target_id?: string | null;
          target_type?: string | null;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          created_at?: string;
          id?: string;
          note?: string | null;
          report_id?: string | null;
          target_id?: string | null;
          target_type?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "admin_actions_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "player_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "admin_actions_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "admin_actions_report_id_fkey";
            columns: ["report_id"];
            isOneToOne: false;
            referencedRelation: "reports";
            referencedColumns: ["id"];
          },
        ];
      };
      availability_slots: {
        Row: {
          created_at: string;
          end_time: string;
          id: string;
          start_time: string;
          user_id: string;
          weekday: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          end_time: string;
          id?: string;
          start_time: string;
          user_id: string;
          weekday: number;
        };
        Update: {
          created_at?: string;
          end_time?: string;
          id?: string;
          start_time?: string;
          user_id?: string;
          weekday?: number;
        };
        Relationships: [
          {
            foreignKeyName: "availability_slots_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "player_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "availability_slots_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      content_flag_terms: {
        Row: {
          category: string;
          strict: boolean;
          term: string;
          term_norm: string;
        };
        ComputedFields: never;
        Insert: {
          category: string;
          strict?: boolean;
          term: string;
          term_norm: string;
        };
        Update: {
          category?: string;
          strict?: boolean;
          term?: string;
          term_norm?: string;
        };
        Relationships: [];
      };
      court_reviews: {
        Row: {
          body: string | null;
          court_id: string;
          created_at: string;
          id: string;
          photos: string[];
          rating: number;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          body?: string | null;
          court_id: string;
          created_at?: string;
          id?: string;
          photos?: string[];
          rating: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          body?: string | null;
          court_id?: string;
          created_at?: string;
          id?: string;
          photos?: string[];
          rating?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "court_reviews_court_id_fkey";
            columns: ["court_id"];
            isOneToOne: false;
            referencedRelation: "courts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "court_reviews_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "player_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "court_reviews_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      court_submissions: {
        Row: {
          address: string;
          court_id: string | null;
          created_at: string;
          district_code: string;
          handled_at: string | null;
          handled_by: string | null;
          id: string;
          lat: number | null;
          lng: number | null;
          name: string;
          notes: string | null;
          phone: string | null;
          province_code: string;
          status: string;
          submitter_id: string;
          zalo: string | null;
        };
        ComputedFields: never;
        Insert: {
          address: string;
          court_id?: string | null;
          created_at?: string;
          district_code: string;
          handled_at?: string | null;
          handled_by?: string | null;
          id?: string;
          lat?: number | null;
          lng?: number | null;
          name: string;
          notes?: string | null;
          phone?: string | null;
          province_code: string;
          status?: string;
          submitter_id: string;
          zalo?: string | null;
        };
        Update: {
          address?: string;
          court_id?: string | null;
          created_at?: string;
          district_code?: string;
          handled_at?: string | null;
          handled_by?: string | null;
          id?: string;
          lat?: number | null;
          lng?: number | null;
          name?: string;
          notes?: string | null;
          phone?: string | null;
          province_code?: string;
          status?: string;
          submitter_id?: string;
          zalo?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "court_submissions_court_id_fkey";
            columns: ["court_id"];
            isOneToOne: false;
            referencedRelation: "courts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "court_submissions_handled_by_fkey";
            columns: ["handled_by"];
            isOneToOne: false;
            referencedRelation: "player_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "court_submissions_handled_by_fkey";
            columns: ["handled_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "court_submissions_province_code_district_code_fkey";
            columns: ["province_code", "district_code"];
            isOneToOne: false;
            referencedRelation: "regions";
            referencedColumns: ["province_code", "district_code"];
          },
          {
            foreignKeyName: "court_submissions_submitter_id_fkey";
            columns: ["submitter_id"];
            isOneToOne: false;
            referencedRelation: "player_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "court_submissions_submitter_id_fkey";
            columns: ["submitter_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      courts: {
        Row: {
          address: string;
          court_count: number;
          created_at: string;
          created_by: string | null;
          district_code: string;
          id: string;
          is_sample: boolean;
          lat: number;
          lng: number;
          location: unknown;
          name: string;
          opening_hours: NonNullable<Json>;
          phone: string | null;
          photos: string[];
          price_max_vnd: number | null;
          price_min_vnd: number | null;
          province_code: string;
          rating_avg: number | null;
          rating_count: number;
          status: string;
          updated_at: string;
          zalo: string | null;
        };
        ComputedFields: never;
        Insert: {
          address: string;
          court_count?: number;
          created_at?: string;
          created_by?: string | null;
          district_code: string;
          id?: string;
          is_sample?: boolean;
          lat: number;
          lng: number;
          location?: never;
          name: string;
          opening_hours?: NonNullable<Json>;
          phone?: string | null;
          photos?: string[];
          price_max_vnd?: number | null;
          price_min_vnd?: number | null;
          province_code: string;
          rating_avg?: number | null;
          rating_count?: number;
          status?: string;
          updated_at?: string;
          zalo?: string | null;
        };
        Update: {
          address?: string;
          court_count?: number;
          created_at?: string;
          created_by?: string | null;
          district_code?: string;
          id?: string;
          is_sample?: boolean;
          lat?: number;
          lng?: number;
          location?: never;
          name?: string;
          opening_hours?: NonNullable<Json>;
          phone?: string | null;
          photos?: string[];
          price_max_vnd?: number | null;
          price_min_vnd?: number | null;
          province_code?: string;
          rating_avg?: number | null;
          rating_count?: number;
          status?: string;
          updated_at?: string;
          zalo?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "courts_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "player_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "courts_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "courts_province_code_district_code_fkey";
            columns: ["province_code", "district_code"];
            isOneToOne: false;
            referencedRelation: "regions";
            referencedColumns: ["province_code", "district_code"];
          },
        ];
      };
      moderated_content: {
        Row: {
          created_at: string;
          status: string;
          target_id: string;
          target_type: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          status: string;
          target_id: string;
          target_type: string;
        };
        Update: {
          created_at?: string;
          status?: string;
          target_id?: string;
          target_type?: string;
        };
        Relationships: [];
      };
      notification_preferences: {
        Row: {
          enabled: boolean;
          type: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          enabled?: boolean;
          type: string;
          user_id: string;
        };
        Update: {
          enabled?: boolean;
          type?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notification_preferences_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "player_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "notification_preferences_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      notifications: {
        Row: {
          actor_id: string | null;
          created_at: string;
          data: NonNullable<Json>;
          id: string;
          read_at: string | null;
          type: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          actor_id?: string | null;
          created_at?: string;
          data?: NonNullable<Json>;
          id?: string;
          read_at?: string | null;
          type: string;
          user_id: string;
        };
        Update: {
          actor_id?: string | null;
          created_at?: string;
          data?: NonNullable<Json>;
          id?: string;
          read_at?: string | null;
          type?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notifications_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "player_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "notifications_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "notifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "player_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "notifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      partner_locations: {
        Row: {
          home_point: unknown;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          home_point: unknown;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          home_point?: unknown;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "partner_locations_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "player_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "partner_locations_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      play_invites: {
        Row: {
          court_id: string | null;
          created_at: string;
          id: string;
          message: string | null;
          proposed_at: string | null;
          recipient_id: string;
          responded_at: string | null;
          sender_id: string;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          court_id?: string | null;
          created_at?: string;
          id?: string;
          message?: string | null;
          proposed_at?: string | null;
          recipient_id: string;
          responded_at?: string | null;
          sender_id: string;
          status?: string;
        };
        Update: {
          court_id?: string | null;
          created_at?: string;
          id?: string;
          message?: string | null;
          proposed_at?: string | null;
          recipient_id?: string;
          responded_at?: string | null;
          sender_id?: string;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "play_invites_court_id_fkey";
            columns: ["court_id"];
            isOneToOne: false;
            referencedRelation: "courts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "play_invites_recipient_id_fkey";
            columns: ["recipient_id"];
            isOneToOne: false;
            referencedRelation: "player_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "play_invites_recipient_id_fkey";
            columns: ["recipient_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "play_invites_sender_id_fkey";
            columns: ["sender_id"];
            isOneToOne: false;
            referencedRelation: "player_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "play_invites_sender_id_fkey";
            columns: ["sender_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      post_comments: {
        Row: {
          author_id: string;
          body: string;
          created_at: string;
          id: string;
          parent_id: string | null;
          post_id: string;
        };
        ComputedFields: never;
        Insert: {
          author_id: string;
          body: string;
          created_at?: string;
          id?: string;
          parent_id?: string | null;
          post_id: string;
        };
        Update: {
          author_id?: string;
          body?: string;
          created_at?: string;
          id?: string;
          parent_id?: string | null;
          post_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "post_comments_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "player_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "post_comments_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "post_comments_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "post_comments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "post_comments_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
        ];
      };
      post_likes: {
        Row: {
          created_at: string;
          post_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          post_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          post_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "post_likes_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "post_likes_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "player_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "post_likes_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      posts: {
        Row: {
          author_id: string;
          body: string;
          comment_count: number;
          created_at: string;
          id: string;
          images: string[];
          like_count: number;
          province_code: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          author_id: string;
          body?: string;
          comment_count?: number;
          created_at?: string;
          id?: string;
          images?: string[];
          like_count?: number;
          province_code?: string | null;
          updated_at?: string;
        };
        Update: {
          author_id?: string;
          body?: string;
          comment_count?: number;
          created_at?: string;
          id?: string;
          images?: string[];
          like_count?: number;
          province_code?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "posts_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "player_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posts_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_path: string | null;
          banned_at: string | null;
          bio: string | null;
          created_at: string;
          discoverable: boolean;
          display_name: string | null;
          district_code: string | null;
          handedness: string | null;
          id: string;
          locale: string;
          play_style: string | null;
          province_code: string | null;
          role: string;
          show_district: boolean;
          skill_level: number | null;
          updated_at: string;
          visibility: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_path?: string | null;
          banned_at?: string | null;
          bio?: string | null;
          created_at?: string;
          discoverable?: boolean;
          display_name?: string | null;
          district_code?: string | null;
          handedness?: string | null;
          id: string;
          locale?: string;
          play_style?: string | null;
          province_code?: string | null;
          role?: string;
          show_district?: boolean;
          skill_level?: number | null;
          updated_at?: string;
          visibility?: string;
        };
        Update: {
          avatar_path?: string | null;
          banned_at?: string | null;
          bio?: string | null;
          created_at?: string;
          discoverable?: boolean;
          display_name?: string | null;
          district_code?: string | null;
          handedness?: string | null;
          id?: string;
          locale?: string;
          play_style?: string | null;
          province_code?: string | null;
          role?: string;
          show_district?: boolean;
          skill_level?: number | null;
          updated_at?: string;
          visibility?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_region_fkey";
            columns: ["province_code", "district_code"];
            isOneToOne: false;
            referencedRelation: "regions";
            referencedColumns: ["province_code", "district_code"];
          },
        ];
      };
      regions: {
        Row: {
          district_code: string;
          district_name_en: string;
          district_name_vi: string;
          province_code: string;
          province_name_en: string;
          province_name_vi: string;
        };
        ComputedFields: never;
        Insert: {
          district_code: string;
          district_name_en: string;
          district_name_vi: string;
          province_code: string;
          province_name_en: string;
          province_name_vi: string;
        };
        Update: {
          district_code?: string;
          district_name_en?: string;
          district_name_vi?: string;
          province_code?: string;
          province_name_en?: string;
          province_name_vi?: string;
        };
        Relationships: [];
      };
      reports: {
        Row: {
          created_at: string;
          details: string | null;
          handled_at: string | null;
          handled_by: string | null;
          id: string;
          reason: string;
          reporter_id: string | null;
          status: string;
          target_id: string;
          target_type: string;
          target_user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          details?: string | null;
          handled_at?: string | null;
          handled_by?: string | null;
          id?: string;
          reason: string;
          reporter_id?: string | null;
          status?: string;
          target_id: string;
          target_type: string;
          target_user_id?: string | null;
        };
        Update: {
          created_at?: string;
          details?: string | null;
          handled_at?: string | null;
          handled_by?: string | null;
          id?: string;
          reason?: string;
          reporter_id?: string | null;
          status?: string;
          target_id?: string;
          target_type?: string;
          target_user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "reports_handled_by_fkey";
            columns: ["handled_by"];
            isOneToOne: false;
            referencedRelation: "player_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reports_handled_by_fkey";
            columns: ["handled_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reports_reporter_id_fkey";
            columns: ["reporter_id"];
            isOneToOne: false;
            referencedRelation: "player_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reports_reporter_id_fkey";
            columns: ["reporter_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reports_target_user_id_fkey";
            columns: ["target_user_id"];
            isOneToOne: false;
            referencedRelation: "player_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reports_target_user_id_fkey";
            columns: ["target_user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      user_blocks: {
        Row: {
          blocked_id: string;
          blocker_id: string;
          created_at: string;
        };
        ComputedFields: never;
        Insert: {
          blocked_id: string;
          blocker_id: string;
          created_at?: string;
        };
        Update: {
          blocked_id?: string;
          blocker_id?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_blocks_blocked_id_fkey";
            columns: ["blocked_id"];
            isOneToOne: false;
            referencedRelation: "player_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_blocks_blocked_id_fkey";
            columns: ["blocked_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_blocks_blocker_id_fkey";
            columns: ["blocker_id"];
            isOneToOne: false;
            referencedRelation: "player_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_blocks_blocker_id_fkey";
            columns: ["blocker_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      user_follows: {
        Row: {
          created_at: string;
          followee_id: string;
          follower_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          followee_id: string;
          follower_id: string;
        };
        Update: {
          created_at?: string;
          followee_id?: string;
          follower_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_follows_followee_id_fkey";
            columns: ["followee_id"];
            isOneToOne: false;
            referencedRelation: "player_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_follows_followee_id_fkey";
            columns: ["followee_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_follows_follower_id_fkey";
            columns: ["follower_id"];
            isOneToOne: false;
            referencedRelation: "player_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_follows_follower_id_fkey";
            columns: ["follower_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      player_profiles: {
        Row: {
          avatar_path: string | null;
          bio: string | null;
          display_name: string | null;
          district_code: string | null;
          follower_count: number | null;
          following_count: number | null;
          handedness: string | null;
          id: string;
          is_following: boolean | null;
          is_self: boolean | null;
          play_style: string | null;
          province_code: string | null;
          show_district: boolean | null;
          skill_level: number | null;
          visibility: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_path?: string | null;
          bio?: string | null;
          display_name?: string | null;
          district_code?: never;
          follower_count?: never;
          following_count?: never;
          handedness?: string | null;
          id?: string | null;
          is_following?: never;
          is_self?: never;
          play_style?: string | null;
          province_code?: string | null;
          show_district?: never;
          skill_level?: number | null;
          visibility?: string | null;
        };
        Update: {
          avatar_path?: string | null;
          bio?: string | null;
          display_name?: string | null;
          district_code?: never;
          follower_count?: never;
          following_count?: never;
          handedness?: string | null;
          id?: string | null;
          is_following?: never;
          is_self?: never;
          play_style?: string | null;
          province_code?: string | null;
          show_district?: never;
          skill_level?: number | null;
          visibility?: string | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      clear_home_location: { Args: Record<PropertyKey, never>; Returns: undefined };
      content_flag_hits: { Args: { p_text: string }; Returns: string[] };
      content_norm: { Args: { p_strict?: boolean; p_text: string }; Returns: string };
      create_notification: {
        Args: { p_actor_id?: string; p_data?: Json; p_type: string; p_user_id: string };
        Returns: string;
      };
      feed_posts: {
        Args: { p_before_at?: string; p_before_id?: string; p_limit?: number; p_tab: string };
        Returns: {
          author_avatar: string;
          author_id: string;
          author_name: string;
          body: string;
          comment_count: number;
          created_at: string;
          id: string;
          images: string[];
          like_count: number;
          liked_by_me: boolean;
          province_code: string;
          updated_at: string;
        }[];
      };
      find_duplicate_courts: {
        Args: { except_id?: string; p_lat: number; p_lng: number; p_name: string };
        Returns: {
          address: string;
          court_count: number;
          created_at: string;
          created_by: string | null;
          district_code: string;
          id: string;
          is_sample: boolean;
          lat: number;
          lng: number;
          location: unknown;
          name: string;
          opening_hours: NonNullable<Json>;
          phone: string | null;
          photos: string[];
          price_max_vnd: number | null;
          price_min_vnd: number | null;
          province_code: string;
          rating_avg: number | null;
          rating_count: number;
          status: string;
          updated_at: string;
          zalo: string | null;
        }[];
        SetofOptions: {
          from: "*";
          to: "courts";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      has_home_location: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_blocked_between: { Args: { a: string; b: string }; Returns: boolean };
      is_moderator: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_user_banned: { Args: { p_user_id: string }; Returns: boolean };
      moderate: {
        Args: {
          p_action: string;
          p_note?: string;
          p_report_id?: string;
          p_target_id?: string;
          p_target_type?: string;
          p_target_user_id?: string;
        };
        Returns: string;
      };
      my_province: { Args: Record<PropertyKey, never>; Returns: string };
      refresh_court_rating: { Args: { p_court_id: string }; Returns: undefined };
      review_court_submission: { Args: { p_approve: boolean; p_id: string }; Returns: string };
      search_partners: {
        Args: {
          p_from?: string;
          p_limit?: number;
          p_match_my_slots?: boolean;
          p_max_km?: number;
          p_max_level?: number;
          p_min_level?: number;
          p_offset?: number;
          p_play_style?: string;
          p_to?: string;
          p_weekday?: number;
        };
        Returns: {
          avatar_path: string;
          display_name: string;
          distance_km: number;
          district_code: string;
          id: string;
          overlap_slots: number;
          play_style: string;
          province_code: string;
          skill_level: number;
        }[];
      };
      set_home_from_district: { Args: Record<PropertyKey, never>; Returns: boolean };
      set_home_location: { Args: { p_lat: number; p_lng: number }; Returns: undefined };
      set_post_like: { Args: { p_liked: boolean; p_post_id: string }; Returns: number };
      storage_objects_of: {
        Args: { p_user_id: string };
        Returns: {
          bucket_id: string;
          name: string;
        }[];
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
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const;
