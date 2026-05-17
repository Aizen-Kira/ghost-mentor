'use client';

import { motion } from 'framer-motion';

import type { MoodType, ResponsePacing } from '@/lib/types';

interface TypingIndicatorProps {
  mood: MoodType;
  pacing: ResponsePacing;
  frozen?: boolean;
}

const moodGlow: Record<MoodType, string> = {
  neutral: 'rgba(255,255,255,0.12)',
  warm: 'rgba(29,158,117,0.28)',
  skeptical: 'rgba(239,159,39,0.26)',
  cold: 'rgba(249,115,22,0.28)',
  hostile: 'rgba(226,75,74,0.34)',
  curious: 'rgba(34,211,238,0.28)',
  impatient: 'rgba(251,113,133,0.3)',
  doubtful: 'rgba(251,191,36,0.3)',
  intensely_analytical: 'rgba(167,139,250,0.28)',
  quietly_impressed: 'rgba(59,125,216,0.3)',
};

export function TypingIndicator({ mood, pacing, frozen = false }: TypingIndicatorProps) {
  const duration = pacing === 'cutting' ? 0.55 : pacing === 'pressured' ? 0.75 : 1;

  return (
    <div className="flex items-center gap-3 w-full">
      <motion.div
        className="flex h-[56px] w-[56px] shrink-0 items-center justify-center rounded-full border border-[var(--accent)] bg-[var(--bg-surface2)] text-sm font-semibold text-[var(--accent)]"
        animate={{
          boxShadow: frozen
            ? `0 0 22px ${moodGlow[mood]}`
            : [
                '0 0 0 rgba(0,0,0,0)',
                `0 0 18px ${moodGlow[mood]}`,
                '0 0 0 rgba(0,0,0,0)',
              ],
          scale: frozen ? 1 : [1, 1.03, 1],
          opacity: frozen ? 0.72 : 1,
        }}
        transition={frozen ? { duration: 0.25 } : { duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
      >
        AC
      </motion.div>

      <div className="flex items-center gap-1.5 p-4 rounded-[0_8px_8px_0] border-l-2 border-[var(--accent)] bg-[#1a1a26]">
        {[0, 1, 2].map((index) => (
          <motion.span
            key={index}
            className="h-[4px] w-[4px] rounded-full bg-[var(--accent)]"
            animate={{
              opacity: frozen ? [0.22, 0.4, 0.22] : [0.2, 1, 0.2]
            }}
            transition={{
              duration: frozen ? 1.3 : duration,
              repeat: Infinity,
              delay: index * 0.2,
              ease: "easeInOut"
            }}
          />
        ))}
      </div>
    </div>
  );
}
