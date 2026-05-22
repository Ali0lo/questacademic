"use client";

import { useEffect } from "react";
import type { Quest } from "@/types/database";
import { QUEST_TYPE_CONFIG } from "@/types/database";
import { X, Calendar, Zap, CheckCircle2, Loader2, Swords } from "lucide-react";

interface Props {
  quest: Quest;
  onClose: () => void;
  onComplete: (id: string) => void;
  isCompleting: boolean;
}

export default function QuestModal({ quest, onClose, onComplete, isCompleting }: Props) {
  const cfg = QUEST_TYPE_CONFIG[quest.quest_type];

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" />

      {/* Modal */}
      <div
        className="relative z-10 w-full max-w-lg animate-fade-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="card-rpg p-6 border"
          style={{
            borderColor:
              quest.status === "completed"
                ? "rgba(16,185,129,0.3)"
                : "rgba(245,158,11,0.3)",
            boxShadow:
              quest.status === "completed"
                ? "0 0 40px rgba(16,185,129,0.1)"
                : "0 0 40px rgba(245,158,11,0.1)",
          }}
        >
          {/* Close */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-slate-600 hover:text-slate-300 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Quest type badge */}
          <span className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border font-display tracking-widest mb-3 ${cfg.bgClass}`}>
            <span>{cfg.icon}</span>
            {cfg.label}
          </span>

          {/* Title */}
          <h2 className="font-display font-bold text-xl text-slate-100 tracking-wide mb-3">
            {quest.title}
          </h2>

          {/* Description */}
          <p className="text-slate-400 font-body text-base italic leading-relaxed mb-5">
            {quest.description}
          </p>

          {/* Meta */}
          <div className="flex items-center gap-4 mb-6">
            <div className="flex items-center gap-2 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2">
              <Zap className="w-4 h-4 text-amber-400" />
              <span className="font-display text-sm text-amber-400 tracking-wide">
                {quest.xp_reward} XP
              </span>
            </div>

            {quest.due_date && (
              <div className="flex items-center gap-2 bg-slate-800/60 border border-slate-700/60 rounded-lg px-3 py-2">
                <Calendar className="w-4 h-4 text-slate-400" />
                <span className="font-body text-sm text-slate-300">
                  Due{" "}
                  {new Date(quest.due_date).toLocaleDateString("en-US", {
                    weekday: "short",
                    month: "short",
                    day: "numeric",
                  })}
                </span>
              </div>
            )}
          </div>

          {/* Action button */}
          {quest.status === "completed" ? (
            <div className="flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
              <CheckCircle2 className="w-5 h-5" />
              <span className="font-display text-sm tracking-widest uppercase">
                Quest Complete
              </span>
            </div>
          ) : (
            <button
              onClick={() => onComplete(quest.id)}
              disabled={isCompleting}
              className="btn-rpg-primary w-full flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isCompleting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Completing quest…
                </>
              ) : (
                <>
                  <Swords className="w-4 h-4" />
                  Mark as Complete
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
