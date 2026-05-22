"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/types/database";
import { xpProgressPercent } from "@/types/database";
import {
  LayoutDashboard, Upload, User, LogOut, Sword, Zap,
} from "lucide-react";

interface Props {
  children: React.ReactNode;
  profile?: Profile | null;
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "Campaigns", icon: LayoutDashboard },
  { href: "/upload",    label: "New Quest", icon: Upload },
  { href: "/profile",  label: "Character",  icon: User },
];

export default function AppShell({ children, profile }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const xpPct = profile
    ? xpProgressPercent(profile.total_xp, profile.current_level)
    : 0;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top nav */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
          {/* Logo */}
          <Link href="/dashboard" className="flex items-center gap-2 shrink-0">
            <div className="w-7 h-7 rounded-md bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
              <Sword className="w-4 h-4 text-amber-400" />
            </div>
            <span className="font-display font-bold text-amber-400 tracking-widest text-sm uppercase hidden sm:block">
              QuestAcademic
            </span>
          </Link>

          {/* Nav items */}
          <nav className="flex items-center gap-1">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || (href !== "/dashboard" && pathname.startsWith(href));
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-display tracking-widest uppercase transition-colors ${
                    active
                      ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                      : "text-slate-500 hover:text-slate-300 hover:bg-slate-800/50"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right: XP pill + logout */}
          <div className="flex items-center gap-3">
            {profile && (
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-500/8 border border-amber-500/20">
                <Zap className="w-3 h-3 text-amber-400" />
                <span className="text-amber-400 font-display text-xs tracking-wide">
                  Lv.{profile.current_level}
                </span>
                {/* mini XP bar */}
                <div className="w-16 h-1 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-400 rounded-full"
                    style={{ width: `${xpPct}%` }}
                  />
                </div>
              </div>
            )}
            <button
              onClick={handleLogout}
              className="text-slate-600 hover:text-slate-300 transition-colors p-1.5 rounded-lg hover:bg-slate-800/50"
              title="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Page content */}
      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="border-t border-slate-800/40 py-4 text-center">
        <p className="text-slate-700 font-body text-xs italic">
          QuestAcademic — Turn every syllabus into an epic.
        </p>
      </footer>
    </div>
  );
}
