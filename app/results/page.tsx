'use client';

import { animate, motion } from 'framer-motion';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';

import { ConfidenceChart } from '@/components/ConfidenceChart';
import { ScoreBreakdown } from '@/components/ScoreBreakdown';
import { useCinematicAudio } from '@/lib/useCinematicAudio';
import { useInterviewStore } from '@/store/interviewStore';

function AnimatedOverallScore({ value }: { value: number }) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    const controls = animate(0, value, {
      duration: 1.2,
      ease: 'easeOut',
      onUpdate: (latest) => setDisplayValue(Math.round(latest)),
    });

    return () => controls.stop();
  }, [value]);

  return <span>{displayValue}</span>;
}

const getBorderColor = (quality: string) => {
  switch (quality) {
    case 'excellent': return 'var(--success)';
    case 'good': return 'var(--accent)';
    case 'average': return 'var(--warning)';
    case 'poor': return 'var(--danger)';
    default: return 'var(--border)';
  }
}

export default function ResultsPage() {
  const router = useRouter();
  const {
    sessionResult,
    answerReviews,
    resetSession,
    restorePersistedSession,
  } = useInterviewStore();
  const [shareLabel, setShareLabel] = useState('Share Results');
  const [hasRestored, setHasRestored] = useState(false);
  const { playHover, playScoreReveal } = useCinematicAudio();

  const shareText = useMemo(() => {
    if (!sessionResult) {
      return '';
    }

    return `Ghost Mentor behavioral report\nOverall: ${sessionResult.finalScores.overall}/100\nTrust score: ${sessionResult.interviewerTrustScore}/100\nStrongest moment: ${sessionResult.strongestAnswerMoment}\nWeakest confidence moment: ${sessionResult.weakestConfidenceMoment}\nTrust collapse: ${sessionResult.trustCollapseMoments[0] ?? 'None recorded'}`;
  }, [sessionResult]);

  useEffect(() => {
    if (!sessionResult) {
      restorePersistedSession();
    }

    setHasRestored(true);
  }, [restorePersistedSession, sessionResult]);

  useEffect(() => {
    if (!sessionResult) {
      return;
    }

    void playScoreReveal();
  }, [playScoreReveal, sessionResult]);

  if (!hasRestored) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[var(--bg-base)] px-6">
        <p className="text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">
          Loading report
        </p>
      </main>
    );
  }

  if (!sessionResult) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[var(--bg-base)] px-6">
        <div className="max-w-lg rounded-none border border-[var(--border)] bg-[var(--bg-surface)] p-8 text-center">
          <p className="text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">No session data</p>
          <h1 className="mt-4 text-4xl font-light text-[var(--text-primary)]">Run an interview first</h1>
          <p className="mt-4 text-base font-light leading-8 text-[var(--text-muted)]">
            Results appear after the six-question session completes.
          </p>
          <Link
            href="/interview?new=1"
            className="mt-8 inline-flex items-center justify-center border border-[var(--accent)] bg-transparent px-[40px] py-[12px] text-sm uppercase tracking-[0.15em] text-[var(--accent)] transition-colors duration-200 hover:bg-[var(--accent)] hover:text-white"
          >
            Start Interview
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[var(--bg-base)] px-4 py-5 lg:px-8 lg:py-8 text-[var(--text-primary)]">
      <div className="absolute inset-0 bg-mesh opacity-50" />

      <motion.div
        initial="hidden"
        animate="show"
        variants={{
          hidden: { opacity: 0 },
          show: { opacity: 1, transition: { staggerChildren: 0.1 } }
        }}
        className="relative mx-auto max-w-[1500px] space-y-8"
      >
        <motion.section variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } } }} className="glass-panel px-6 py-8 lg:px-8">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">
                AI Behavioral Intelligence Report
              </p>
              <h1 className="mt-3 text-sm uppercase tracking-[0.2em] font-light text-[var(--text-muted)]">Session Complete</h1>
              <p className="mt-4 max-w-2xl text-base font-light leading-8 text-[var(--text-muted)]">
                This report tracks how your answers changed Alex Chen&apos;s trust, pressure, and overall read of your engineering judgment.
              </p>
            </div>

            <div className="glass-card px-8 py-6">
              <p className="text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">Overall score</p>
              <div className="mt-3 flex items-end gap-3 text-[var(--accent)]">
                <p className="text-[80px] font-light leading-none tabular-nums drop-shadow-[0_0_32px_rgba(59,125,216,0.5)]" style={{ fontWeight: 200 }}>
                  <AnimatedOverallScore value={sessionResult.finalScores.overall} />
                </p>
                <span className="pb-2 text-base font-light">/100</span>
              </div>
            </div>
          </div>

          <div className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1.2fr),minmax(260px,0.8fr)]">
            <div className="glass-card p-5">
              <p className="text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">Communication pattern analysis</p>
              <p className="mt-4 text-sm font-light leading-8 text-[var(--text-primary)]">
                {sessionResult.communicationPatternAnalysis}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
              <div className="glass-card border-[var(--accent)]/50 bg-[var(--accent-glow)] shadow-[0_0_24px_rgba(59,125,216,0.15)] p-5">
                <p className="text-[10px] uppercase tracking-[0.1em] text-[var(--accent)]">Interviewer trust score</p>
                <p className="mt-3 text-5xl font-light tabular-nums text-[var(--text-primary)] drop-shadow-[0_0_20px_rgba(59,125,216,0.4)]">
                  {sessionResult.interviewerTrustScore}
                </p>
              </div>
              <div className="glass-card p-5">
                <p className="text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">Contradictions logged</p>
                <p className="mt-3 text-4xl font-light tabular-nums text-[var(--text-primary)]">
                  {sessionResult.contradictions.length}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-8 grid gap-3 lg:grid-cols-3">
            {sessionResult.strengths.map((strength) => (
              <div
                key={strength}
                className="glass-card border-[var(--success)]/50 bg-[var(--success)]/10 shadow-[0_0_24px_rgba(29,158,117,0.15)] p-4 text-sm font-light leading-7 text-[var(--success)]"
              >
                {strength}
              </div>
            ))}
          </div>
        </motion.section>

        <motion.section variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } } }} className="space-y-5 glass-panel">
          <ScoreBreakdown scores={sessionResult.finalScores} />
          <ConfidenceChart history={sessionResult.personalityHistory} />
        </motion.section>

        <motion.section variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } } }} className="grid gap-5 lg:grid-cols-[minmax(0,1.1fr),minmax(300px,0.9fr)] glass-panel">
          <div className="border border-[var(--border)] bg-transparent px-6 py-8 lg:px-8">
            <p className="text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">Pressure spike moments</p>
            <h2 className="mt-2 text-3xl font-light text-[var(--text-primary)]">Where tension changed the interview</h2>
            <div className="mt-6 space-y-4">
              {sessionResult.pressureSpikeMoments.length > 0 ? (
                sessionResult.pressureSpikeMoments.map((moment) => (
                  <div
                    key={`${moment.questionNumber}-${moment.pressureLevel}`}
                    className="glass-card border-[var(--danger)]/50 bg-[var(--danger)]/10 shadow-[0_0_24px_rgba(226,75,74,0.15)] p-5"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <p className="text-[10px] uppercase tracking-[0.1em] text-[var(--danger)]">
                        Question {moment.questionNumber}
                      </p>
                      <p className="text-[11px] tabular-nums text-[var(--danger)]">{moment.pressureLevel}/100</p>
                    </div>
                    <p className="mt-3 text-sm font-light leading-7 text-[var(--text-primary)]">{moment.summary}</p>
                  </div>
                ))
              ) : (
                <p className="text-sm font-light leading-7 text-[var(--text-muted)]">
                  No major pressure spikes were detected in this run.
                </p>
              )}
            </div>
          </div>

          <div className="border border-[var(--border)] bg-transparent px-6 py-8 lg:px-8">
            <p className="text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">Contradiction timeline</p>
            <h2 className="mt-2 text-3xl font-light text-[var(--text-primary)]">Consistency under scrutiny</h2>
            <div className="mt-6 space-y-4">
              {sessionResult.contradictions.length > 0 ? (
                sessionResult.contradictions.map((entry) => (
                  <div
                    key={entry.id}
                    className="glass-card border-[var(--warning)]/50 bg-[var(--warning)]/10 shadow-[0_0_24px_rgba(239,159,39,0.15)] p-5"
                  >
                    <p className="text-[10px] uppercase tracking-[0.1em] text-[var(--warning)]">
                      Question {entry.questionNumber}
                    </p>
                    <p className="mt-3 text-sm font-light leading-7 text-[var(--text-primary)]">
                      Earlier: &quot;{entry.previousStatement}&quot;
                    </p>
                    <p className="mt-2 text-sm font-light leading-7 text-[var(--text-primary)]">
                      Later: &quot;{entry.newStatement}&quot;
                    </p>
                    <p className="mt-3 text-sm font-light leading-7 text-[var(--text-primary)]">{entry.challengeLine}</p>
                  </div>
                ))
              ) : (
                <p className="text-sm font-light leading-7 text-[var(--text-muted)]">
                  Your answers stayed internally consistent enough that Alex never needed to confront a contradiction directly.
                </p>
              )}
            </div>
          </div>
        </motion.section>

        <motion.section variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } } }} className="grid gap-5 lg:grid-cols-2 glass-panel">
          <div className="border border-[var(--border)] bg-transparent px-6 py-8 lg:px-8">
            <p className="text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">Strongest answer moment</p>
            <p className="mt-4 text-base font-light leading-8 text-[var(--text-primary)]">
              {sessionResult.strongestAnswerMoment}
            </p>
          </div>

          <div className="border border-[var(--border)] bg-transparent px-6 py-8 lg:px-8">
            <p className="text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">Weakest confidence moment</p>
            <p className="mt-4 text-base font-light leading-8 text-[var(--text-primary)]">
              {sessionResult.weakestConfidenceMoment}
            </p>
          </div>
        </motion.section>

        <motion.section variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } } }} className="grid gap-5 lg:grid-cols-[minmax(0,1.1fr),minmax(300px,0.9fr)] glass-panel">
          <div className="border border-[var(--border)] bg-transparent px-6 py-8 lg:px-8">
            <p className="text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">Trust collapse moments</p>
            <h2 className="mt-2 text-3xl font-light text-[var(--text-primary)]">Where Alex stopped giving you the benefit of the doubt</h2>
            <div className="mt-6 space-y-4">
              {sessionResult.trustCollapseMoments.length > 0 ? (
                sessionResult.trustCollapseMoments.map((moment) => (
                  <div
                    key={moment}
                    className="glass-card border-[var(--danger)]/50 bg-[var(--danger)]/10 shadow-[0_0_24px_rgba(226,75,74,0.15)] p-5 text-sm font-light leading-7 text-[var(--danger)]"
                  >
                    {moment}
                  </div>
                ))
              ) : (
                <p className="text-sm font-light leading-7 text-[var(--text-muted)]">
                  Trust never collapsed sharply enough to create a defining red-flag moment.
                </p>
              )}
            </div>
          </div>

          <div className="space-y-5">
            <div className="border border-[var(--border)] bg-transparent px-6 py-8 lg:px-8">
              <p className="text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">Weakest composure moment</p>
              <p className="mt-4 text-base font-light leading-8 text-[var(--text-primary)]">
                {sessionResult.weakestComposureMoment}
              </p>
            </div>
            <div className="border border-[var(--border)] bg-transparent px-6 py-8 lg:px-8">
              <p className="text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">Contradiction impact analysis</p>
              <p className="mt-4 text-base font-light leading-8 text-[var(--text-primary)]">
                {sessionResult.contradictionImpactAnalysis}
              </p>
            </div>
          </div>
        </motion.section>

        <motion.section variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } } }} className="glass-panel px-6 py-8 lg:px-8">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">Your Answers</p>
              <h2 className="mt-2 text-3xl font-light text-[var(--text-primary)]">Round-by-round review</h2>
            </div>
            <p className="text-[11px] tabular-nums text-[var(--text-muted)]">{answerReviews.length} responses analyzed</p>
          </div>

          <div className="mt-6 space-y-4">
            {answerReviews.map((review, index) => (
              <details
                key={`${review.questionNumber}-${index}`}
                className="group rounded-none border border-[var(--border)] bg-[var(--bg-surface)]"
                open={index === 0}
              >
                <summary className="cursor-pointer list-none px-5 py-5 border-l-[2px]" style={{ borderColor: getBorderColor(review.evaluation.responseQuality) }}>
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">
                        Question {review.questionNumber}
                      </p>
                      <h3 className="mt-2 text-xl font-light text-[var(--text-primary)]">{review.question}</h3>
                    </div>
                    <span
                      className="inline-flex rounded-full border border-current px-3 py-1 text-[10px] uppercase tracking-[0.1em] font-medium"
                      style={{ color: getBorderColor(review.evaluation.responseQuality) }}
                    >
                      {review.evaluation.responseQuality}
                    </span>
                  </div>
                </summary>

                <div className="border-t border-[var(--border)] px-5 py-5 border-l-[2px]" style={{ borderColor: getBorderColor(review.evaluation.responseQuality) }}>
                  <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr),minmax(280px,0.85fr)]">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">Your answer</p>
                      <p className="mt-3 whitespace-pre-wrap text-sm font-light leading-8 text-[var(--text-primary)]">
                        {review.answer}
                      </p>
                    </div>

                    <div className="space-y-4">
                      <div className="glass-card p-4">
                        <p className="text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">AI evaluation</p>
                        <p className="mt-3 text-sm font-light leading-7 text-[var(--text-primary)]">
                          {review.evaluation.quickFeedback}
                        </p>
                        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                          <div className="rounded-none border border-[var(--border)] px-3 py-3">
                            <p className="text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">
                              Confidence
                            </p>
                            <p className="mt-2 text-xl tabular-nums font-light text-[var(--text-primary)]">
                              {review.evaluation.confidenceScore}
                            </p>
                          </div>
                          <div className="rounded-none border border-[var(--border)] px-3 py-3">
                            <p className="text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">
                              Clarity
                            </p>
                            <p className="mt-2 text-xl tabular-nums font-light text-[var(--text-primary)]">{review.evaluation.clarityScore}</p>
                          </div>
                          <div className="rounded-none border border-[var(--border)] px-3 py-3">
                            <p className="text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">
                              Depth
                            </p>
                            <p className="mt-2 text-xl tabular-nums font-light text-[var(--text-primary)]">{review.evaluation.depthScore}</p>
                          </div>
                        </div>
                      </div>

                      <div className="glass-card border-[var(--danger)]/50 bg-[var(--danger)]/10 shadow-[0_0_24px_rgba(226,75,74,0.15)] p-4">
                        <p className="text-[10px] uppercase tracking-[0.1em] text-[var(--danger)]">What Alex thought</p>
                        <p className="mt-3 text-sm font-light leading-7 text-[var(--text-primary)]">{review.alexThought}</p>
                      </div>

                      <div className="rounded-none border border-[var(--accent)]/50 bg-[var(--accent)]/10 p-4">
                        <p className="text-[10px] uppercase tracking-[0.1em] text-[var(--accent)]">Rewritten ideal answer</p>
                        <p className="mt-3 text-sm font-light leading-7 text-[var(--text-primary)]">
                          {review.rewrittenIdealAnswer}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </details>
            ))}
          </div>
        </motion.section>

        <motion.section variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } } }} className="glass-panel px-6 py-8 lg:px-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">Action Plan</p>
              <h2 className="mt-2 text-3xl font-light text-[var(--text-primary)]">Three moves for the next round</h2>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => {
                  resetSession();
                  router.push('/interview?new=1');
                }}
                onMouseEnter={() => void playHover()}
                className="inline-flex items-center justify-center border border-[var(--accent)] bg-transparent px-[40px] py-[12px] text-sm uppercase tracking-[0.15em] text-[var(--accent)] transition-colors duration-200 hover:bg-[var(--accent)] hover:text-white"
              >
                Try Again
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!shareText) {
                    return;
                  }

                  try {
                    if (navigator.share) {
                      await navigator.share({
                        title: 'Ghost Mentor Results',
                        text: shareText,
                      });
                      setShareLabel('Shared');
                      return;
                    }

                    await navigator.clipboard.writeText(shareText);
                    setShareLabel('Copied');
                  } catch {
                    setShareLabel('Share Unavailable');
                  }
                }}
                onMouseEnter={() => void playHover()}
                className="inline-flex items-center justify-center border border-[var(--accent)] bg-[var(--accent)] px-[40px] py-[12px] text-sm uppercase tracking-[0.15em] text-white transition-colors duration-200 hover:bg-[#4b8de7] hover:border-[#4b8de7]"
              >
                {shareLabel}
              </button>
            </div>
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-3">
            {sessionResult.improvements.map((improvement, index) => (
              <div
                key={improvement}
                className="relative overflow-hidden rounded-none border border-[var(--border)] bg-[var(--bg-surface)] p-5 z-0 min-h-[140px]"
              >
                <div className="absolute inset-0 z-[-1] flex items-center justify-center">
                  <span className="text-[80px] font-light leading-none tabular-nums text-[var(--text-primary)] opacity-5 select-none" style={{ fontWeight: 200 }}>
                    0{index + 1}
                  </span>
                </div>
                <p className="text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">Focus {index + 1}</p>
                <p className="mt-4 text-sm font-light leading-7 text-[var(--text-primary)]">{improvement}</p>
              </div>
            ))}
          </div>
        </motion.section>
      </motion.div>
    </main>
  );
}
