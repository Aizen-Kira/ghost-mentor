'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';

const scenarios = [
  {
    title: 'FAANG Interview',
    status: 'Active',
    body: 'Adaptive systems interview with emotional escalation and live pressure tracking.',
    href: '/interview?new=1',
    active: true,
  },
  {
    title: 'Investor Pitch',
    status: 'Coming Soon',
    body: 'Pitch under scrutiny while the room turns skeptical in real time.',
    href: '#',
    active: false,
  },
  {
    title: 'Angry Client',
    status: 'Coming Soon',
    body: 'Conflict-heavy communication practice for high-stakes client meetings.',
    href: '#',
    active: false,
  },
];

const particles = [
  { left: '8%', top: '84%', driftX: -14, delay: 0 },
  { left: '24%', top: '22%', driftX: 18, delay: 2 },
  { left: '52%', top: '68%', driftX: -8, delay: 4 },
  { left: '68%', top: '34%', driftX: 22, delay: 6 },
  { left: '92%', top: '76%', driftX: -18, delay: 8 },
] as const;

export default function LandingPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[var(--bg-base)]">
      <div className="absolute inset-0 bg-mesh opacity-70" />
      <div className="absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_80%_40%_at_50%_-10%,var(--accent-glow),transparent)]" />
      
      {/* Floating particles */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {particles.map((particle) => (
          <motion.div
            key={`${particle.left}-${particle.top}`}
            className="absolute rounded-full bg-white opacity-40 blur-[1px] shadow-[0_0_10px_rgba(255,255,255,0.8)]"
            style={{
              width: '2px',
              height: '2px',
              left: particle.left,
              top: particle.top,
            }}
            animate={{
              y: [0, -100, 0],
              x: [0, particle.driftX, 0],
            }}
            transition={{
              duration: 20,
              repeat: Infinity,
              ease: 'linear',
              delay: particle.delay,
            }}
          />
        ))}
      </div>

      <section className="relative mx-auto flex min-h-screen max-w-[1500px] flex-col px-6 py-8 lg:px-10">
        <header className="flex items-center justify-between text-xs uppercase tracking-[0.28em] text-[var(--text-muted)]">
          <span>Ghost Mentor</span>
          <span>Pressure-Calibrated Interview Simulator</span>
        </header>

        <div className="grid flex-1 items-center gap-8 pb-12 pt-12 lg:grid-cols-2 lg:gap-12 lg:pt-0">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="max-w-2xl"
          >
            <p className="mb-6 text-xs uppercase tracking-[0.34em] text-[var(--accent)]">Adaptive Interviewing</p>
            <h1 className="font-light uppercase text-[var(--text-primary)]" style={{ letterSpacing: '0.3em', fontSize: 'clamp(2.5rem, 6vw, 4rem)' }}>
              Ghost Mentor
            </h1>
            <div className="my-6 h-px w-full bg-[var(--border)] max-w-md" />
            
            <p className="max-w-xl text-xl text-[var(--text-muted)] font-light sm:text-2xl">
              Most interview prep tools ask questions. Ghost Mentor judges you.
            </p>
            <p className="mt-6 max-w-lg text-base leading-8 text-[var(--text-muted)] font-light sm:text-lg">
              An emotionally adaptive AI interviewer that reacts to your confidence in real time. Pressure rises when your answers get vague. Approval only shows up when you earn it.
            </p>

            <div className="mt-10 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              <Link
                href="/interview?new=1"
                className="relative inline-flex items-center justify-center border border-[var(--accent)] bg-black/20 backdrop-blur-md px-[40px] py-[12px] text-sm font-normal uppercase tracking-[0.15em] text-[var(--accent)] transition-all duration-300 hover:bg-[var(--accent)] hover:text-white hover:shadow-[0_0_30px_rgba(59,125,216,0.4)]"
              >
                Start Interview
              </Link>
              <p className="text-sm text-[var(--text-muted)]">
                Six rounds. Live personality drift. Real skepticism.
              </p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, ease: 'easeOut', delay: 0.1 }}
            className="relative mx-auto flex h-[460px] w-full max-w-[520px] items-center justify-center"
          >
            <motion.div
              className="absolute h-[420px] w-[420px] rounded-full border border-[var(--border)]"
              animate={{ rotate: 360 }}
              transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
            />
            <motion.div
              className="absolute h-[320px] w-[320px] rounded-full border border-[var(--accent)]/25"
              animate={{ rotate: -360 }}
              transition={{ duration: 16, repeat: Infinity, ease: 'linear' }}
            />
            <motion.div
              className="absolute h-[240px] w-[240px] rounded-full border border-[var(--danger)]/20"
              animate={{ scale: [1, 1.04, 1] }}
              transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
            />

            <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle,var(--accent-glow)_0%,transparent_55%)]" />
            <div className="absolute inset-12 rounded-full bg-[radial-gradient(circle,var(--danger)_0%,transparent_70%)] opacity-20 blur-2xl" />

            <div className="relative flex h-[250px] w-[250px] flex-col justify-between rounded-full border border-white/5 bg-black/20 p-8 backdrop-blur-2xl shadow-[inset_0_1px_2px_rgba(255,255,255,0.1),0_0_40px_rgba(0,0,0,0.5)]">
              <div>
                <p className="text-xs uppercase tracking-[0.28em] text-[var(--text-muted)]">Live Pressure</p>
                <p className="mt-4 tabular-nums text-6xl text-[var(--text-primary)]">78</p>
              </div>

              <div className="space-y-3 text-sm text-[var(--text-muted)]">
                <div className="flex items-center justify-between">
                  <span>Warmth</span>
                  <span className="tabular-nums">31</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Aggression</span>
                  <span className="tabular-nums">74</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Mood</span>
                  <span className="text-[var(--danger)]">Hostile</span>
                </div>
              </div>
            </div>

            <motion.div
              className="absolute -left-2 top-14 rounded-full border border-[var(--success)]/25 bg-[var(--success)]/10 px-4 py-2 text-xs uppercase tracking-[0.22em] text-[var(--success)]"
              style={{ willChange: 'transform', transform: 'translate3d(0, 0, 0)' }}
              animate={{ y: [0, -5, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: [0.45, 0.05, 0.55, 0.95] }}
            >
              Encouraging when you earn it
            </motion.div>
            <motion.div
              className="absolute -right-2 bottom-16 rounded-full border border-[var(--danger)]/25 bg-[var(--danger)]/10 px-4 py-2 text-xs uppercase tracking-[0.22em] text-[var(--danger)]"
              style={{ willChange: 'transform', transform: 'translate3d(0, 0, 0)' }}
              animate={{ y: [0, 5, 0] }}
              transition={{ duration: 5.5, repeat: Infinity, ease: [0.45, 0.05, 0.55, 0.95] }}
            >
              Pressure spikes when you ramble
            </motion.div>
          </motion.div>
        </div>

        <div className="grid gap-4 pb-4 md:grid-cols-3">
          {scenarios.map((scenario) =>
            scenario.active ? (
              <Link
                key={scenario.title}
                href={scenario.href}
                className="group glass-card border-[var(--accent)]/50 shadow-[0_0_30px_rgba(59,125,216,0.15)] bg-[var(--bg-surface)]/40 p-6 transition-all duration-500 hover:-translate-y-[4px] hover:shadow-[0_0_40px_rgba(59,125,216,0.3)] hover:border-[var(--accent)]"
              >
                <p className="text-xs uppercase tracking-[0.24em] text-[var(--accent)]">{scenario.status}</p>
                <h2 className="mt-4 text-2xl font-light text-[var(--text-primary)]">{scenario.title}</h2>
                <p className="mt-3 max-w-sm text-sm leading-7 text-[var(--text-muted)] font-light">{scenario.body}</p>
              </Link>
            ) : (
              <div
                key={scenario.title}
                className="glass-card border-[var(--border)] bg-black/20 p-6 transition-all duration-500 hover:-translate-y-[2px] hover:border-white/20 hover:bg-black/30"
              >
                <span className="inline-block rounded-full border border-[var(--text-muted)] px-2 py-1 text-[10px] uppercase text-[var(--text-muted)]">{scenario.status}</span>
                <h2 className="mt-4 text-2xl font-light text-[var(--text-primary)]">{scenario.title}</h2>
                <p className="mt-3 max-w-sm text-sm leading-7 text-[var(--text-muted)] font-light">{scenario.body}</p>
              </div>
            ),
          )}
        </div>
      </section>
    </main>
  );
}
