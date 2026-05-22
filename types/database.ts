export type QuestType = "assignment" | "exam" | "reading" | "project" | "quiz";
export type QuestStatus = "locked" | "available" | "completed";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          avatar_url: string | null;
          current_level: number;
          total_xp: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name?: string;
          avatar_url?: string | null;
          current_level?: number;
          total_xp?: number;
        };
        Update: {
          full_name?: string;
          avatar_url?: string | null;
          current_level?: number;
          total_xp?: number;
        };
      };
      campaigns: {
        Row: {
          id: string;
          user_id: string;
          course_name: string;
          course_code: string;
          description: string;
          total_quests: number;
          completed_quests: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          course_name: string;
          course_code?: string;
          description?: string;
          total_quests?: number;
          completed_quests?: number;
        };
        Update: {
          course_name?: string;
          course_code?: string;
          description?: string;
          total_quests?: number;
          completed_quests?: number;
        };
      };
      quests: {
        Row: {
          id: string;
          campaign_id: string;
          title: string;
          quest_type: QuestType;
          description: string;
          due_date: string | null;
          xp_reward: number;
          status: QuestStatus;
          order_index: number;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          campaign_id: string;
          title: string;
          quest_type?: QuestType;
          description?: string;
          due_date?: string | null;
          xp_reward?: number;
          status?: QuestStatus;
          order_index?: number;
        };
        Update: {
          title?: string;
          quest_type?: QuestType;
          description?: string;
          due_date?: string | null;
          xp_reward?: number;
          status?: QuestStatus;
          order_index?: number;
          completed_at?: string | null;
        };
      };
    };
    Functions: {
      complete_quest: {
        Args: { p_quest_id: string; p_user_id: string };
        Returns: {
          xp_awarded: number;
          new_total_xp: number;
          new_level: number;
          leveled_up: boolean;
          next_quest_id: string | null;
          already_completed?: boolean;
        };
      };
      xp_to_level: {
        Args: { xp: number };
        Returns: number;
      };
    };
  };
}

// Convenience row types
export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Campaign = Database["public"]["Tables"]["campaigns"]["Row"];
export type Quest = Database["public"]["Tables"]["quests"]["Row"];

// XP level thresholds helper
export function xpForLevel(level: number): number {
  return Math.pow(level - 1, 2) * 100;
}

export function xpForNextLevel(currentLevel: number): number {
  return xpForLevel(currentLevel + 1);
}

export function xpProgressPercent(totalXp: number, currentLevel: number): number {
  const currentLevelXp = xpForLevel(currentLevel);
  const nextLevelXp = xpForNextLevel(currentLevel);
  const progress = ((totalXp - currentLevelXp) / (nextLevelXp - currentLevelXp)) * 100;
  return Math.min(100, Math.max(0, Math.round(progress)));
}

export const QUEST_TYPE_CONFIG: Record<
  QuestType,
  { label: string; color: string; glowColor: string; icon: string; bgClass: string }
> = {
  reading: {
    label: "Tome",
    color: "#60a5fa",
    glowColor: "rgba(96,165,250,0.4)",
    icon: "📖",
    bgClass: "bg-blue-500/10 border-blue-500/30 text-blue-400",
  },
  assignment: {
    label: "Mission",
    color: "#f59e0b",
    glowColor: "rgba(245,158,11,0.4)",
    icon: "⚔️",
    bgClass: "bg-amber-500/10 border-amber-500/30 text-amber-400",
  },
  quiz: {
    label: "Trial",
    color: "#a78bfa",
    glowColor: "rgba(167,139,250,0.4)",
    icon: "🎯",
    bgClass: "bg-violet-500/10 border-violet-500/30 text-violet-400",
  },
  project: {
    label: "Saga",
    color: "#34d399",
    glowColor: "rgba(52,211,153,0.4)",
    icon: "🏰",
    bgClass: "bg-emerald-500/10 border-emerald-500/30 text-emerald-400",
  },
  exam: {
    label: "Boss Battle",
    color: "#f87171",
    glowColor: "rgba(248,113,113,0.4)",
    icon: "💀",
    bgClass: "bg-red-500/10 border-red-500/30 text-red-400",
  },
};
