'use client';

import { motion } from 'framer-motion';
import type { MoodType } from '@/lib/types';

interface PressureMeterProps {
  pressure: number;
  mood?: MoodType;
  spikeMagnitude?: number;
  interruptionActive?: boolean;
}

const getPressureColor = (pressure: number) => {
  if (pressure <= 30) {
    return 'var(--success)';
  }

  if (pressure <= 60) {
    return 'var(--warning)';
  }

  if (pressure <= 80) {
    return '#E28B2A';
  }

  return 'var(--danger)';
};

export function PressureMeter({
  pressure,
  mood,
  spikeMagnitude,
  interruptionActive,
}: PressureMeterProps) {
  const color = getPressureColor(pressure);

  return (
    <div className="w-full">
      <div className="mb-2 flex items-center justify-between text-[11px] uppercase tracking-[0.1em] text-[var(--text-muted)]">
        <span>Pressure</span>
        <span className="tabular-nums">{pressure} / 100</span>
      </div>

      <div className="relative h-[6px] w-full bg-black/40 rounded-full overflow-hidden border border-white/5 shadow-[inset_0_1px_2px_rgba(0,0,0,0.5)]">
        <div
          className="relative h-full rounded-full transition-all duration-[800ms] ease-out"
          style={{
            width: `${pressure}%`,
            backgroundColor: color,
            boxShadow: `0 0 12px ${color}`,
            animation: pressure > 80 ? 'pressure-pulse 1s ease-in-out infinite' : 'none',
          }}
        >
          <div className="absolute right-0 top-0 bottom-0 w-2 bg-white/50 blur-[2px]" />
        </div>
      </div>
    </div>
  );
}
