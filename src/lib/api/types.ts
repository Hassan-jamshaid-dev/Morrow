export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string | null;
          avatar_id: string | null;
          timezone: string | null;
          onboarding_completed: boolean;
          academic_goals: string[] | null;
          wellbeing_goals: string[] | null;
          preferred_routine: string | null;
          notification_preferences: Json | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name?: string | null;
          avatar_id?: string | null;
          timezone?: string | null;
          onboarding_completed?: boolean;
          academic_goals?: string[] | null;
          wellbeing_goals?: string[] | null;
          preferred_routine?: string | null;
          notification_preferences?: Json | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          display_name?: string | null;
          avatar_id?: string | null;
          timezone?: string | null;
          onboarding_completed?: boolean;
          academic_goals?: string[] | null;
          wellbeing_goals?: string[] | null;
          preferred_routine?: string | null;
          notification_preferences?: Json | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      player_progress: {
        Row: {
          user_id: string;
          level: number;
          total_xp: number;
          coins: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          level?: number;
          total_xp?: number;
          coins?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          level?: number;
          total_xp?: number;
          coins?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      companion_profiles: {
        Row: {
          user_id: string;
          companion_id: string;
          companion_level: number;
          evolution_stage: string;
          equipped_outfit_id: string | null;
          equipped_background_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          companion_id?: string;
          companion_level?: number;
          evolution_stage?: string;
          equipped_outfit_id?: string | null;
          equipped_background_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          companion_id?: string;
          companion_level?: number;
          evolution_stage?: string;
          equipped_outfit_id?: string | null;
          equipped_background_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      subjects: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          color: string;
          archived: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          color?: string;
          archived?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          color?: string;
          archived?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      tasks: {
        Row: {
          id: string;
          user_id: string;
          subject_id: string | null;
          title: string;
          notes: string | null;
          due_at: string | null;
          priority: "low" | "medium" | "high";
          status: "open" | "completed" | "cancelled";
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          subject_id?: string | null;
          title: string;
          notes?: string | null;
          due_at?: string | null;
          priority?: "low" | "medium" | "high";
          status?: "open" | "completed" | "cancelled";
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          subject_id?: string | null;
          title?: string;
          notes?: string | null;
          due_at?: string | null;
          priority?: "low" | "medium" | "high";
          status?: "open" | "completed" | "cancelled";
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      task_subtasks: {
        Row: {
          id: string;
          task_id: string;
          user_id: string;
          title: string;
          is_completed: boolean;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          task_id: string;
          user_id: string;
          title: string;
          is_completed?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          task_id?: string;
          user_id?: string;
          title?: string;
          is_completed?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      transactions: {
        Row: {
          id: string;
          user_id: string;
          activity_type: string;
          activity_id: string | null;
          xp_delta: number;
          coin_delta: number;
          idempotency_key: string;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          activity_type: string;
          activity_id?: string | null;
          xp_delta?: number;
          coin_delta?: number;
          idempotency_key: string;
          metadata?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          activity_type?: string;
          activity_id?: string | null;
          xp_delta?: number;
          coin_delta?: number;
          idempotency_key?: string;
          metadata?: Json;
          created_at?: string;
        };
        Relationships: [];
      };
      habits: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          category: string;
          frequency: "daily" | "weekdays" | "weekly" | "custom";
          schedule_days: number[];
          difficulty: "easy" | "medium" | "hard";
          reminder_time: string | null;
          is_paused: boolean;
          archived: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          category?: string;
          frequency?: "daily" | "weekdays" | "weekly" | "custom";
          schedule_days?: number[];
          difficulty?: "easy" | "medium" | "hard";
          reminder_time?: string | null;
          is_paused?: boolean;
          archived?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          category?: string;
          frequency?: "daily" | "weekdays" | "weekly" | "custom";
          schedule_days?: number[];
          difficulty?: "easy" | "medium" | "hard";
          reminder_time?: string | null;
          is_paused?: boolean;
          archived?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      habit_completions: {
        Row: {
          id: string;
          habit_id: string;
          user_id: string;
          completion_date: string;
          idempotency_key: string;
          xp_awarded: number;
          coins_awarded: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          habit_id: string;
          user_id: string;
          completion_date: string;
          idempotency_key: string;
          xp_awarded?: number;
          coins_awarded?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          habit_id?: string;
          user_id?: string;
          completion_date?: string;
          idempotency_key?: string;
          xp_awarded?: number;
          coins_awarded?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      focus_sessions: {
        Row: {
          id: string;
          user_id: string;
          subject_id: string | null;
          status: "active" | "paused" | "completed" | "cancelled";
          planned_seconds: number;
          started_at: string;
          paused_at: string | null;
          accumulated_pause_seconds: number;
          ended_at: string | null;
          elapsed_seconds: number | null;
          xp_awarded: number;
          coins_awarded: number;
          idempotency_key: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          subject_id?: string | null;
          status?: "active" | "paused" | "completed" | "cancelled";
          planned_seconds: number;
          started_at?: string;
          paused_at?: string | null;
          accumulated_pause_seconds?: number;
          ended_at?: string | null;
          elapsed_seconds?: number | null;
          xp_awarded?: number;
          coins_awarded?: number;
          idempotency_key?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          subject_id?: string | null;
          status?: "active" | "paused" | "completed" | "cancelled";
          planned_seconds?: number;
          started_at?: string;
          paused_at?: string | null;
          accumulated_pause_seconds?: number;
          ended_at?: string | null;
          elapsed_seconds?: number | null;
          xp_awarded?: number;
          coins_awarded?: number;
          idempotency_key?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      skills: {
        Row: {
          user_id: string;
          skill_type: "knowledge" | "focus" | "balance" | "personal_growth";
          xp: number;
          level: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          skill_type: "knowledge" | "focus" | "balance" | "personal_growth";
          xp?: number;
          level?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          skill_type?: "knowledge" | "focus" | "balance" | "personal_growth";
          xp?: number;
          level?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      shop_items: {
        Row: {
          id: string;
          name: string;
          description: string;
          category: "featured" | "outfit" | "accessory" | "environment";
          equip_slot: "outfit" | "accessory" | "background";
          price_coins: number;
          is_available: boolean;
          sort_order: number;
          accent_color: string;
          event_id: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          name: string;
          description?: string;
          category: "featured" | "outfit" | "accessory" | "environment";
          equip_slot: "outfit" | "accessory" | "background";
          price_coins: number;
          is_available?: boolean;
          sort_order?: number;
          accent_color?: string;
          event_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          description?: string;
          category?: "featured" | "outfit" | "accessory" | "environment";
          equip_slot?: "outfit" | "accessory" | "background";
          price_coins?: number;
          is_available?: boolean;
          sort_order?: number;
          accent_color?: string;
          event_id?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      inventory: {
        Row: {
          user_id: string;
          item_id: string;
          acquired_at: string;
        };
        Insert: {
          user_id: string;
          item_id: string;
          acquired_at?: string;
        };
        Update: {
          user_id?: string;
          item_id?: string;
          acquired_at?: string;
        };
        Relationships: [];
      };
      wellbeing_entries: {
        Row: {
          id: string;
          user_id: string;
          mood:
            | "great"
            | "good"
            | "okay"
            | "overwhelmed"
            | "not_doing_well";
          reflection: string | null;
          skipped: boolean;
          entry_date: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          mood:
            | "great"
            | "good"
            | "okay"
            | "overwhelmed"
            | "not_doing_well";
          reflection?: string | null;
          skipped?: boolean;
          entry_date?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          mood?:
            | "great"
            | "good"
            | "okay"
            | "overwhelmed"
            | "not_doing_well";
          reflection?: string | null;
          skipped?: boolean;
          entry_date?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      journal_entries: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          body: string;
          tags: string[];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title?: string;
          body?: string;
          tags?: string[];
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          body?: string;
          tags?: string[];
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      conversations: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          archived: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title?: string;
          archived?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          archived?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      messages: {
        Row: {
          id: string;
          conversation_id: string;
          user_id: string;
          role: "user" | "assistant";
          content: string;
          safety_flagged: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          conversation_id: string;
          user_id: string;
          role: "user" | "assistant";
          content: string;
          safety_flagged?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          conversation_id?: string;
          user_id?: string;
          role?: "user" | "assistant";
          content?: string;
          safety_flagged?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      companion_memories: {
        Row: {
          id: string;
          user_id: string;
          content: string;
          user_approved: boolean;
          source_message_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          content: string;
          user_approved?: boolean;
          source_message_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          content?: string;
          user_approved?: boolean;
          source_message_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      companion_chat_rate_limits: {
        Row: {
          user_id: string;
          window_started_at: string;
          request_count: number;
        };
        Insert: {
          user_id: string;
          window_started_at?: string;
          request_count?: number;
        };
        Update: {
          user_id?: string;
          window_started_at?: string;
          request_count?: number;
        };
        Relationships: [];
      };
      achievements: {
        Row: {
          id: string;
          title: string;
          description: string;
          category:
            | "habits"
            | "focus"
            | "exploration"
            | "companion"
            | "shop"
            | "general";
          rule_type:
            | "habit_completions"
            | "focus_completions"
            | "level_reached"
            | "location_unlocked"
            | "shop_purchases"
            | "challenge_completions";
          rule_target: number;
          xp_reward: number;
          coin_reward: number;
          sort_order: number;
          accent_color: string;
          created_at: string;
        };
        Insert: {
          id: string;
          title: string;
          description?: string;
          category?:
            | "habits"
            | "focus"
            | "exploration"
            | "companion"
            | "shop"
            | "general";
          rule_type:
            | "habit_completions"
            | "focus_completions"
            | "level_reached"
            | "location_unlocked"
            | "shop_purchases"
            | "challenge_completions";
          rule_target: number;
          xp_reward?: number;
          coin_reward?: number;
          sort_order?: number;
          accent_color?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          description?: string;
          category?:
            | "habits"
            | "focus"
            | "exploration"
            | "companion"
            | "shop"
            | "general";
          rule_type?:
            | "habit_completions"
            | "focus_completions"
            | "level_reached"
            | "location_unlocked"
            | "shop_purchases"
            | "challenge_completions";
          rule_target?: number;
          xp_reward?: number;
          coin_reward?: number;
          sort_order?: number;
          accent_color?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      user_achievements: {
        Row: {
          user_id: string;
          achievement_id: string;
          progress: number;
          unlocked_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          achievement_id: string;
          progress?: number;
          unlocked_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          achievement_id?: string;
          progress?: number;
          unlocked_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      worlds: {
        Row: {
          id: string;
          name: string;
          description: string;
          unlock_level: number;
          sort_order: number;
          accent_color: string;
          created_at: string;
        };
        Insert: {
          id: string;
          name: string;
          description?: string;
          unlock_level: number;
          sort_order?: number;
          accent_color?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          description?: string;
          unlock_level?: number;
          sort_order?: number;
          accent_color?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      locations: {
        Row: {
          id: string;
          world_id: string;
          name: string;
          description: string;
          unlock_level: number;
          sort_order: number;
          accent_color: string;
          environment_key: string;
          created_at: string;
        };
        Insert: {
          id: string;
          world_id: string;
          name: string;
          description?: string;
          unlock_level: number;
          sort_order?: number;
          accent_color?: string;
          environment_key?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          world_id?: string;
          name?: string;
          description?: string;
          unlock_level?: number;
          sort_order?: number;
          accent_color?: string;
          environment_key?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      user_world_unlocks: {
        Row: {
          user_id: string;
          world_id: string;
          unlocked_at: string;
        };
        Insert: {
          user_id: string;
          world_id: string;
          unlocked_at?: string;
        };
        Update: {
          user_id?: string;
          world_id?: string;
          unlocked_at?: string;
        };
        Relationships: [];
      };
      user_location_unlocks: {
        Row: {
          user_id: string;
          location_id: string;
          unlocked_at: string;
        };
        Insert: {
          user_id: string;
          location_id: string;
          unlocked_at?: string;
        };
        Update: {
          user_id?: string;
          location_id?: string;
          unlocked_at?: string;
        };
        Relationships: [];
      };
      user_world_state: {
        Row: {
          user_id: string;
          current_world_id: string;
          current_location_id: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          current_world_id: string;
          current_location_id: string;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          current_world_id?: string;
          current_location_id?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      home_placements: {
        Row: {
          id: string;
          user_id: string;
          location_id: string;
          item_id: string;
          slot: "decor" | "accent" | "floor";
          position_x: number;
          position_y: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          location_id: string;
          item_id: string;
          slot?: "decor" | "accent" | "floor";
          position_x?: number;
          position_y?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          location_id?: string;
          item_id?: string;
          slot?: "decor" | "accent" | "floor";
          position_x?: number;
          position_y?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      challenges: {
        Row: {
          id: string;
          title: string;
          description: string;
          cadence: "daily" | "weekly" | "long_term";
          metric: "habit_completions" | "focus_completions";
          target_count: number;
          xp_reward: number;
          coin_reward: number;
          is_active: boolean;
          sort_order: number;
          accent_color: string;
          created_at: string;
        };
        Insert: {
          id: string;
          title: string;
          description?: string;
          cadence: "daily" | "weekly" | "long_term";
          metric: "habit_completions" | "focus_completions";
          target_count: number;
          xp_reward?: number;
          coin_reward?: number;
          is_active?: boolean;
          sort_order?: number;
          accent_color?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          description?: string;
          cadence?: "daily" | "weekly" | "long_term";
          metric?: "habit_completions" | "focus_completions";
          target_count?: number;
          xp_reward?: number;
          coin_reward?: number;
          is_active?: boolean;
          sort_order?: number;
          accent_color?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      user_challenge_progress: {
        Row: {
          user_id: string;
          challenge_id: string;
          period_key: string;
          progress: number;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          challenge_id: string;
          period_key: string;
          progress?: number;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          challenge_id?: string;
          period_key?: string;
          progress?: number;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      goals: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          description: string;
          cadence: "daily" | "weekly" | "monthly";
          target_count: number;
          reminder_enabled: boolean;
          reminder_time: string | null;
          archived: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          description?: string;
          cadence: "daily" | "weekly" | "monthly";
          target_count?: number;
          reminder_enabled?: boolean;
          reminder_time?: string | null;
          archived?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          description?: string;
          cadence?: "daily" | "weekly" | "monthly";
          target_count?: number;
          reminder_enabled?: boolean;
          reminder_time?: string | null;
          archived?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      goal_completions: {
        Row: {
          id: string;
          goal_id: string;
          user_id: string;
          period_key: string;
          progress: number;
          completed: boolean;
          xp_awarded: number;
          coins_awarded: number;
          idempotency_key: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          goal_id: string;
          user_id: string;
          period_key: string;
          progress?: number;
          completed?: boolean;
          xp_awarded?: number;
          coins_awarded?: number;
          idempotency_key: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          goal_id?: string;
          user_id?: string;
          period_key?: string;
          progress?: number;
          completed?: boolean;
          xp_awarded?: number;
          coins_awarded?: number;
          idempotency_key?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      companion_characters: {
        Row: {
          id: string;
          name: string;
          tagline: string;
          accent_color: string;
          emoji: string;
          unlock_level: number;
          sort_order: number;
          is_available: boolean;
        };
        Insert: {
          id: string;
          name: string;
          tagline?: string;
          accent_color?: string;
          emoji?: string;
          unlock_level?: number;
          sort_order?: number;
          is_available?: boolean;
        };
        Update: {
          id?: string;
          name?: string;
          tagline?: string;
          accent_color?: string;
          emoji?: string;
          unlock_level?: number;
          sort_order?: number;
          is_available?: boolean;
        };
        Relationships: [];
      };
      seasonal_events: {
        Row: {
          id: string;
          name: string;
          description: string;
          banner_copy: string;
          starts_at: string;
          ends_at: string;
          accent_color: string;
          is_active: boolean;
        };
        Insert: {
          id: string;
          name: string;
          description?: string;
          banner_copy?: string;
          starts_at: string;
          ends_at: string;
          accent_color?: string;
          is_active?: boolean;
        };
        Update: {
          id?: string;
          name?: string;
          description?: string;
          banner_copy?: string;
          starts_at?: string;
          ends_at?: string;
          accent_color?: string;
          is_active?: boolean;
        };
        Relationships: [];
      };
      event_challenges: {
        Row: {
          id: string;
          event_id: string;
          title: string;
          description: string;
          target_count: number;
          xp_reward: number;
          coin_reward: number;
          cosmetic_item_id: string | null;
          sort_order: number;
        };
        Insert: {
          id: string;
          event_id: string;
          title: string;
          description?: string;
          target_count?: number;
          xp_reward?: number;
          coin_reward?: number;
          cosmetic_item_id?: string | null;
          sort_order?: number;
        };
        Update: {
          id?: string;
          event_id?: string;
          title?: string;
          description?: string;
          target_count?: number;
          xp_reward?: number;
          coin_reward?: number;
          cosmetic_item_id?: string | null;
          sort_order?: number;
        };
        Relationships: [];
      };
      user_event_progress: {
        Row: {
          user_id: string;
          challenge_id: string;
          progress: number;
          completed_at: string | null;
          reward_claimed: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          challenge_id: string;
          progress?: number;
          completed_at?: string | null;
          reward_claimed?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          challenge_id?: string;
          progress?: number;
          completed_at?: string | null;
          reward_claimed?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      study_groups: {
        Row: {
          id: string;
          name: string;
          invite_code: string;
          created_by: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          invite_code: string;
          created_by: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          invite_code?: string;
          created_by?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      study_group_members: {
        Row: {
          group_id: string;
          user_id: string;
          display_name: string;
          role: "owner" | "member";
          joined_at: string;
        };
        Insert: {
          group_id: string;
          user_id: string;
          display_name?: string;
          role?: "owner" | "member";
          joined_at?: string;
        };
        Update: {
          group_id?: string;
          user_id?: string;
          display_name?: string;
          role?: "owner" | "member";
          joined_at?: string;
        };
        Relationships: [];
      };
      study_group_tasks: {
        Row: {
          id: string;
          group_id: string;
          created_by: string;
          title: string;
          due_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          group_id: string;
          created_by: string;
          title: string;
          due_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          group_id?: string;
          created_by?: string;
          title?: string;
          due_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      complete_onboarding: {
        Args: {
          p_display_name: string;
          p_academic_goals: string[];
          p_wellbeing_goals: string[];
          p_preferred_routine: string;
          p_notification_preferences: Json;
          p_timezone?: string;
        };
        Returns: undefined;
      };
      award_activity_reward: {
        Args: {
          p_activity_type: string;
          p_activity_id: string;
          p_xp: number;
          p_coins: number;
          p_idempotency_key: string;
          p_metadata?: Json;
        };
        Returns: Json;
      };
      complete_habit: {
        Args: {
          p_habit_id: string;
          p_completion_date?: string;
          p_idempotency_key?: string;
        };
        Returns: Json;
      };
      start_focus_session: {
        Args: {
          p_planned_seconds: number;
          p_subject_id?: string;
          p_idempotency_key?: string;
        };
        Returns: Database["public"]["Tables"]["focus_sessions"]["Row"];
      };
      pause_focus_session: {
        Args: { p_session_id: string };
        Returns: Database["public"]["Tables"]["focus_sessions"]["Row"];
      };
      resume_focus_session: {
        Args: { p_session_id: string };
        Returns: Database["public"]["Tables"]["focus_sessions"]["Row"];
      };
      finish_focus_session: {
        Args: { p_session_id: string; p_idempotency_key?: string };
        Returns: Json;
      };
      cancel_focus_session: {
        Args: { p_session_id: string };
        Returns: Database["public"]["Tables"]["focus_sessions"]["Row"];
      };
      purchase_shop_item: {
        Args: { p_item_id: string };
        Returns: Json;
      };
      equip_item: {
        Args: { p_item_id: string };
        Returns: Database["public"]["Tables"]["companion_profiles"]["Row"];
      };
      unequip_slot: {
        Args: { p_slot: string };
        Returns: Database["public"]["Tables"]["companion_profiles"]["Row"];
      };
      create_companion_memory: {
        Args: { p_content: string };
        Returns: Database["public"]["Tables"]["companion_memories"]["Row"];
      };
      approve_companion_memory: {
        Args: { p_memory_id: string };
        Returns: Database["public"]["Tables"]["companion_memories"]["Row"];
      };
      delete_companion_memory: {
        Args: { p_memory_id: string };
        Returns: undefined;
      };
      set_current_location: {
        Args: { p_location_id: string };
        Returns: Database["public"]["Tables"]["user_world_state"]["Row"];
      };
      set_current_world: {
        Args: { p_world_id: string };
        Returns: Database["public"]["Tables"]["user_world_state"]["Row"];
      };
      complete_goal: {
        Args: { p_goal_id: string; p_idempotency_key?: string };
        Returns: Json;
      };
      goal_day_statuses: {
        Args: { p_month_start: string };
        Returns: { day: string; status: string }[];
      };
      export_own_data: {
        Args: Record<string, never>;
        Returns: Json;
      };
      delete_own_app_data: {
        Args: Record<string, never>;
        Returns: undefined;
      };
      list_unlocked_companions: {
        Args: Record<string, never>;
        Returns: Database["public"]["Tables"]["companion_characters"]["Row"][];
      };
      set_active_companion: {
        Args: { p_companion_id: string };
        Returns: Database["public"]["Tables"]["companion_profiles"]["Row"];
      };
      complete_event_challenge: {
        Args: { p_challenge_id: string; p_idempotency_key?: string };
        Returns: Json;
      };
      create_study_group: {
        Args: { p_name: string };
        Returns: Json;
      };
      join_study_group: {
        Args: { p_invite_code: string };
        Returns: Database["public"]["Tables"]["study_groups"]["Row"];
      };
      list_my_study_groups: {
        Args: Record<string, never>;
        Returns: Database["public"]["Tables"]["study_groups"]["Row"][];
      };
      approve_study_plan: {
        Args: { p_draft: Json };
        Returns: Json;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type PlayerProgress =
  Database["public"]["Tables"]["player_progress"]["Row"];
export type CompanionProfile =
  Database["public"]["Tables"]["companion_profiles"]["Row"];
export type Subject = Database["public"]["Tables"]["subjects"]["Row"];
export type Task = Database["public"]["Tables"]["tasks"]["Row"];
export type TaskSubtask = Database["public"]["Tables"]["task_subtasks"]["Row"];
export type Habit = Database["public"]["Tables"]["habits"]["Row"];
export type HabitCompletion =
  Database["public"]["Tables"]["habit_completions"]["Row"];
export type FocusSession =
  Database["public"]["Tables"]["focus_sessions"]["Row"];
export type Transaction = Database["public"]["Tables"]["transactions"]["Row"];
export type Skill = Database["public"]["Tables"]["skills"]["Row"];
export type ShopItem = Database["public"]["Tables"]["shop_items"]["Row"];
export type InventoryItem = Database["public"]["Tables"]["inventory"]["Row"];
export type WellbeingEntry =
  Database["public"]["Tables"]["wellbeing_entries"]["Row"];
export type JournalEntry =
  Database["public"]["Tables"]["journal_entries"]["Row"];
export type Conversation =
  Database["public"]["Tables"]["conversations"]["Row"];
export type Message = Database["public"]["Tables"]["messages"]["Row"];
export type CompanionMemory =
  Database["public"]["Tables"]["companion_memories"]["Row"];
export type Achievement = Database["public"]["Tables"]["achievements"]["Row"];
export type UserAchievement =
  Database["public"]["Tables"]["user_achievements"]["Row"];
export type World = Database["public"]["Tables"]["worlds"]["Row"];
export type Location = Database["public"]["Tables"]["locations"]["Row"];
export type UserWorldUnlock =
  Database["public"]["Tables"]["user_world_unlocks"]["Row"];
export type UserLocationUnlock =
  Database["public"]["Tables"]["user_location_unlocks"]["Row"];
export type UserWorldState =
  Database["public"]["Tables"]["user_world_state"]["Row"];
export type HomePlacement =
  Database["public"]["Tables"]["home_placements"]["Row"];
export type Challenge = Database["public"]["Tables"]["challenges"]["Row"];
export type UserChallengeProgress =
  Database["public"]["Tables"]["user_challenge_progress"]["Row"];
export type Goal = Database["public"]["Tables"]["goals"]["Row"];
export type GoalCompletion =
  Database["public"]["Tables"]["goal_completions"]["Row"];
export type CompanionCharacter =
  Database["public"]["Tables"]["companion_characters"]["Row"];
export type SeasonalEvent =
  Database["public"]["Tables"]["seasonal_events"]["Row"];
export type EventChallenge =
  Database["public"]["Tables"]["event_challenges"]["Row"];
export type UserEventProgress =
  Database["public"]["Tables"]["user_event_progress"]["Row"];
export type StudyGroup = Database["public"]["Tables"]["study_groups"]["Row"];
export type StudyGroupMember =
  Database["public"]["Tables"]["study_group_members"]["Row"];
export type StudyGroupTask =
  Database["public"]["Tables"]["study_group_tasks"]["Row"];
