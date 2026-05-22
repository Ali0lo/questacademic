"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Quest } from "@/types/database";
import { QUEST_TYPE_CONFIG } from "@/types/database";
import QuestModal from "@/components/rpg/QuestModal";
import XPBurst from "@/components/rpg/XPBurst";
import {
  Lock, CheckCircle2, ChevronRight, Calendar, Zap,
} from "lucide-react";

interface Props {
  quests: Quest[];
  campaignId: string;
  userId: string;
}

interface XPResult {
  xp_awarded: number;
  new_level: number;
  leveled_up: boolean;
  new_total_xp: number;
}

export default function QuestChain({ quests: initialQuests, campaignId, userId }: Props) {
  const router = useRouter();
  const supabase = createClient();

  const [quests, setQuests] = useState<Quest[]>(initialQuests);
  const [selectedQuest, setSelectedQuest] = useState<Quest | null>(null);
  const [completingId, setCompletingId] = useState<string | null>(null);
  const [xpBurst, setXpBurst] = useState<XPResult | null>(null);

  const handleComplete = useCallback(async (questId: string) => {
    setCompletingId(questId);
    try {
      const { data, error } = await supabase.rpc("complete_quest", {
        p_quest_id: questId,
        p_user_id: userId,
      });

      if (error) throw error;
      if (data.already_completed) return;

      // Optimistically update UI states instantly
      setQuests((prev) =>
        prev.map((q) => {
          if (q.id === questId) return { ...q, status: "completed" as const };
          if (q.order_index === (prev.find((x) => x.id === questId)?.order_index ?? -1) + 1)
            return { ...q, status: "available" as const };
          return q;
        })
      );

      setXpBurst(data);
      setSelectedQuest(null);

      // Wait 3 seconds for the XP Burst/Level Up animations to complete
      setTimeout(() => {
        setXpBurst(null);
        
        // Broadcast a global window event for any custom client listener headers
        window.dispatchEvent(new Event("profile-update"));
        
        // Force a hard layout reload to bypass Next.js aggressive Server Component caching
        window.location.reload();
      }, 3000);
    } catch (err) {
      console.error("complete_quest error:", err);
    } finally {
      setCompletingId(null);
    }
  }, [supabase, userId]);

  if (quests.length === 0) {
    return (
      <div className="text-center py-20 text-slate-600 font-body italic">
        No quests found in this campaign.
      </div>
    );
  }

  return (
    <>
      <div className="relative">
        {quests.map((quest, idx) => {
          const cfg = QUEST_TYPE_CONFIG[quest.quest_type];
          const isLast = idx === quests.length - 1;

          return (
            <div key={quest.id} className="relative">
              {/* Connector line */}
              {!isLast && (
                <div
                  className="absolute left-[1.875rem] top-[4.5rem] w-0.5 z-0"
                  style={{
                    height: "2.5rem",
                    background:
                      quest.status === "completed"
                        ? "linear-gradient(to bottom, rgba(16,185,129,0.5), rgba(16,185,129,0.15))"
                        : "linear-gradient(to bottom, rgba(148,163,184,0.15), transparent)",
                  }}
                />
              )}

              {/* Quest card */}
              <div
                className={`relative z-10 mb-2 flex items-start gap-4 p-4 rounded-xl border transition-all duration-200 cursor-pointer animate-fade-up ${
                  quest.status === "completed"
                    ? "bg-emerald-500/5 border-emerald-500/20 hover:border-emerald-500/40"
                    : quest.status === "available"
                    ? "bg-amber-500/5 border-amber-500/20 hover:border-amber-500/50 hover:bg-amber-500/8 hover:-translate-y-0.5"
                    : "bg-slate-900/30 border-slate-800/60 opacity-50 cursor-not-allowed"
                }`}
                style={{ animationDelay: `${idx * 60}ms` }}
                onClick={() => quest.status !== "locked" && setSelectedQuest(quest)}
              >
                {/* Status icon */}
                <div
                  className={`flex items-center justify-center w-10 h-10 rounded-full shrink-0 border ${
                    quest.status === "completed"
                      ? "bg-emerald-500/15 border-emerald-500/40"
                      : quest.status === "available"
                      ? "bg-amber-500/10 border-amber-500/30 animate-pulse-glow"
                      : "bg-slate-800 border-slate-700"
                  }`}
                >
                  {quest.status === "completed" ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  ) : quest.status === "locked" ? (
                    <Lock className="w-4 h-4 text-slate-600" />
                  ) : (
                    <span className="text-lg">{cfg.icon}</span>
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                        <span className={`text-xs px-2 py-0.5 rounded-full border font-display tracking-widest ${cfg.bgClass}`}>
                          {cfg.label}
                        </span>
                        {quest.status === "available" && (
                          <span className="text-xs text-amber-400/70 font-display tracking-widest animate-pulse">
                            ◆ AVAILABLE
                          </span>
                        )}
                      </div>
                      <h3
                        className={`font-display font-semibold text-sm tracking-wide mt-1 ${
                          quest.status === "completed"
                            ? "text-emerald-300 line-through decoration-emerald-500/40"
                            : quest.status === "available"
                            ? "text-slate-100"
                            : "text-slate-600"
                        }`}
                      >
                        {quest.title}
                      </h3>
                    </div>
                    <ChevronRight
                      className={`w-4 h-4 shrink-0 mt-1 transition-colors ${
                        quest.status === "locked"
                          ? "text-slate-700"
                          : "text-slate-500 group-hover:text-amber-400"
                      }`}
                    />
                  </div>

                  <div className="flex items-center gap-3 mt-2">
                    <div className="flex items-center gap-1">
                      <Zap className="w-3 h-3 text-amber-500" />
                      <span className="text-xs text-amber-500/80 font-display">
                        {quest.xp_reward} XP
                      </span>
                    </div>
                    {quest.due_date && (
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-slate-600" />
                        <span className="text-xs text-slate-600 font-body">
                          {new Date(quest.due_date).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quest detail modal */}
      {selectedQuest && (
        <QuestModal
          quest={selectedQuest}
          onClose={() => setSelectedQuest(null)}
          onComplete={handleComplete}
          isCompleting={completingId === selectedQuest.id}
        />
      )}

      {/* XP burst overlay */}
      {xpBurst && <XPBurst result={xpBurst} />}
    </>
  );
}