import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import AppShell from "@/components/layout/AppShell";
import { Plus, BookOpen, Trophy, Swords } from "lucide-react";
import { xpProgressPercent, xpForNextLevel, QUEST_TYPE_CONFIG } from "@/types/database";

export default async function DashboardPage() {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: profile }, { data: campaigns }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    supabase
      .from("campaigns")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
  ]);

  const xpProgress = profile ? xpProgressPercent(profile.total_xp, profile.current_level) : 0;
  const nextLevelXp = profile ? xpForNextLevel(profile.current_level) : 100;

  return (
    <AppShell profile={profile}>
      <div className="max-w-5xl mx-auto px-4 py-10">

        {/* Welcome header */}
        <div className="mb-10 animate-fade-up">
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div>
              <p className="text-slate-500 font-body text-sm italic mb-1">
                Welcome back, adventurer
              </p>
              <h1 className="text-3xl font-display font-bold text-slate-100 tracking-widest uppercase">
                {profile?.full_name ?? "Hero"}
              </h1>
            </div>
            <Link
              href="/upload"
              className="btn-rpg-primary flex items-center gap-2 text-sm"
            >
              <Plus className="w-4 h-4" />
              New Campaign
            </Link>
          </div>

          {/* XP / Level Bar */}
          {profile && (
            <div className="mt-6 card-rpg p-5 border-amber-500/20">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-10 h-10 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-400 font-display font-bold text-sm">
                    {profile.current_level}
                  </div>
                  <div>
                    <p className="text-amber-400 font-display text-xs tracking-widest uppercase">
                      Level {profile.current_level} Scholar
                    </p>
                    <p className="text-slate-500 font-body text-xs">
                      {profile.total_xp} / {nextLevelXp} XP
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-slate-400 font-body text-xs">
                    {campaigns?.length ?? 0} Campaign{(campaigns?.length ?? 0) !== 1 ? "s" : ""}
                  </p>
                </div>
              </div>
              <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-yellow-400 rounded-full transition-all duration-1000"
                  style={{ width: `${xpProgress}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Campaigns grid */}
        {!campaigns || campaigns.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2">
            {campaigns.map((campaign, i) => {
              const pct = campaign.total_quests > 0
                ? Math.round((campaign.completed_quests / campaign.total_quests) * 100)
                : 0;
              return (
                <Link
                  key={campaign.id}
                  href={`/campaign/${campaign.id}`}
                  className="card-rpg p-6 group block animate-fade-up"
                  style={{ animationDelay: `${i * 80}ms` }}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 min-w-0">
                      {campaign.course_code && (
                        <span className="text-xs font-display text-amber-500/70 tracking-widest">
                          {campaign.course_code}
                        </span>
                      )}
                      <h3 className="font-display font-semibold text-slate-200 text-base tracking-wide truncate group-hover:text-amber-300 transition-colors mt-0.5">
                        {campaign.course_name}
                      </h3>
                    </div>
                    <Swords className="w-5 h-5 text-slate-600 group-hover:text-amber-400 transition-colors shrink-0 ml-3" />
                  </div>

                  <p className="text-slate-500 font-body text-sm line-clamp-2 mb-4 italic">
                    {campaign.description}
                  </p>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 font-body">
                        {campaign.completed_quests} / {campaign.total_quests} quests
                      </span>
                      <span className={`font-display tracking-wide ${pct === 100 ? "text-emerald-400" : "text-amber-400"}`}>
                        {pct}%
                      </span>
                    </div>
                    <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${
                          pct === 100
                            ? "bg-gradient-to-r from-emerald-500 to-emerald-400"
                            : "bg-gradient-to-r from-amber-600 to-amber-400"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}

function EmptyState() {
  return (
    <div className="text-center py-20 animate-fade-up">
      <div className="text-6xl mb-6 animate-float inline-block">📜</div>
      <h2 className="text-xl font-display font-semibold text-slate-300 tracking-widest uppercase mb-3">
        No Campaigns Yet
      </h2>
      <p className="text-slate-500 font-body italic max-w-sm mx-auto mb-8">
        Your legend has not yet been written. Upload a syllabus and let the Oracle forge your first questline.
      </p>
      <Link href="/upload" className="btn-rpg-primary inline-flex items-center gap-2">
        <Plus className="w-4 h-4" />
        Begin Your First Campaign
      </Link>
    </div>
  );
}
