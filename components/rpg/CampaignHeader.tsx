"use client";

import Link from "next/link";
import { ArrowLeft, Swords } from "lucide-react";
import type { Campaign } from "@/types/database";

interface Props {
  campaign: Campaign;
}

export default function CampaignHeader({ campaign }: Props) {
  const pct =
    campaign.total_quests > 0
      ? Math.round((campaign.completed_quests / campaign.total_quests) * 100)
      : 0;

  return (
    <div className="mb-10 animate-fade-up">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-slate-500 hover:text-slate-300 text-xs font-display tracking-widest uppercase mb-6 transition-colors"
      >
        <ArrowLeft className="w-3 h-3" />
        All Campaigns
      </Link>

      <div className="card-rpg p-6 border-amber-500/15">
        <div className="flex items-start gap-4">
          <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/30 shrink-0">
            <Swords className="w-6 h-6 text-amber-400" />
          </div>
          <div className="flex-1 min-w-0">
            {campaign.course_code && (
              <span className="text-xs font-display text-amber-500/70 tracking-widest">
                {campaign.course_code}
              </span>
            )}
            <h1 className="text-xl font-display font-bold text-slate-100 tracking-widest uppercase mt-0.5">
              {campaign.course_name}
            </h1>
            <p className="text-slate-400 font-body italic text-sm mt-1 line-clamp-2">
              {campaign.description}
            </p>
          </div>
        </div>

        {/* Progress */}
        <div className="mt-5 space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-slate-500 font-body">
              {campaign.completed_quests} of {campaign.total_quests} quests completed
            </span>
            <span className={`font-display tracking-wide ${pct === 100 ? "text-emerald-400" : "text-amber-400"}`}>
              {pct}% Complete
            </span>
          </div>
          <div className="h-2 bg-slate-800/80 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-1000 ease-out ${
                pct === 100
                  ? "bg-gradient-to-r from-emerald-500 to-emerald-400 glow-emerald"
                  : "bg-gradient-to-r from-amber-600 to-amber-400"
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
