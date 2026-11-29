
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "admin_actions": {
                  Row: {
                    "action": string,"actor_id": string | null,"created_at": string,"id": string,"note": string | null,"report_id": string | null,"target_id": string | null,"target_type": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"created_at"?: string,"id"?: string,"note"?: string | null,"report_id"?: string | null,"target_id"?: string | null,"target_type"?: string | null
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"created_at"?: string,"id"?: string,"note"?: string | null,"report_id"?: string | null,"target_id"?: string | null,"target_type"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "admin_actions_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "admin_actions_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "admin_actions_report_id_fkey"
      columns: ["report_id"]
isOneToOne: false
      referencedRelation: "reports"
      referencedColumns: ["id"]
    }
                  ]
                },"availability_slots": {
                  Row: {
                    "created_at": string,"end_time": string,"id": string,"start_time": string,"user_id": string,"weekday": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"end_time": string,"id"?: string,"start_time": string,"user_id": string,"weekday": number
                  }
                  Update: {
                    "created_at"?: string,"end_time"?: string,"id"?: string,"start_time"?: string,"user_id"?: string,"weekday"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "availability_slots_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "availability_slots_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"chat_media_purge_queue": {
                  Row: {
                    "path": string,"queued_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "path": string,"queued_at"?: string
                  }
                  Update: {
                    "path"?: string,"queued_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"club_members": {
                  Row: {
                    "club_id": string,"joined_at": string,"role": string,"status": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "club_id": string,"joined_at"?: string,"role"?: string,"status"?: string,"user_id": string
                  }
                  Update: {
                    "club_id"?: string,"joined_at"?: string,"role"?: string,"status"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "club_members_club_id_fkey"
      columns: ["club_id"]
isOneToOne: false
      referencedRelation: "clubs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "club_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "club_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"clubs": {
                  Row: {
                    "created_at": string,"created_by": string | null,"description": string | null,"district_code": string,"id": string,"join_policy": string,"name": string,"province_code": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"description"?: string | null,"district_code": string,"id"?: string,"join_policy"?: string,"name": string,"province_code": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"description"?: string | null,"district_code"?: string,"id"?: string,"join_policy"?: string,"name"?: string,"province_code"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "clubs_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "clubs_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "clubs_province_code_district_code_fkey"
      columns: ["province_code","district_code"]
isOneToOne: false
      referencedRelation: "regions"
      referencedColumns: ["province_code","district_code"]
    }
                  ]
                },"content_flag_terms": {
                  Row: {
                    "category": string,"strict": boolean,"term": string,"term_norm": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category": string,"strict"?: boolean,"term": string,"term_norm": string
                  }
                  Update: {
                    "category"?: string,"strict"?: boolean,"term"?: string,"term_norm"?: string
                  }
                  Relationships: [
                    
                  ]
                },"conversations": {
                  Row: {
                    "a_read_seq": number,"b_read_seq": number,"created_at": string,"id": string,"last_message_at": string | null,"user_a": string,"user_b": string
                  }
                  ComputedFields: never
                  Insert: {
                    "a_read_seq"?: number,"b_read_seq"?: number,"created_at"?: string,"id"?: string,"last_message_at"?: string | null,"user_a": string,"user_b": string
                  }
                  Update: {
                    "a_read_seq"?: number,"b_read_seq"?: number,"created_at"?: string,"id"?: string,"last_message_at"?: string | null,"user_a"?: string,"user_b"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "conversations_user_a_fkey"
      columns: ["user_a"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "conversations_user_a_fkey"
      columns: ["user_a"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "conversations_user_b_fkey"
      columns: ["user_b"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "conversations_user_b_fkey"
      columns: ["user_b"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"court_bookings": {
                  Row: {
                    "cancel_reason": string | null,"cancelled_at": string | null,"cancelled_by": string | null,"court_id": string,"court_unit_id": string,"created_at": string,"ends_at": string,"hold_expires_at": string | null,"id": string,"note": string | null,"payment_method": string | null,"payment_status": string,"price_vnd": number,"starts_at": string,"status": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "cancel_reason"?: string | null,"cancelled_at"?: string | null,"cancelled_by"?: string | null,"court_id": string,"court_unit_id": string,"created_at"?: string,"ends_at": string,"hold_expires_at"?: string | null,"id"?: string,"note"?: string | null,"payment_method"?: string | null,"payment_status"?: string,"price_vnd"?: number,"starts_at": string,"status": string,"user_id"?: string | null
                  }
                  Update: {
                    "cancel_reason"?: string | null,"cancelled_at"?: string | null,"cancelled_by"?: string | null,"court_id"?: string,"court_unit_id"?: string,"created_at"?: string,"ends_at"?: string,"hold_expires_at"?: string | null,"id"?: string,"note"?: string | null,"payment_method"?: string | null,"payment_status"?: string,"price_vnd"?: number,"starts_at"?: string,"status"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "court_bookings_cancelled_by_fkey"
      columns: ["cancelled_by"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "court_bookings_cancelled_by_fkey"
      columns: ["cancelled_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "court_bookings_court_id_fkey"
      columns: ["court_id"]
isOneToOne: false
      referencedRelation: "courts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "court_bookings_court_unit_id_court_id_fkey"
      columns: ["court_unit_id","court_id"]
isOneToOne: false
      referencedRelation: "court_units"
      referencedColumns: ["id","court_id"]
    },{
      foreignKeyName: "court_bookings_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "court_bookings_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"court_payment_accounts": {
                  Row: {
                    "account_name": string,"account_no": string,"bank_bin": string,"court_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "account_name": string,"account_no": string,"bank_bin": string,"court_id": string
                  }
                  Update: {
                    "account_name"?: string,"account_no"?: string,"bank_bin"?: string,"court_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "court_payment_accounts_court_id_fkey"
      columns: ["court_id"]
isOneToOne: true
      referencedRelation: "courts"
      referencedColumns: ["id"]
    }
                  ]
                },"court_price_rules": {
                  Row: {
                    "court_id": string,"dow": number,"end_min": number,"id": string,"price_vnd": number,"start_min": number
                  }
                  ComputedFields: never
                  Insert: {
                    "court_id": string,"dow": number,"end_min": number,"id"?: string,"price_vnd": number,"start_min": number
                  }
                  Update: {
                    "court_id"?: string,"dow"?: number,"end_min"?: number,"id"?: string,"price_vnd"?: number,"start_min"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "court_price_rules_court_id_fkey"
      columns: ["court_id"]
isOneToOne: false
      referencedRelation: "courts"
      referencedColumns: ["id"]
    }
                  ]
                },"court_reviews": {
                  Row: {
                    "body": string | null,"court_id": string,"created_at": string,"id": string,"photos": (string)[],"rating": number,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string | null,"court_id": string,"created_at"?: string,"id"?: string,"photos"?: (string)[],"rating": number,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "body"?: string | null,"court_id"?: string,"created_at"?: string,"id"?: string,"photos"?: (string)[],"rating"?: number,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "court_reviews_court_id_fkey"
      columns: ["court_id"]
isOneToOne: false
      referencedRelation: "courts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "court_reviews_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "court_reviews_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"court_submissions": {
                  Row: {
                    "address": string,"court_id": string | null,"created_at": string,"district_code": string,"handled_at": string | null,"handled_by": string | null,"id": string,"lat": number | null,"lng": number | null,"name": string,"notes": string | null,"phone": string | null,"province_code": string,"reject_reason": string | null,"status": string,"submitter_id": string,"zalo": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "address": string,"court_id"?: string | null,"created_at"?: string,"district_code": string,"handled_at"?: string | null,"handled_by"?: string | null,"id"?: string,"lat"?: number | null,"lng"?: number | null,"name": string,"notes"?: string | null,"phone"?: string | null,"province_code": string,"reject_reason"?: string | null,"status"?: string,"submitter_id": string,"zalo"?: string | null
                  }
                  Update: {
                    "address"?: string,"court_id"?: string | null,"created_at"?: string,"district_code"?: string,"handled_at"?: string | null,"handled_by"?: string | null,"id"?: string,"lat"?: number | null,"lng"?: number | null,"name"?: string,"notes"?: string | null,"phone"?: string | null,"province_code"?: string,"reject_reason"?: string | null,"status"?: string,"submitter_id"?: string,"zalo"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "court_submissions_court_id_fkey"
      columns: ["court_id"]
isOneToOne: false
      referencedRelation: "courts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "court_submissions_handled_by_fkey"
      columns: ["handled_by"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "court_submissions_handled_by_fkey"
      columns: ["handled_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "court_submissions_province_code_district_code_fkey"
      columns: ["province_code","district_code"]
isOneToOne: false
      referencedRelation: "regions"
      referencedColumns: ["province_code","district_code"]
    },{
      foreignKeyName: "court_submissions_submitter_id_fkey"
      columns: ["submitter_id"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "court_submissions_submitter_id_fkey"
      columns: ["submitter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"court_units": {
                  Row: {
                    "active": boolean,"court_id": string,"created_at": string,"id": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"court_id": string,"created_at"?: string,"id"?: string,"name": string
                  }
                  Update: {
                    "active"?: boolean,"court_id"?: string,"created_at"?: string,"id"?: string,"name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "court_units_court_id_fkey"
      columns: ["court_id"]
isOneToOne: false
      referencedRelation: "courts"
      referencedColumns: ["id"]
    }
                  ]
                },"courts": {
                  Row: {
                    "address": string,"booking_enabled": boolean,"cancel_cutoff_hours": number,"court_count": number,"created_at": string,"created_by": string | null,"district_code": string,"id": string,"is_sample": boolean,"lat": number,"lng": number,"location": unknown,"name": string,"opening_hours": NonNullable<Json>,"owner_id": string | null,"phone": string | null,"photos": (string)[],"price_max_vnd": number | null,"price_min_vnd": number | null,"province_code": string,"rating_avg": number | null,"rating_count": number,"slot_minutes": number,"status": string,"updated_at": string,"zalo": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "address": string,"booking_enabled"?: boolean,"cancel_cutoff_hours"?: number,"court_count"?: number,"created_at"?: string,"created_by"?: string | null,"district_code": string,"id"?: string,"is_sample"?: boolean,"lat": number,"lng": number,"location"?: never,"name": string,"opening_hours"?: NonNullable<Json>,"owner_id"?: string | null,"phone"?: string | null,"photos"?: (string)[],"price_max_vnd"?: number | null,"price_min_vnd"?: number | null,"province_code": string,"rating_avg"?: number | null,"rating_count"?: number,"slot_minutes"?: number,"status"?: string,"updated_at"?: string,"zalo"?: string | null
                  }
                  Update: {
                    "address"?: string,"booking_enabled"?: boolean,"cancel_cutoff_hours"?: number,"court_count"?: number,"created_at"?: string,"created_by"?: string | null,"district_code"?: string,"id"?: string,"is_sample"?: boolean,"lat"?: number,"lng"?: number,"location"?: never,"name"?: string,"opening_hours"?: NonNullable<Json>,"owner_id"?: string | null,"phone"?: string | null,"photos"?: (string)[],"price_max_vnd"?: number | null,"price_min_vnd"?: number | null,"province_code"?: string,"rating_avg"?: number | null,"rating_count"?: number,"slot_minutes"?: number,"status"?: string,"updated_at"?: string,"zalo"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "courts_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "courts_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "courts_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "courts_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "courts_province_code_district_code_fkey"
      columns: ["province_code","district_code"]
isOneToOne: false
      referencedRelation: "regions"
      referencedColumns: ["province_code","district_code"]
    }
                  ]
                },"match_games": {
                  Row: {
                    "game_no": number,"match_id": string,"score_a": number,"score_b": number
                  }
                  ComputedFields: never
                  Insert: {
                    "game_no": number,"match_id": string,"score_a": number,"score_b": number
                  }
                  Update: {
                    "game_no"?: number,"match_id"?: string,"score_a"?: number,"score_b"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "match_games_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "rating_input_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "match_games_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "session_matches"
      referencedColumns: ["id"]
    }
                  ]
                },"match_players": {
                  Row: {
                    "match_id": string,"side": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "match_id": string,"side": string,"user_id": string
                  }
                  Update: {
                    "match_id"?: string,"side"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "match_players_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "rating_input_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "match_players_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "session_matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_players_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_players_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"messages": {
                  Row: {
                    "body": string,"client_id": string,"conversation_id": string,"created_at": string,"id": string,"image_path": string | null,"sender_id": string,"seq": number
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string,"client_id": string,"conversation_id": string,"created_at"?: string,"id"?: string,"image_path"?: string | null,"sender_id": string,"seq"?: never
                  }
                  Update: {
                    "body"?: string,"client_id"?: string,"conversation_id"?: string,"created_at"?: string,"id"?: string,"image_path"?: string | null,"sender_id"?: string,"seq"?: never
                  }
                  Relationships: [
                    {
      foreignKeyName: "messages_conversation_id_fkey"
      columns: ["conversation_id"]
isOneToOne: false
      referencedRelation: "conversations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_sender_id_fkey"
      columns: ["sender_id"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_sender_id_fkey"
      columns: ["sender_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"moderated_content": {
                  Row: {
                    "created_at": string,"status": string,"target_id": string,"target_type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"status": string,"target_id": string,"target_type": string
                  }
                  Update: {
                    "created_at"?: string,"status"?: string,"target_id"?: string,"target_type"?: string
                  }
                  Relationships: [
                    
                  ]
                },"notification_preferences": {
                  Row: {
                    "enabled": boolean,"type": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "enabled"?: boolean,"type": string,"user_id": string
                  }
                  Update: {
                    "enabled"?: boolean,"type"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notification_preferences_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notification_preferences_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "actor_id": string | null,"created_at": string,"data": NonNullable<Json>,"id": string,"read_at": string | null,"type": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"created_at"?: string,"data"?: NonNullable<Json>,"id"?: string,"read_at"?: string | null,"type": string,"user_id": string
                  }
                  Update: {
                    "actor_id"?: string | null,"created_at"?: string,"data"?: NonNullable<Json>,"id"?: string,"read_at"?: string | null,"type"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"partner_locations": {
                  Row: {
                    "home_point": unknown,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "home_point": unknown,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "home_point"?: unknown,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "partner_locations_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "partner_locations_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"payment_events": {
                  Row: {
                    "created_at": string,"event_id": string,"id": number,"outcome": string,"payload": NonNullable<Json>,"payment_id": string,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"event_id": string,"id"?: never,"outcome"?: string,"payload"?: NonNullable<Json>,"payment_id": string,"type": string
                  }
                  Update: {
                    "created_at"?: string,"event_id"?: string,"id"?: never,"outcome"?: string,"payload"?: NonNullable<Json>,"payment_id"?: string,"type"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "payment_events_payment_id_fkey"
      columns: ["payment_id"]
isOneToOne: false
      referencedRelation: "payments"
      referencedColumns: ["id"]
    }
                  ]
                },"payments": {
                  Row: {
                    "amount_vnd": number,"booking_id": string,"court_id": string,"created_at": string,"id": string,"idempotency_key": string,"provider": string,"provider_ref": string,"refund_amount_vnd": number,"refund_reason": string | null,"refunded_at": string | null,"status": string,"succeeded_at": string | null,"type": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_vnd": number,"booking_id": string,"court_id": string,"created_at"?: string,"id": string,"idempotency_key": string,"provider"?: string,"provider_ref": string,"refund_amount_vnd"?: number,"refund_reason"?: string | null,"refunded_at"?: string | null,"status"?: string,"succeeded_at"?: string | null,"type": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "amount_vnd"?: number,"booking_id"?: string,"court_id"?: string,"created_at"?: string,"id"?: string,"idempotency_key"?: string,"provider"?: string,"provider_ref"?: string,"refund_amount_vnd"?: number,"refund_reason"?: string | null,"refunded_at"?: string | null,"status"?: string,"succeeded_at"?: string | null,"type"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "payments_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: false
      referencedRelation: "court_bookings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_court_id_fkey"
      columns: ["court_id"]
isOneToOne: false
      referencedRelation: "courts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"play_invites": {
                  Row: {
                    "court_id": string | null,"created_at": string,"id": string,"message": string | null,"proposed_at": string | null,"recipient_id": string,"responded_at": string | null,"sender_id": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "court_id"?: string | null,"created_at"?: string,"id"?: string,"message"?: string | null,"proposed_at"?: string | null,"recipient_id": string,"responded_at"?: string | null,"sender_id": string,"status"?: string
                  }
                  Update: {
                    "court_id"?: string | null,"created_at"?: string,"id"?: string,"message"?: string | null,"proposed_at"?: string | null,"recipient_id"?: string,"responded_at"?: string | null,"sender_id"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "play_invites_court_id_fkey"
      columns: ["court_id"]
isOneToOne: false
      referencedRelation: "courts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "play_invites_recipient_id_fkey"
      columns: ["recipient_id"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "play_invites_recipient_id_fkey"
      columns: ["recipient_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "play_invites_sender_id_fkey"
      columns: ["sender_id"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "play_invites_sender_id_fkey"
      columns: ["sender_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"play_sessions": {
                  Row: {
                    "cancel_cutoff_minutes": number,"club_id": string | null,"court_id": string,"created_at": string,"ends_at": string,"host_id": string | null,"id": string,"max_level": number | null,"max_slots": number,"min_level": number | null,"notes": string | null,"starts_at": string,"status": string,"title": string | null,"total_cost_vnd": number,"updated_at": string,"visibility": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cancel_cutoff_minutes"?: number,"club_id"?: string | null,"court_id": string,"created_at"?: string,"ends_at": string,"host_id"?: string | null,"id"?: string,"max_level"?: number | null,"max_slots": number,"min_level"?: number | null,"notes"?: string | null,"starts_at": string,"status"?: string,"title"?: string | null,"total_cost_vnd"?: number,"updated_at"?: string,"visibility"?: string
                  }
                  Update: {
                    "cancel_cutoff_minutes"?: number,"club_id"?: string | null,"court_id"?: string,"created_at"?: string,"ends_at"?: string,"host_id"?: string | null,"id"?: string,"max_level"?: number | null,"max_slots"?: number,"min_level"?: number | null,"notes"?: string | null,"starts_at"?: string,"status"?: string,"title"?: string | null,"total_cost_vnd"?: number,"updated_at"?: string,"visibility"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "play_sessions_club_id_fkey"
      columns: ["club_id"]
isOneToOne: false
      referencedRelation: "clubs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "play_sessions_court_id_fkey"
      columns: ["court_id"]
isOneToOne: false
      referencedRelation: "courts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "play_sessions_host_id_fkey"
      columns: ["host_id"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "play_sessions_host_id_fkey"
      columns: ["host_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"player_ratings": {
                  Row: {
                    "discipline": string,"last_match_at": string | null,"matches_played": number,"rating": number,"rd": number,"user_id": string,"volatility": number,"wins": number
                  }
                  ComputedFields: never
                  Insert: {
                    "discipline": string,"last_match_at"?: string | null,"matches_played"?: number,"rating": number,"rd": number,"user_id": string,"volatility": number,"wins"?: number
                  }
                  Update: {
                    "discipline"?: string,"last_match_at"?: string | null,"matches_played"?: number,"rating"?: number,"rd"?: number,"user_id"?: string,"volatility"?: number,"wins"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "player_ratings_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_ratings_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"post_comments": {
                  Row: {
                    "author_id": string,"body": string,"created_at": string,"id": string,"parent_id": string | null,"post_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id": string,"body": string,"created_at"?: string,"id"?: string,"parent_id"?: string | null,"post_id": string
                  }
                  Update: {
                    "author_id"?: string,"body"?: string,"created_at"?: string,"id"?: string,"parent_id"?: string | null,"post_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "post_comments_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_comments_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_comments_parent_id_fkey"
      columns: ["parent_id"]
isOneToOne: false
      referencedRelation: "post_comments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_comments_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    }
                  ]
                },"post_likes": {
                  Row: {
                    "created_at": string,"post_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"post_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"post_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "post_likes_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_likes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_likes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"posts": {
                  Row: {
                    "author_id": string,"body": string,"comment_count": number,"created_at": string,"id": string,"images": (string)[],"like_count": number,"province_code": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id": string,"body"?: string,"comment_count"?: number,"created_at"?: string,"id"?: string,"images"?: (string)[],"like_count"?: number,"province_code"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "author_id"?: string,"body"?: string,"comment_count"?: number,"created_at"?: string,"id"?: string,"images"?: (string)[],"like_count"?: number,"province_code"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "posts_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "posts_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_path": string | null,"banned_at": string | null,"bio": string | null,"created_at": string,"discoverable": boolean,"display_name": string | null,"district_code": string | null,"handedness": string | null,"id": string,"locale": string,"play_style": string | null,"province_code": string | null,"role": string,"show_district": boolean,"skill_level": number | null,"updated_at": string,"visibility": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_path"?: string | null,"banned_at"?: string | null,"bio"?: string | null,"created_at"?: string,"discoverable"?: boolean,"display_name"?: string | null,"district_code"?: string | null,"handedness"?: string | null,"id": string,"locale"?: string,"play_style"?: string | null,"province_code"?: string | null,"role"?: string,"show_district"?: boolean,"skill_level"?: number | null,"updated_at"?: string,"visibility"?: string
                  }
                  Update: {
                    "avatar_path"?: string | null,"banned_at"?: string | null,"bio"?: string | null,"created_at"?: string,"discoverable"?: boolean,"display_name"?: string | null,"district_code"?: string | null,"handedness"?: string | null,"id"?: string,"locale"?: string,"play_style"?: string | null,"province_code"?: string | null,"role"?: string,"show_district"?: boolean,"skill_level"?: number | null,"updated_at"?: string,"visibility"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_region_fkey"
      columns: ["province_code","district_code"]
isOneToOne: false
      referencedRelation: "regions"
      referencedColumns: ["province_code","district_code"]
    }
                  ]
                },"rating_history": {
                  Row: {
                    "delta": number,"discipline": string,"match_id": string,"played_at": string,"rating": number,"rd": number,"user_id": string,"volatility": number,"won": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "delta": number,"discipline": string,"match_id": string,"played_at": string,"rating": number,"rd": number,"user_id": string,"volatility": number,"won": boolean
                  }
                  Update: {
                    "delta"?: number,"discipline"?: string,"match_id"?: string,"played_at"?: string,"rating"?: number,"rd"?: number,"user_id"?: string,"volatility"?: number,"won"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "rating_history_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "rating_input_matches"
      referencedColumns: ["match_id"]
    },{
      foreignKeyName: "rating_history_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "session_matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "rating_history_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "rating_history_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"regions": {
                  Row: {
                    "district_code": string,"district_name_en": string,"district_name_vi": string,"province_code": string,"province_name_en": string,"province_name_vi": string
                  }
                  ComputedFields: never
                  Insert: {
                    "district_code": string,"district_name_en": string,"district_name_vi": string,"province_code": string,"province_name_en": string,"province_name_vi": string
                  }
                  Update: {
                    "district_code"?: string,"district_name_en"?: string,"district_name_vi"?: string,"province_code"?: string,"province_name_en"?: string,"province_name_vi"?: string
                  }
                  Relationships: [
                    
                  ]
                },"reports": {
                  Row: {
                    "created_at": string,"details": string | null,"handled_at": string | null,"handled_by": string | null,"id": string,"reason": string,"reporter_id": string | null,"status": string,"target_id": string,"target_type": string,"target_user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"details"?: string | null,"handled_at"?: string | null,"handled_by"?: string | null,"id"?: string,"reason": string,"reporter_id"?: string | null,"status"?: string,"target_id": string,"target_type": string,"target_user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"details"?: string | null,"handled_at"?: string | null,"handled_by"?: string | null,"id"?: string,"reason"?: string,"reporter_id"?: string | null,"status"?: string,"target_id"?: string,"target_type"?: string,"target_user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "reports_handled_by_fkey"
      columns: ["handled_by"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_handled_by_fkey"
      columns: ["handled_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_target_user_id_fkey"
      columns: ["target_user_id"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_target_user_id_fkey"
      columns: ["target_user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"session_matches": {
                  Row: {
                    "confirmed_by": string | null,"created_at": string,"id": string,"recorded_by": string,"resolved_at": string | null,"session_id": string | null,"status": string,"tournament_match_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "confirmed_by"?: string | null,"created_at"?: string,"id"?: string,"recorded_by": string,"resolved_at"?: string | null,"session_id"?: string | null,"status"?: string,"tournament_match_id"?: string | null
                  }
                  Update: {
                    "confirmed_by"?: string | null,"created_at"?: string,"id"?: string,"recorded_by"?: string,"resolved_at"?: string | null,"session_id"?: string | null,"status"?: string,"tournament_match_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "session_matches_confirmed_by_fkey"
      columns: ["confirmed_by"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "session_matches_confirmed_by_fkey"
      columns: ["confirmed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "session_matches_recorded_by_fkey"
      columns: ["recorded_by"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "session_matches_recorded_by_fkey"
      columns: ["recorded_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "session_matches_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "play_sessions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "session_matches_tournament_match_id_fkey"
      columns: ["tournament_match_id"]
isOneToOne: true
      referencedRelation: "tournament_matches"
      referencedColumns: ["id"]
    }
                  ]
                },"session_participants": {
                  Row: {
                    "created_at": string,"session_id": string,"status": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"session_id": string,"status": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"session_id"?: string,"status"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "session_participants_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "play_sessions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "session_participants_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "session_participants_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"session_reminders_sent": {
                  Row: {
                    "kind": string,"sent_at": string,"session_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "kind": string,"sent_at"?: string,"session_id": string
                  }
                  Update: {
                    "kind"?: string,"sent_at"?: string,"session_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "session_reminders_sent_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "play_sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"tournament_entries": {
                  Row: {
                    "created_at": string,"decided_at": string | null,"group_no": number | null,"id": string,"player1_id": string,"player2_id": string | null,"seed": number | null,"status": string,"tournament_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"decided_at"?: string | null,"group_no"?: number | null,"id"?: string,"player1_id": string,"player2_id"?: string | null,"seed"?: number | null,"status": string,"tournament_id": string
                  }
                  Update: {
                    "created_at"?: string,"decided_at"?: string | null,"group_no"?: number | null,"id"?: string,"player1_id"?: string,"player2_id"?: string | null,"seed"?: number | null,"status"?: string,"tournament_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tournament_entries_player1_id_fkey"
      columns: ["player1_id"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_entries_player1_id_fkey"
      columns: ["player1_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_entries_player2_id_fkey"
      columns: ["player2_id"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_entries_player2_id_fkey"
      columns: ["player2_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_entries_tournament_id_fkey"
      columns: ["tournament_id"]
isOneToOne: false
      referencedRelation: "tournaments"
      referencedColumns: ["id"]
    }
                  ]
                },"tournament_match_games": {
                  Row: {
                    "game_no": number,"match_id": string,"score_a": number,"score_b": number
                  }
                  ComputedFields: never
                  Insert: {
                    "game_no": number,"match_id": string,"score_a": number,"score_b": number
                  }
                  Update: {
                    "game_no"?: number,"match_id"?: string,"score_a"?: number,"score_b"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "tournament_match_games_match_id_fkey"
      columns: ["match_id"]
isOneToOne: false
      referencedRelation: "tournament_matches"
      referencedColumns: ["id"]
    }
                  ]
                },"tournament_matches": {
                  Row: {
                    "confirmed_at": string | null,"court_label": string | null,"created_at": string,"entered_by": string | null,"entry_a": string | null,"entry_b": string | null,"group_no": number | null,"id": string,"match_no": number,"next_match_id": string | null,"next_slot": string | null,"round": number,"scheduled_at": string | null,"src_a": Json | null,"src_b": Json | null,"stage": string,"status": string,"tournament_id": string,"winner_entry_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "confirmed_at"?: string | null,"court_label"?: string | null,"created_at"?: string,"entered_by"?: string | null,"entry_a"?: string | null,"entry_b"?: string | null,"group_no"?: number | null,"id"?: string,"match_no": number,"next_match_id"?: string | null,"next_slot"?: string | null,"round": number,"scheduled_at"?: string | null,"src_a"?: Json | null,"src_b"?: Json | null,"stage": string,"status"?: string,"tournament_id": string,"winner_entry_id"?: string | null
                  }
                  Update: {
                    "confirmed_at"?: string | null,"court_label"?: string | null,"created_at"?: string,"entered_by"?: string | null,"entry_a"?: string | null,"entry_b"?: string | null,"group_no"?: number | null,"id"?: string,"match_no"?: number,"next_match_id"?: string | null,"next_slot"?: string | null,"round"?: number,"scheduled_at"?: string | null,"src_a"?: Json | null,"src_b"?: Json | null,"stage"?: string,"status"?: string,"tournament_id"?: string,"winner_entry_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "tournament_matches_entered_by_fkey"
      columns: ["entered_by"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_matches_entered_by_fkey"
      columns: ["entered_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_matches_entry_a_fkey"
      columns: ["entry_a"]
isOneToOne: false
      referencedRelation: "tournament_entries"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_matches_entry_b_fkey"
      columns: ["entry_b"]
isOneToOne: false
      referencedRelation: "tournament_entries"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_matches_next_match_id_fkey"
      columns: ["next_match_id"]
isOneToOne: false
      referencedRelation: "tournament_matches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_matches_tournament_id_fkey"
      columns: ["tournament_id"]
isOneToOne: false
      referencedRelation: "tournaments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournament_matches_winner_entry_id_fkey"
      columns: ["winner_entry_id"]
isOneToOne: false
      referencedRelation: "tournament_entries"
      referencedColumns: ["id"]
    }
                  ]
                },"tournaments": {
                  Row: {
                    "advance_per_group": number,"bracket_type": string,"champion_entry_id": string | null,"court_id": string | null,"created_at": string,"description": string | null,"district_code": string,"ends_on": string,"format": string,"id": string,"level_max": number,"level_min": number,"max_entries": number,"name": string,"organiser_club_id": string | null,"organiser_id": string,"province_code": string,"starts_on": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "advance_per_group"?: number,"bracket_type"?: string,"champion_entry_id"?: string | null,"court_id"?: string | null,"created_at"?: string,"description"?: string | null,"district_code": string,"ends_on": string,"format": string,"id"?: string,"level_max"?: number,"level_min"?: number,"max_entries": number,"name": string,"organiser_club_id"?: string | null,"organiser_id": string,"province_code": string,"starts_on": string,"status"?: string
                  }
                  Update: {
                    "advance_per_group"?: number,"bracket_type"?: string,"champion_entry_id"?: string | null,"court_id"?: string | null,"created_at"?: string,"description"?: string | null,"district_code"?: string,"ends_on"?: string,"format"?: string,"id"?: string,"level_max"?: number,"level_min"?: number,"max_entries"?: number,"name"?: string,"organiser_club_id"?: string | null,"organiser_id"?: string,"province_code"?: string,"starts_on"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tournaments_champion_fk"
      columns: ["champion_entry_id"]
isOneToOne: false
      referencedRelation: "tournament_entries"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournaments_court_id_fkey"
      columns: ["court_id"]
isOneToOne: false
      referencedRelation: "courts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournaments_organiser_club_id_fkey"
      columns: ["organiser_club_id"]
isOneToOne: false
      referencedRelation: "clubs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournaments_organiser_id_fkey"
      columns: ["organiser_id"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournaments_organiser_id_fkey"
      columns: ["organiser_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tournaments_province_code_district_code_fkey"
      columns: ["province_code","district_code"]
isOneToOne: false
      referencedRelation: "regions"
      referencedColumns: ["province_code","district_code"]
    }
                  ]
                },"user_blocks": {
                  Row: {
                    "blocked_id": string,"blocker_id": string,"created_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "blocked_id": string,"blocker_id": string,"created_at"?: string
                  }
                  Update: {
                    "blocked_id"?: string,"blocker_id"?: string,"created_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_blocks_blocked_id_fkey"
      columns: ["blocked_id"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_blocks_blocked_id_fkey"
      columns: ["blocked_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_blocks_blocker_id_fkey"
      columns: ["blocker_id"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_blocks_blocker_id_fkey"
      columns: ["blocker_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"user_follows": {
                  Row: {
                    "created_at": string,"followee_id": string,"follower_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"followee_id": string,"follower_id": string
                  }
                  Update: {
                    "created_at"?: string,"followee_id"?: string,"follower_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_follows_followee_id_fkey"
      columns: ["followee_id"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_follows_followee_id_fkey"
      columns: ["followee_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_follows_follower_id_fkey"
      columns: ["follower_id"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_follows_follower_id_fkey"
      columns: ["follower_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "player_profiles": {
                  Row: {
                    "avatar_path": string | null,"bio": string | null,"display_name": string | null,"district_code": string | null,"follower_count": number | null,"following_count": number | null,"handedness": string | null,"id": string,"is_following": boolean | null,"is_self": boolean | null,"play_style": string | null,"province_code": string | null,"show_district": boolean | null,"skill_level": number | null,"visibility": string
                  }
                  ComputedFields: never
                  Insert: {
                           "avatar_path"?: string | null,"bio"?: string | null,"display_name"?: string | null,"district_code"?: never,"follower_count"?: never,"following_count"?: never,"handedness"?: string | null,"id"?: string | null,"is_following"?: never,"is_self"?: never,"play_style"?: string | null,"province_code"?: string | null,"show_district"?: never,"skill_level"?: number | null,"visibility"?: string | null
                         }
                        Update: {
                           "avatar_path"?: string | null,"bio"?: string | null,"display_name"?: string | null,"district_code"?: never,"follower_count"?: never,"following_count"?: never,"handedness"?: string | null,"id"?: string | null,"is_following"?: never,"is_self"?: never,"play_style"?: string | null,"province_code"?: string | null,"show_district"?: never,"skill_level"?: number | null,"visibility"?: string | null
                         }
                        Relationships: [
                    
                  ]
                },"rating_input_matches": {
                  Row: {
                    "confirmed_at": string | null,"games_lost": number | null,"games_won": number | null,"match_id": string,"session_id": string | null,"side": string,"tournament_match_id": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "match_players_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "player_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_players_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "session_matches_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "play_sessions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "session_matches_tournament_match_id_fkey"
      columns: ["tournament_match_id"]
isOneToOne: true
      referencedRelation: "tournament_matches"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "apply_payment_event":
{ Args: { "p_event": string,"p_event_id": string,"p_payload"?: Json,"p_provider_ref": string }; Returns: string
                           },
"assert_active_user":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"assert_court_owner":
{ Args: { "p_court": string }; Returns: string
                           },
"book_court":
{ Args: { "p_end": string,"p_start": string,"p_unit": string }; Returns: string
                           },
"booking_err":
{ Args: { "p_code": string }; Returns: undefined
                           },
"booking_notify":
{ Args: { "p_actor": string,"p_booking": string,"p_event": string,"p_to": string }; Returns: undefined
                           },
"booking_payment_info":
{ Args: { "p_booking": string }; Returns: {
              "account_name": string,"account_no": string,"amount_vnd": number,"bank_bin": string,"memo": string
            }[]
                           },
"can_manage_session":
{ Args: { "p_session": string }; Returns: boolean
                           },
"can_manage_tournament":
{ Args: { "p_tournament": string }; Returns: boolean
                           },
"can_read_conversation":
{ Args: { "p_conversation": string }; Returns: boolean
                           },
"can_view_session":
{ Args: { "p_session": string }; Returns: boolean
                           },
"can_view_tournament":
{ Args: { "p_tournament": string }; Returns: boolean
                           },
"cancel_booking":
{ Args: { "p_booking": string }; Returns: undefined
                           },
"cancel_session":
{ Args: { "p_session": string }; Returns: undefined
                           },
"chat_media_conversation":
{ Args: { "p_name": string }; Returns: string
                           },
"clear_home_location":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"confirm_booking":
{ Args: { "p_booking": string,"p_method": string }; Returns: undefined
                           },
"content_flag_hits":
{ Args: { "p_text": string }; Returns: (string)[]
                           },
"content_norm":
{ Args: { "p_strict"?: boolean,"p_text": string }; Returns: string
                           },
"court_availability":
{ Args: { "p_court": string,"p_day": string }; Returns: {
              "price_vnd": number,"slot_end": string,"slot_start": string,"state": string,"unit_id": string,"unit_name": string
            }[]
                           },
"create_club":
{ Args: { "p_description": string,"p_district_code": string,"p_join_policy"?: string,"p_name": string,"p_province_code": string }; Returns: string
                           },
"create_notification":
{ Args: { "p_actor_id"?: string,"p_data"?: Json,"p_type": string,"p_user_id": string }; Returns: string
                           },
"create_session":
{ Args: { "p_cancel_cutoff_minutes"?: number,"p_club"?: string,"p_court": string,"p_ends_at": string,"p_max_level"?: number,"p_max_slots": number,"p_min_level"?: number,"p_notes"?: string,"p_starts_at": string,"p_title"?: string,"p_total_cost_vnd"?: number,"p_visibility"?: string }; Returns: string
                           },
"create_tournament":
{ Args: { "p_advance"?: number,"p_bracket": string,"p_club": string,"p_court": string,"p_description": string,"p_district": string,"p_ends_on": string,"p_format": string,"p_level_max": number,"p_level_min": number,"p_max_entries": number,"p_name": string,"p_province": string,"p_starts_on": string }; Returns: string
                           },
"delete_match":
{ Args: { "p_match": string }; Returns: undefined
                           },
"enter_tournament_score":
{ Args: { "p_games": Json,"p_match": string }; Returns: undefined
                           },
"feed_posts":
{ Args: { "p_before_at"?: string,"p_before_id"?: string,"p_limit"?: number,"p_tab": string }; Returns: {
              "author_avatar": string,"author_id": string,"author_name": string,"body": string,"comment_count": number,"created_at": string,"id": string,"images": (string)[],"like_count": number,"liked_by_me": boolean,"province_code": string,"updated_at": string
            }[]
                           },
"finalize_tournament_match":
{ Args: { "p_confirmer": string,"p_match": string }; Returns: undefined
                           },
"find_duplicate_courts":
{ Args: { "except_id"?: string,"p_lat": number,"p_lng": number,"p_name": string }; Returns: {
              "address": string,
"booking_enabled": boolean,
"cancel_cutoff_hours": number,
"court_count": number,
"created_at": string,
"created_by": string | null,
"district_code": string,
"id": string,
"is_sample": boolean,
"lat": number,
"lng": number,
"location": unknown,
"name": string,
"opening_hours": NonNullable<Json>,
"owner_id": string | null,
"phone": string | null,
"photos": (string)[],
"price_max_vnd": number | null,
"price_min_vnd": number | null,
"province_code": string,
"rating_avg": number | null,
"rating_count": number,
"slot_minutes": number,
"status": string,
"updated_at": string,
"zalo": string | null
            }[]
                          SetofOptions: {
        from: "*"
        to: "courts"
        isOneToOne: false
        isSetofReturn: true
      } },
"generate_tournament_bracket":
{ Args: { "p_plan": Json,"p_tournament": string }; Returns: undefined
                           },
"get_checkout":
{ Args: { "p_payment": string }; Returns: {
              "amount_vnd": number,"booking_id": string,"booking_status": string,"booking_total_vnd": number,"court_name": string,"ends_at": string,"payment_id": string,"provider_ref": string,"refund_amount_vnd": number,"starts_at": string,"status": string,"type": string,"unit_name": string
            }[]
                           },
"get_my_discoverable":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"glicko2_update":
{ Args: { "p_opp_rating": (number)[],"p_opp_rd": (number)[],"p_rating": number,"p_rd": number,"p_score": (number)[],"p_tau"?: number,"p_vol": number }; Returns: {
              "new_rating": number,"new_rd": number,"new_vol": number
            }[]
                           },
"has_home_location":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_blocked_between":
{ Args: { "a": string,"b": string }; Returns: boolean
                           },
"is_club_admin":
{ Args: { "p_club": string }; Returns: boolean
                           },
"is_club_member":
{ Args: { "p_club": string }; Returns: boolean
                           },
"is_conversation_member":
{ Args: { "p_conversation": string }; Returns: boolean
                           },
"is_entry_player":
{ Args: { "p_entry": string }; Returns: boolean
                           },
"is_moderator":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_user_banned":
{ Args: { "p_user_id": string }; Returns: boolean
                           },
"join_club":
{ Args: { "p_club": string }; Returns: string
                           },
"join_session":
{ Args: { "p_session": string }; Returns: string
                           },
"leave_club":
{ Args: { "p_club": string }; Returns: undefined
                           },
"leave_session":
{ Args: { "p_session": string }; Returns: undefined
                           },
"list_clubs":
{ Args: { "p_district"?: string,"p_limit"?: number,"p_mine"?: boolean,"p_offset"?: number,"p_province"?: string,"p_query"?: string }; Returns: {
              "description": string,"district_code": string,"id": string,"join_policy": string,"member_count": number,"my_role": string,"my_status": string,"name": string,"province_code": string
            }[]
                           },
"list_conversations":
{ Args: Record<PropertyKey, never>; Returns: {
              "blocked": boolean,"id": string,"last_at": string,"last_body": string,"last_has_image": boolean,"last_sender": string,"other_avatar": string,"other_id": string,"other_name": string,"other_read_seq": number,"unread_count": number
            }[]
                           },
"list_sessions":
{ Args: { "p_club"?: string,"p_from"?: string,"p_limit"?: number,"p_mine"?: boolean,"p_offset"?: number,"p_session"?: string }; Returns: {
              "can_manage": boolean,"cancel_cutoff_minutes": number,"club_id": string,"club_name": string,"cost_if_full_vnd": number,"cost_per_person_vnd": number,"court_id": string,"court_name": string,"ends_at": string,"host_id": string,"host_name": string,"id": string,"joined_count": number,"max_level": number,"max_slots": number,"min_level": number,"my_status": string,"notes": string,"starts_at": string,"status": string,"title": string,"total_cost_vnd": number,"visibility": string,"waitlist_count": number
            }[]
                           },
"list_tournaments":
{ Args: { "p_district"?: string,"p_format"?: string,"p_limit"?: number,"p_mine"?: boolean,"p_offset"?: number,"p_province"?: string,"p_status"?: string }; Returns: {
              "bracket_type": string,"court_id": string,"court_name": string,"district_code": string,"ends_on": string,"entry_count": number,"format": string,"id": string,"level_max": number,"level_min": number,"max_entries": number,"my_entry_status": string,"name": string,"organiser_id": string,"organiser_name": string,"province_code": string,"starts_on": string,"status": string
            }[]
                           },
"local_isodow":
{ Args: { "p_ts": string }; Returns: number
                           },
"local_minutes":
{ Args: { "p_ts": string }; Returns: number
                           },
"mark_conversation_read":
{ Args: { "p_conversation": string }; Returns: number
                           },
"mark_transferred":
{ Args: { "p_booking": string }; Returns: undefined
                           },
"moderate":
{ Args: { "p_action": string,"p_note"?: string,"p_report_id"?: string,"p_target_id"?: string,"p_target_type"?: string,"p_target_user_id"?: string }; Returns: string
                           },
"my_bookings":
{ Args: Record<PropertyKey, never>; Returns: {
              "cancel_cutoff_hours": number,"cancel_reason": string,"court_id": string,"court_name": string,"ends_at": string,"hold_expires_at": string,"id": string,"payment_method": string,"payment_status": string,"price_vnd": number,"starts_at": string,"status": string,"unit_name": string
            }[]
                           },
"my_province":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"notify_tournament_players":
{ Args: { "p_actor": string,"p_entries": (string)[],"p_event": string,"p_match"?: string,"p_tournament": string }; Returns: undefined
                           },
"open_tournament_registration":
{ Args: { "p_tournament": string }; Returns: undefined
                           },
"opening_window":
{ Args: { "p_court": string,"p_ts": string }; Returns: unknown
                           },
"owner_block_slot":
{ Args: { "p_end": string,"p_note"?: string,"p_start": string,"p_unit": string }; Returns: string
                           },
"owner_bookings":
{ Args: { "p_court": string,"p_from": string,"p_to": string }; Returns: {
              "court_unit_id": string,"display_name": string,"ends_at": string,"id": string,"note": string,"payment_method": string,"payment_status": string,"price_vnd": number,"starts_at": string,"status": string,"unit_name": string,"user_id": string
            }[]
                           },
"owner_cancel_booking":
{ Args: { "p_booking": string }; Returns: undefined
                           },
"owner_confirm_payment":
{ Args: { "p_booking": string }; Returns: undefined
                           },
"owner_mark_booking":
{ Args: { "p_booking": string,"p_status": string }; Returns: undefined
                           },
"owner_refund_payment":
{ Args: { "p_amount"?: number,"p_payment": string }; Returns: undefined
                           },
"owner_save_unit":
{ Args: { "p_active": boolean,"p_court": string,"p_name": string,"p_unit": string }; Returns: string
                           },
"owner_set_payment_account":
{ Args: { "p_account_name": string,"p_account_no": string,"p_bank_bin": string,"p_court": string }; Returns: undefined
                           },
"owner_set_price_rules":
{ Args: { "p_court": string,"p_rules": Json }; Returns: undefined
                           },
"owner_update_venue":
{ Args: { "p_booking_enabled": boolean,"p_court": string,"p_cutoff_hours": number,"p_opening_hours": Json,"p_slot_minutes": number }; Returns: undefined
                           },
"owns_court":
{ Args: { "p_court": string }; Returns: boolean
                           },
"payment_log":
{ Args: { "p_event_id"?: string,"p_outcome"?: string,"p_payload": Json,"p_payment": string,"p_type": string }; Returns: boolean
                           },
"payment_net":
{ Args: { "p_amount": number,"p_refund": number,"p_status": string }; Returns: number
                           },
"player_rated_matches":
{ Args: { "p_limit"?: number,"p_user": string }; Returns: {
              "delta": number,"discipline": string,"match_id": string,"opponent_names": (string)[],"partner_name": string,"played_at": string,"rating_after": number,"score": string,"won": boolean
            }[]
                           },
"player_rating_history":
{ Args: { "p_discipline": string,"p_limit"?: number,"p_user": string }; Returns: {
              "played_at": string,"rating": number
            }[]
                           },
"player_rating_summary":
{ Args: { "p_user": string }; Returns: {
              "city_rank": number,"city_total": number,"discipline": string,"is_provisional": boolean,"matches_played": number,"rating": number,"rd": number,"wins": number
            }[]
                           },
"promote_waitlist":
{ Args: { "p_session": string }; Returns: number
                           },
"purge_old_messages":
{ Args: { "p_days"?: number }; Returns: number
                           },
"rating_leaderboard":
{ Args: { "p_discipline": string,"p_level_max"?: number,"p_level_min"?: number,"p_limit"?: number,"p_offset"?: number,"p_province": string }; Returns: {
              "avatar_path": string,"display_name": string,"matches_played": number,"rank": number,"rating": number,"rd": number,"skill_level": number,"total_count": number,"user_id": string,"wins": number
            }[]
                           },
"rating_min_matches":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"recompute_ratings":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"reconciliation":
{ Args: { "p_court": string,"p_from": string,"p_to": string }; Returns: {
              "amount_vnd": number,"booking_id": string,"court_id": string,"court_name": string,"created_at": string,"net_vnd": number,"payment_id": string,"player_name": string,"refund_amount_vnd": number,"starts_at": string,"status": string,"type": string,"unit_name": string
            }[]
                           },
"reconciliation_summary":
{ Args: { "p_court": string,"p_from": string,"p_to": string }; Returns: {
              "amount_vnd": number,"court_id": string,"court_name": string,"net_vnd": number,"payments": number,"refunded_vnd": number,"status": string
            }[]
                           },
"record_match":
{ Args: { "p_games": Json,"p_session": string,"p_side_a": (string)[],"p_side_b": (string)[] }; Returns: string
                           },
"refresh_court_rating":
{ Args: { "p_court_id": string }; Returns: undefined
                           },
"refund_payment_internal":
{ Args: { "p_actor": string,"p_amount": number,"p_payment": string,"p_reason": string }; Returns: undefined
                           },
"register_tournament":
{ Args: { "p_partner"?: string,"p_tournament": string }; Returns: string
                           },
"release_expired_holds":
{ Args: { "p_unit"?: string }; Returns: number
                           },
"remove_club_member":
{ Args: { "p_club": string,"p_user": string }; Returns: undefined
                           },
"replace_tournament_games":
{ Args: { "p_games": Json,"p_match": string }; Returns: undefined
                           },
"report_conversation":
{ Args: { "p_conversation": string,"p_details"?: string,"p_reason": string }; Returns: string
                           },
"resolve_group_qualifiers":
{ Args: { "p_tournament": string }; Returns: undefined
                           },
"resolve_match":
{ Args: { "p_confirm": boolean,"p_match": string }; Returns: undefined
                           },
"resolve_tournament_dispute":
{ Args: { "p_games": Json,"p_match": string }; Returns: undefined
                           },
"respond_tournament_partner":
{ Args: { "p_accept": boolean,"p_entry": string }; Returns: undefined
                           },
"respond_tournament_score":
{ Args: { "p_confirm": boolean,"p_match": string }; Returns: undefined
                           },
"review_club_member":
{ Args: { "p_approve": boolean,"p_club": string,"p_user": string }; Returns: undefined
                           },
"review_court_submission":
{ Args: { "p_approve": boolean,"p_id": string,"p_reason"?: string }; Returns: string
                           },
"review_tournament_entry":
{ Args: { "p_approve": boolean,"p_entry": string }; Returns: undefined
                           },
"schedule_tournament_match":
{ Args: { "p_at": string,"p_court_label": string,"p_match": string }; Returns: undefined
                           },
"search_partners":
{ Args: { "p_from"?: string,"p_limit"?: number,"p_match_my_slots"?: boolean,"p_max_km"?: number,"p_max_level"?: number,"p_min_level"?: number,"p_offset"?: number,"p_play_style"?: string,"p_to"?: string,"p_weekday"?: number }; Returns: {
              "avatar_path": string,"display_name": string,"distance_km": number,"district_code": string,"id": string,"overlap_slots": number,"play_style": string,"province_code": string,"skill_level": number
            }[]
                           },
"send_message":
{ Args: { "p_body": string,"p_client_id": string,"p_conversation": string,"p_image_path": string }; Returns: {
              "body": string,
"client_id": string,
"conversation_id": string,
"created_at": string,
"id": string,
"image_path": string | null,
"sender_id": string,
"seq": number
            }
                          SetofOptions: {
        from: "*"
        to: "messages"
        isOneToOne: true
        isSetofReturn: false
      } },
"send_session_reminders":
{ Args: { "p_now"?: string }; Returns: number
                           },
"session_cost_per_person":
{ Args: { "p_people": number,"p_total": number }; Returns: number
                           },
"session_leave_for_club":
{ Args: { "p_club": string,"p_user": string }; Returns: undefined
                           },
"set_club_member_role":
{ Args: { "p_club": string,"p_role": string,"p_user": string }; Returns: undefined
                           },
"set_home_from_district":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"set_home_location":
{ Args: { "p_lat": number,"p_lng": number }; Returns: undefined
                           },
"set_post_like":
{ Args: { "p_liked": boolean,"p_post_id": string }; Returns: number
                           },
"settle_payment_on_cancel":
{ Args: { "p_actor": string,"p_booking": string,"p_reason": string }; Returns: undefined
                           },
"slot_price":
{ Args: { "p_court": string,"p_start": string }; Returns: number
                           },
"start_conversation":
{ Args: { "p_other": string }; Returns: string
                           },
"start_online_payment":
{ Args: { "p_booking": string,"p_idempotency_key": string,"p_payment_id": string,"p_type": string }; Returns: {
              "amount_vnd": number,
"booking_id": string,
"court_id": string,
"created_at": string,
"id": string,
"idempotency_key": string,
"provider": string,
"provider_ref": string,
"refund_amount_vnd": number,
"refund_reason": string | null,
"refunded_at": string | null,
"status": string,
"succeeded_at": string | null,
"type": string,
"updated_at": string,
"user_id": string
            }
                          SetofOptions: {
        from: "*"
        to: "payments"
        isOneToOne: true
        isSetofReturn: false
      } },
"storage_objects_of":
{ Args: { "p_user_id": string }; Returns: {
              "bucket_id": string,"name": string
            }[]
                           },
"tournament_group_standings":
{ Args: { "p_tournament": string }; Returns: {
              "entry_id": string,"game_diff": number,"group_no": number,"played": number,"point_diff": number,"rank": number,"wins": number
            }[]
                           },
"unread_message_total":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"update_tournament":
{ Args: { "p_court": string,"p_description": string,"p_ends_on": string,"p_max_entries": number,"p_name": string,"p_starts_on": string,"p_tournament": string }; Returns: undefined
                           },
"valid_badminton_game":
{ Args: { "a": number,"b": number }; Returns: boolean
                           },
"validate_tournament_games":
{ Args: { "p_games": Json }; Returns: undefined
                           },
"withdraw_tournament_entry":
{ Args: { "p_entry": string }; Returns: undefined
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
