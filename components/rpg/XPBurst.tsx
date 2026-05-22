"use client";

import { useEffect, useState } from "react";

interface Props {
  result: {
    xp_awarded: number;
    new_level: number;
    leveled_up: boolean;
    new_total_xp: number;
  };
}

export default function XPBurst({ result }: Props) {
  const [particles] = useState(() =>
    Array.from({ length: 16 }, (_, i) => ({
      id: i,
      dx: `${(Math.random() - 0.5) * 120}px`,
      delay: `${Math.random() * 0.4}s`,
      size: Math.random() * 8 + 4,
      color: i % 3 === 0 ? "#f59e0b" : i % 3 === 1 ? "#10b981" : "#fcd34d",
    }))
  );

  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setVisible(false), 2800);
    return () => clearTimeout(t);
  }, []);

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center pointer-events-none">
      {/* Subtle backdrop flash */}
      <div
        className="absolute inset-0"
        style={{
          background: result.leveled_up
            ? "radial-gradient(ellipse at center, rgba(245,158,11,0.12) 0%, transparent 60%)"
            : "radial-gradient(ellipse at center, rgba(16,185,129,0.08) 0%, transparent 60%)",
          animation: "fade-up 0.3s ease-out both",
        }}
      />

      <div className="relative flex flex-col items-center">
        {/* Particles */}
        {particles.map((p) => (
          <div
            key={p.id}
            className="absolute rounded-full"
            style={{
              width: p.size,
              height: p.size,
              backgroundColor: p.color,
              animation: `particle-float 1.2s ease-out ${p.delay} both`,
              "--dx": p.dx,
            } as React.CSSProperties}
          />
        ))}

        {/* Main badge */}
        <div
          className="relative flex flex-col items-center gap-2 px-8 py-6 rounded-2xl border"
          style={{
            background: result.leveled_up
              ? "linear-gradient(135deg, rgba(15,23,42,0.97), rgba(30,22,5,0.97))"
              : "linear-gradient(135deg, rgba(15,23,42,0.97), rgba(2,30,18,0.97))",
            borderColor: result.leveled_up ? "rgba(245,158,11,0.5)" : "rgba(16,185,129,0.5)",
            boxShadow: result.leveled_up
              ? "0 0 60px rgba(245,158,11,0.3), 0 0 120px rgba(245,158,11,0.1)"
              : "0 0 60px rgba(16,185,129,0.3), 0 0 120px rgba(16,185,129,0.1)",
            animation: "level-up-burst 0.5s ease-out both",
          }}
        >
          {result.leveled_up ? (
            <>
              <div className="text-5xl" style={{ animation: "float 2s ease-in-out infinite" }}>
                ⚔️
              </div>
              <p
                className="font-display font-black text-2xl tracking-widest uppercase shimmer-text"
              >
                Level Up!
              </p>
              <p className="font-display text-amber-400 text-lg tracking-wide">
                Level {result.new_level}
              </p>
            </>
          ) : (
            <>
              <div className="text-4xl">✨</div>
              <p className="font-display font-bold text-emerald-400 text-xl tracking-widest uppercase">
                Quest Complete
              </p>
            </>
          )}

          <div className="flex items-center gap-2 mt-1 px-4 py-2 rounded-full bg-white/5 border border-white/10">
            <span className="text-amber-400 font-display font-semibold text-lg tracking-wide">
              +{result.xp_awarded} XP
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
