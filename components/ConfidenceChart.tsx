'use client';

import {
  CartesianGrid,
  Area,
  AreaChart,
  ReferenceDot,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts';

import type { PersonalityState } from '@/lib/types';

interface ConfidenceChartProps {
  history: PersonalityState[];
}

export function ConfidenceChart({ history }: ConfidenceChartProps) {
  const data = history.map((entry, index) => ({
    step: index + 1,
    pressureLevel: entry.pressureLevel,
    trustScore: entry.trustScore,
  }));

  const highlightedSteps = data.filter((entry, index) => {
    if (index === 0) {
      return false;
    }

    return entry.pressureLevel - data[index - 1].pressureLevel >= 10 || entry.pressureLevel >= 72;
  });

  return (
    <div className="h-[320px] w-full rounded-none border border-[var(--border)] bg-transparent p-6">
      <div className="mb-4">
        <h3 className="text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">
          Pressure over time
        </h3>
      </div>

      <ResponsiveContainer width="100%" height="85%">
        <AreaChart data={data} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="colorPressure" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.1} />
              <stop offset="95%" stopColor="var(--accent)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis
            dataKey="step"
            tick={{ fill: 'var(--text-muted)', fontSize: 10 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            domain={[0, 100]}
            tick={{ fill: 'var(--text-muted)', fontSize: 10 }}
            axisLine={false}
            tickLine={false}
          />
          <Area
            type="monotone"
            dataKey="pressureLevel"
            stroke="var(--accent)"
            strokeWidth={2}
            fillOpacity={1}
            fill="url(#colorPressure)"
            activeDot={{ r: 5, fill: 'var(--accent)', stroke: 'var(--bg-base)', strokeWidth: 1 }}
          />
          {highlightedSteps.map((entry) => (
            <ReferenceDot
              key={entry.step}
              x={entry.step}
              y={entry.pressureLevel}
              r={4}
              fill="var(--danger)"
              stroke="var(--bg-base)"
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
