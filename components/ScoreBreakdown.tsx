'use client';

import { animate } from 'framer-motion';
import { useEffect, useState } from 'react';

import type { SessionResult } from '@/lib/types';

interface ScoreBreakdownProps {
  scores: SessionResult['finalScores'];
}

function AnimatedScore({ value }: { value: number }) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    const controls = animate(0, value, {
      duration: 1.1,
      ease: 'easeOut',
      onUpdate: (latest) => setDisplayValue(Math.round(latest)),
    });

    return () => controls.stop();
  }, [value]);

  return <span>{displayValue}</span>;
}

const getScoreColor = (value: number) => {
  if (value > 70) {
    return 'var(--success)';
  }

  if (value >= 40) {
    return 'var(--warning)';
  }

  return 'var(--danger)';
};

export function ScoreBreakdown({ scores }: ScoreBreakdownProps) {
  const items = [
    { label: 'Confidence', value: scores.confidence },
    { label: 'Clarity', value: scores.clarity },
    { label: 'Tech Depth', value: scores.technicalDepth },
    { label: 'Composure', value: scores.composure },
    { label: 'Communication', value: scores.communication },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded-none border border-[var(--border)] bg-[var(--bg-surface)] p-5"
        >
          <div className="flex items-end justify-between">
            <p className="text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">{item.label}</p>
          </div>
          <div className="mt-4">
            <p 
              className="text-[28px] font-light tabular-nums"
              style={{ color: getScoreColor(item.value) }}
            >
              <AnimatedScore value={item.value} />
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
