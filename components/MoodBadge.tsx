'use client';

import { motion } from 'framer-motion';

import type { MoodType } from '@/lib/types';

interface MoodBadgeProps {
  mood: MoodType;
}

const moodColors: Record<MoodType, string> = {
  neutral: '#6B6B80',
  warm: '#1D9E75',
  quietly_impressed: '#3B7DD8',
  skeptical: '#EF9F27',
  cold: '#7B9EC0',
  hostile: '#E24B4A',
  curious: '#7B9EC0', // fallback
  impatient: '#E24B4A', // fallback
  doubtful: '#EF9F27', // fallback
  intensely_analytical: '#3B7DD8', // fallback
};

export function MoodBadge({ mood }: MoodBadgeProps) {
  const color = moodColors[mood] || '#6B6B80';
  const label = mood.replace(/_/g, ' ');
  const isPulsing = mood === 'quietly_impressed' || mood === 'hostile';

  return (
    <div className="flex items-center gap-2">
      <div 
        className="h-[8px] w-[8px] rounded-full shrink-0"
        style={{ 
          backgroundColor: color,
          animation: isPulsing ? 'dot-pulse 1.2s ease-in-out infinite' : 'none'
        }}
      />
      <motion.span
        key={mood}
        initial={{ opacity: 0, y: -4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="text-[11px] uppercase tracking-[0.1em] text-[var(--text-primary)]"
      >
        {label}
      </motion.span>
    </div>
  );
}
