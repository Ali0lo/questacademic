"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Sword, Loader2, Eye, EyeOff, Shield } from "lucide-react";

export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const supabase = createClient();

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      setLoading(false);
      return;
    }

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: `${window.location.origin}/dashboard`,
      },
    });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    setSuccess(true);
    setLoading(false);

    // If email confirmation is disabled in Supabase, go straight to dashboard
    setTimeout(() => router.push("/dashboard"), 1500);
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 relative overflow-hidden">
      {/* Background orbs */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/3 right-1/4 w-80 h-80 rounded-full bg-emerald-500/5 blur-3xl" />
        <div className="absolute bottom-1/3 left-1/4 w-64 h-64 rounded-full bg-amber-500/5 blur-3xl" />
      </div>

      <div className="w-full max-w-md animate-fade-up relative z-10">
        {/* Logo */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/30 mb-4">
            <Shield className="w-8 h-8 text-emerald-400" />
          </div>
          <h1 className="text-3xl font-display font-bold text-amber-400 text-glow-amber tracking-widest uppercase">
            QuestAcademic
          </h1>
          <p className="text-slate-400 font-body italic mt-1 text-sm">
            Forge your legend. One quest at a time.
          </p>
        </div>

        <div className="card-rpg p-8">
          <h2 className="text-lg font-display font-semibold text-slate-200 mb-6 tracking-wide">
            Create Your Character
          </h2>

          {success ? (
            <div className="text-center py-6">
              <div className="text-4xl mb-4">⚔️</div>
              <p className="text-emerald-400 font-display font-semibold tracking-wide">
                Character Created!
              </p>
              <p className="text-slate-400 font-body text-sm mt-2">
                Entering the realm…
              </p>
            </div>
          ) : (
            <>
              {error && (
                <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm font-body">
                  {error}
                </div>
              )}

              <form onSubmit={handleSignup} className="space-y-5">
                <div>
                  <label className="block text-xs font-display text-slate-400 mb-1.5 tracking-widest uppercase">
                    Adventurer Name
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Sir Learnalot"
                    className="w-full bg-slate-900/80 border border-slate-700 rounded-lg px-4 py-3 text-slate-100 font-body placeholder:text-slate-600 focus:outline-none focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/30 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-display text-slate-400 mb-1.5 tracking-widest uppercase">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="hero@realm.edu"
                    className="w-full bg-slate-900/80 border border-slate-700 rounded-lg px-4 py-3 text-slate-100 font-body placeholder:text-slate-600 focus:outline-none focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/30 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-display text-slate-400 mb-1.5 tracking-widest uppercase">
                    Secret Passphrase
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min. 6 characters"
                      className="w-full bg-slate-900/80 border border-slate-700 rounded-lg px-4 py-3 pr-10 text-slate-100 font-body placeholder:text-slate-600 focus:outline-none focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/30 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-rpg-primary w-full flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Forging character…
                    </>
                  ) : (
                    <>
                      <Sword className="w-4 h-4" />
                      Begin Your Legend
                    </>
                  )}
                </button>
              </form>

              <div className="mt-6 pt-5 border-t border-slate-800 text-center">
                <p className="text-slate-500 font-body text-sm">
                  Already an adventurer?{" "}
                  <Link
                    href="/login"
                    className="text-amber-400 hover:text-amber-300 transition-colors"
                  >
                    Return to the realm →
                  </Link>
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
