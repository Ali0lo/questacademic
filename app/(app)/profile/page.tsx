import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppShell from "@/components/layout/AppShell";
import { xpForLevel, xpForNextLevel, xpProgressPercent } from "@/types/database";
import { Trophy, Zap, BookOpen, Target } from "lucide-react";

export default async function ProfilePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: profile }, { data: campaigns }, { data: completedQuests }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    supabase.from("campaigns").select("*").eq("user_id", user.id),
    supabase
      .from("quests")
      .select("id, xp_reward, quest_type, title, completed_at, campaigns!inner(user_id)")
      .eq("campaigns.user_id", user.id)
      .eq("status", "completed")
      .order("completed_at", { ascending: false })
      .limit(10),
  ]);

  if (!profile) redirect("/login");

  const level = profile.current_level;
  const totalXp = profile.total_xp;
  const currLevelXp = xpForLevel(level);
  const nextLevelXp = xpForNextLevel(level);
  const xpIntoLevel = totalXp - currLevelXp;
  const xpNeeded = nextLevelXp - currLevelXp;
  const progressPct = xpProgressPercent(totalXp, level);

  const totalCampaigns = campaigns?.length ?? 0;
  const totalCompleted = campaigns?.reduce((s, c) => s + c.completed_quests, 0) ?? 0;
  const totalQuests = campaigns?.reduce((s, c) => s + c.total_quests, 0) ?? 0;

  const LEVEL_TITLES: Record<number, string> = {
    1: "Initiate Scholar", 2: "Apprentice", 3: "Journeyman",
    4: "Adept", 5: "Scholar", 6: "Sage", 7: "Archmage",
    8: "Lorekeeper", 9: "Grand Wizard", 10: "Legendary Academian",
  };
  const levelTitle = LEVEL_TITLES[Math.min(level, 10)] ?? "Transcendent";

  return (
    <AppShell profile={profile}>
      <div className="max-w-3xl mx-auto px-4 py-10">
        {/* Character card */}
        <div className="card-rpg p-8 mb-8 border-amber-500/20 animate-fade-up text-center">
          <div
            className="inline-flex items-center justify-center w-20 h-20 rounded-full border-2 border-amber-500/50 mb-4 text-3xl font-display font-black text-amber-400 bg-amber-500/10 animate-pulse-glow"
          >
            {level}
          </div>
          <h1 className="text-2xl font-display font-bold text-slate-100 tracking-widest uppercase">
            {profile.full_name}
          </h1>
          <p className="text-amber-400/80 font-body italic text-sm mt-1">{levelTitle}</p>

          {/* XP bar */}
          <div className="mt-6 max-w-sm mx-auto">
            <div className="flex justify-between text-xs mb-2">
              <span className="text-slate-500 font-body">{xpIntoLevel} XP</span>
              <span className="text-slate-500 font-body">{xpNeeded} XP to Level {level + 1}</span>
            </div>
            <div className="h-3 bg-slate-800 rounded-full overflow-hidden border border-slate-700/50">
              <div
                className="h-full bg-gradient-to-r from-amber-600 via-amber-400 to-yellow-300 rounded-full relative"
                style={{ width: `${progressPct}%`, transition: "width 1.2s ease-out" }}
              >
                <div className="absolute right-0 top-0 bottom-0 w-2 bg-white/30 rounded-full" />
              </div>
            </div>
            <p className="text-center text-slate-600 font-body text-xs mt-1.5">
              Total: {totalXp.toLocaleString()} XP
            </p>
          </div>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8 animate-fade-up" style={{ animationDelay: "100ms" }}>
          {[
            { icon: Trophy, label: "Level", value: level, color: "text-amber-400" },
            { icon: Zap, label: "Total XP", value: totalXp.toLocaleString(), color: "text-yellow-400" },
            { icon: BookOpen, label: "Campaigns", value: totalCampaigns, color: "text-blue-400" },
            { icon: Target, label: "Quests Done", value: `${totalCompleted}/${totalQuests}`, color: "text-emerald-400" },
          ].map(({ icon: Icon, label, value, color }) => (
            <div key={label} className="card-rpg p-4 text-center">
              <Icon className={`w-5 h-5 mx-auto mb-2 ${color}`} />
              <p className={`font-display font-bold text-lg ${color}`}>{value}</p>
              <p className="text-slate-500 font-body text-xs">{label}</p>
            </div>
          ))}
        </div>

        {/* Recent completions */}
        {completedQuests && completedQuests.length > 0 && (
          <div className="card-rpg p-6 animate-fade-up" style={{ animationDelay: "200ms" }}>
            <h2 className="font-display text-sm font-semibold text-slate-300 tracking-widest uppercase mb-4">
              Recent Victories
            </h2>
            <div className="space-y-3">
              {completedQuests.map((q) => (
                <div key={q.id} className="flex items-center justify-between gap-3 py-2 border-b border-slate-800/60 last:border-0">
                  <div className="flex items-center gap-2">
                    <span className="text-emerald-500 text-sm">✓</span>
                    <span className="text-slate-300 font-body text-sm">{q.title}</span>
                  </div>
                  <span className="text-amber-500/70 font-display text-xs tracking-wide shrink-0">
                    +{q.xp_reward} XP
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
