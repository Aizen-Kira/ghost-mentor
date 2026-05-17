'use client';

import { motion } from 'framer-motion';

import type { PersonalityState } from '@/lib/types';

interface PersonalityPanelProps {
  personality: PersonalityState;
}

const stats = [
  { key: 'patience', label: 'Patience', color: '#1D9E75' },
  { key: 'skepticism', label: 'Skepticism', color: '#EF9F27' },
  { key: 'warmth', label: 'Warmth', color: '#3B7DD8' },
  { key: 'aggression', label: 'Aggression', color: '#E24B4A' },
  { key: 'dominance', label: 'Dominance', color: '#9B7DD8' },
] as const;

export function PersonalityPanel({ personality }: PersonalityPanelProps) {
  return (
    <div className="space-y-4">
      {stats.map((stat) => {
        const value = personality[stat.key];

        return (
          <div key={stat.key}>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">{stat.label}</span>
              <span className="text-[11px] tabular-nums text-[var(--text-primary)]">
                {value}
              </span>
            </div>
            <div className="h-[3px] overflow-hidden rounded-full bg-black/40 border border-white/5">
              <div
                className="relative h-full rounded-full transition-all duration-[800ms] ease-out"
                style={{
                  width: `${value}%`,
                  backgroundColor: stat.color,
                  boxShadow: `0 0 8px ${stat.color}`,
                }}
              >
                <div className="absolute right-0 top-0 bottom-0 w-1 bg-white/50 blur-[1px]" />
              </div>
            </div>
          </div>
        );
      })}

      <div className="grid grid-cols-2 gap-3 pt-2">
        <div className="glass-card px-3 py-3 border border-white/5 shadow-none bg-white/5">
          <p className="text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">Trust</p>
          <p className="mt-2 text-[11px] text-[var(--text-primary)] tabular-nums">{personality.trustScore}</p>
        </div>
        <div className="glass-card px-3 py-3 border border-white/5 shadow-none bg-white/5">
          <p className="text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">Interrupt</p>
          <p className="mt-2 text-[11px] text-[var(--text-primary)] tabular-nums">{personality.interruptionTrigger}</p>
        </div>
      </div>
    </div>
  );
}
