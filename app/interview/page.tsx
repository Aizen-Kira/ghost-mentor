'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useShallow } from 'zustand/react/shallow';

import { ChatBubble } from '@/components/ChatBubble';
import { MoodBadge } from '@/components/MoodBadge';
import { PersonalityPanel } from '@/components/PersonalityPanel';
import { PressureMeter } from '@/components/PressureMeter';
import { TypingIndicator } from '@/components/TypingIndicator';
import { buildDirective } from '@/lib/directive';
import { fallbackChat, fallbackEvaluate } from '@/lib/fallback';
import { computeQualityScore } from '@/lib/interviewHelpers';
import {
  buildContext,
  buildOpeningMessage,
  getIdealAnswerSuggestion,
  getInterviewQuestion,
} from '@/lib/prompts';
import type {
  EvaluationResult,
  InterviewDirective,
  Message,
  PersonalityState,
} from '@/lib/types';
import { useCinematicAudio } from '@/lib/useCinematicAudio';
import { useInterviewStore } from '@/store/interviewStore';

const qualityStyles: Record<EvaluationResult['responseQuality'], string> = {
  poor: 'border-danger/25 bg-danger/10 text-danger',
  average: 'border-warning/25 bg-warning/10 text-warning',
  good: 'border-success/25 bg-success/10 text-success',
  excellent: 'border-accent/25 bg-accent/10 text-accent',
};

const readAssistantStream = async (
  stream: ReadableStream<Uint8Array>,
  onChunk: (value: string) => void,
) => {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let fullText = '';

  while (true) {
    const { done, value } = await reader.read();

    if (done) {
      break;
    }

    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split('\n\n');
    buffer = events.pop() ?? '';

    for (const event of events) {
      const line = event
        .split('\n')
        .map((entry) => entry.trim())
        .find((entry) => entry.startsWith('data:'));

      if (!line) {
        continue;
      }

      const payload = line.replace(/^data:\s*/, '');

      if (payload === '[DONE]') {
        continue;
      }

      const chunk = JSON.parse(payload) as string;
      fullText += chunk;
      onChunk(fullText);
    }
  }

  return fullText.trim();
};

const sleep = (delayMs: number) =>
  new Promise((resolve) => {
    window.setTimeout(resolve, delayMs);
  });

const streamFallbackAssistantText = async (
  content: string,
  onChunk: (value: string) => void,
  directive: InterviewDirective,
) => {
  const words = content.split(/(\s+)/);
  let streamed = '';
  const delayMs = Math.max(8, Math.min(26, directive.chunkDelayMs));

  for (const word of words) {
    streamed += word;
    onChunk(streamed);

    if (word.trim()) {
      await sleep(delayMs);
    }
  }

  return streamed.trim();
};

export default function InterviewPage() {
  const router = useRouter();
  const chatViewportRef = useRef<HTMLDivElement | null>(null);
  const hasInitializedRef = useRef(false);
  const redirectTimeoutRef = useRef<number>();
  const interruptionTimeoutRef = useRef<number>();
  const signatureMomentTimeoutRef = useRef<number>();

  const { messages, isLoading } = useInterviewStore(
    useShallow((state) => ({
      messages: state.messages,
      isLoading: state.isLoading,
    })),
  );
  const { personality, personalityHistory } = useInterviewStore(
    useShallow((state) => ({
      personality: state.personality,
      personalityHistory: state.personalityHistory,
    })),
  );
  const { questionNumber, latestEvaluation, claimMemory, demoState } = useInterviewStore(
    useShallow((state) => ({
      questionNumber: state.questionNumber,
      latestEvaluation: state.latestEvaluation,
      claimMemory: state.claimMemory,
      demoState: state.demoState,
    })),
  );
  const {
    addMessage,
    advanceQuestion,
    applyDemoPressureSpike,
    completeSession,
    markDemoBeat,
    recordEvaluation,
    resetSession,
    restorePersistedSession,
    setDemoMode,
    setLoading,
    updateMessageMeta,
    updatePersonality,
  } = useInterviewStore(
    useShallow((state) => ({
      addMessage: state.addMessage,
      advanceQuestion: state.advanceQuestion,
      applyDemoPressureSpike: state.applyDemoPressureSpike,
      completeSession: state.completeSession,
      markDemoBeat: state.markDemoBeat,
      recordEvaluation: state.recordEvaluation,
      resetSession: state.resetSession,
      restorePersistedSession: state.restorePersistedSession,
      setDemoMode: state.setDemoMode,
      setLoading: state.setLoading,
      updateMessageMeta: state.updateMessageMeta,
      updatePersonality: state.updatePersonality,
    })),
  );

  const {
    audioEnabled,
    playHover,
    playInterruption,
    playPressurePulse,
    playTypingTick,
    setAudioEnabled,
  } = useCinematicAudio();

  const [input, setInput] = useState('');
  const [streamedAssistantText, setStreamedAssistantText] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [interruptionFlash, setInterruptionFlash] = useState(false);
  const [typingFrozen, setTypingFrozen] = useState(false);
  const [signatureMomentActive, setSignatureMomentActive] = useState(false);
  const pressureDelta = useMemo(
    () =>
      personalityHistory.length > 1
        ? personalityHistory[personalityHistory.length - 1].pressureLevel -
          personalityHistory[personalityHistory.length - 2].pressureLevel
        : 0,
    [personalityHistory],
  );

  useEffect(() => {
    if (hasInitializedRef.current) {
      return;
    }

    hasInitializedRef.current = true;
    const params = new URLSearchParams(window.location.search);
    const demoModeEnabled =
      params.get('demo') === '1' || params.get('mode') === 'demo';
    const shouldStartFresh =
      params.get('new') === '1' || params.get('reset') === '1';

    if (!shouldStartFresh && restorePersistedSession()) {
      if (useInterviewStore.getState().isComplete) {
        router.replace('/results');
      }

      return;
    }

    resetSession();
    setDemoMode(demoModeEnabled);
    addMessage({
      id: crypto.randomUUID(),
      role: 'assistant',
      content: buildOpeningMessage(),
      timestamp: new Date(),
      mood: 'neutral',
    });
  }, [addMessage, resetSession, restorePersistedSession, router, setDemoMode]);

  useEffect(() => {
    chatViewportRef.current?.scrollTo({
      top: chatViewportRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages, streamedAssistantText, isLoading]);

  useEffect(() => {
    return () => {
      if (redirectTimeoutRef.current) {
        window.clearTimeout(redirectTimeoutRef.current);
      }

      if (interruptionTimeoutRef.current) {
        window.clearTimeout(interruptionTimeoutRef.current);
      }

      if (signatureMomentTimeoutRef.current) {
        window.clearTimeout(signatureMomentTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!streamedAssistantText || typingFrozen) {
      return;
    }

    void playTypingTick();
  }, [playTypingTick, streamedAssistantText, typingFrozen]);

  useEffect(() => {
    if (pressureDelta >= 12) {
      void playPressurePulse();
    }
  }, [playPressurePulse, pressureDelta]);

  const handleSend = async () => {
    const trimmedInput = input.trim();

    if (!trimmedInput || isLoading) {
      return;
    }

    const currentQuestionText = getInterviewQuestion(questionNumber, personality);
    const userMessageId = crypto.randomUUID();
    const userMessage: Message = {
      id: userMessageId,
      role: 'user',
      content: trimmedInput,
      timestamp: new Date(),
    };
    const currentConversation = [...messages, userMessage];

    addMessage(userMessage);
    setInput('');
    setErrorMessage(null);
    setLoading(true);
    setStreamedAssistantText('');

    const isFinalQuestion = questionNumber >= 6;
    const nextQuestionNumber = questionNumber + 1;
    let evaluationForFallback: EvaluationResult | null = null;
    let directiveForFallback: InterviewDirective | null = null;
    let personalityForFallback: PersonalityState | null = null;
    let stateAppliedForTurn = false;
    let assistantAddedForTurn = false;

    const markDirectiveBeats = (
      directive: InterviewDirective,
      evaluation: EvaluationResult,
      nextPersonality: PersonalityState,
    ) => {
      if (directive.shouldInterrupt) {
        markDemoBeat('interruptionDelivered');
      }

      if (directive.guaranteedBeat === 'warm_moment') {
        markDemoBeat('warmMomentDelivered');
      }

      if (directive.guaranteedBeat === 'skeptical_challenge' || evaluation.hasContradiction) {
        markDemoBeat('skepticalChallengeDelivered');
      }

      if (directive.contradictionChallenge) {
        markDemoBeat('contradictionChallengeDelivered');
      }

      if (directive.signatureMoment) {
        markDemoBeat('intenseMomentDelivered');
      }

      if (
        directive.guaranteedBeat === 'impressive_compliment' ||
        nextPersonality.currentMood === 'quietly_impressed' ||
        evaluation.responseQuality === 'excellent'
      ) {
        markDemoBeat('impressiveMomentDelivered');
      }
    };

    const finishTurn = () => {
      setStreamedAssistantText('');
      setTypingFrozen(false);
      setSignatureMomentActive(false);
      setLoading(false);

      if (!isFinalQuestion) {
        advanceQuestion();
      } else {
        completeSession();
        redirectTimeoutRef.current = window.setTimeout(() => {
          router.push('/results');
        }, 2000);
      }
    };

    try {
      const evaluationResponse = await fetch('/api/evaluate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userMessage: trimmedInput,
          conversationContext: buildContext(currentConversation, currentQuestionText, personality),
          knownClaims: claimMemory,
        }),
      });

      if (!evaluationResponse.ok) {
        throw new Error('Unable to evaluate your response.');
      }

      const evaluation = (await evaluationResponse.json()) as EvaluationResult;
      evaluationForFallback = evaluation;
      const qualityScore = computeQualityScore(evaluation);

      updatePersonality(
        evaluation.personalityDeltas,
        evaluation.confidenceScore,
        evaluation.trustDelta,
      );

      if (
        demoState.modeEnabled &&
        !useInterviewStore.getState().demoState.pressureSpikeDelivered &&
        questionNumber >= 2
      ) {
        applyDemoPressureSpike(evaluation.confidenceScore);
      }

      const nextPersonality = useInterviewStore.getState().personality;
      const nextDemoState = useInterviewStore.getState().demoState;
      personalityForFallback = nextPersonality;
      const directive = buildDirective(
        nextPersonality,
        evaluation,
        nextDemoState,
        questionNumber,
        claimMemory,
      );
      directiveForFallback = directive;

      recordEvaluation({
        messageId: userMessageId,
        questionNumber,
        question: currentQuestionText,
        answer: trimmedInput,
        evaluation,
        idealAnswer: getIdealAnswerSuggestion(questionNumber),
        rewrittenIdealAnswer: evaluation.idealAnswerRewrite,
        alexThought: evaluation.alexThought,
        pressureAfterAnswer: nextPersonality.pressureLevel,
        trustAfterAnswer: nextPersonality.trustScore,
        interruptionUsed: directive.shouldInterrupt,
        moodAfterAnswer: nextPersonality.currentMood,
      });

      updateMessageMeta(userMessageId, {
        qualityScore,
        mood: nextPersonality.currentMood,
      });
      stateAppliedForTurn = true;

      const chatResponse = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: currentConversation,
          personalityState: nextPersonality,
          questionNumber: nextQuestionNumber,
          interviewerDirective: directive,
          contradictionChallenges: evaluation.contradictions.map(
            (entry) => entry.challengeLine,
          ),
        }),
      });

      if (!chatResponse.ok || !chatResponse.body) {
        throw new Error('Unable to continue the interview.');
      }

      if (directive.signatureMoment) {
        setSignatureMomentActive(true);
        setTypingFrozen(true);
        setInterruptionFlash(true);
        void playInterruption();

        if (interruptionTimeoutRef.current) {
          window.clearTimeout(interruptionTimeoutRef.current);
        }

        interruptionTimeoutRef.current = window.setTimeout(() => {
          setInterruptionFlash(false);
        }, 640);

        if (signatureMomentTimeoutRef.current) {
          window.clearTimeout(signatureMomentTimeoutRef.current);
        }

        signatureMomentTimeoutRef.current = window.setTimeout(() => {
          setTypingFrozen(false);
        }, directive.freezeTypingMs ?? 680);
      }

      const assistantMessage = await readAssistantStream(chatResponse.body, setStreamedAssistantText);

      addMessage({
        id: crypto.randomUUID(),
        role: 'assistant',
        content: assistantMessage,
        timestamp: new Date(),
        mood: nextPersonality.currentMood,
        interruption: directive.shouldInterrupt,
      });
      assistantAddedForTurn = true;

      if (directive.shouldInterrupt) {
        setInterruptionFlash(true);
        void playInterruption();

        if (interruptionTimeoutRef.current) {
          window.clearTimeout(interruptionTimeoutRef.current);
        }

        interruptionTimeoutRef.current = window.setTimeout(() => {
          setInterruptionFlash(false);
        }, 480);
      }

      markDirectiveBeats(directive, evaluation, nextPersonality);
      finishTurn();
    } catch (error) {
      if (assistantAddedForTurn || useInterviewStore.getState().isComplete) {
        setLoading(false);
        setStreamedAssistantText('');
        setTypingFrozen(false);
        setSignatureMomentActive(false);
        return;
      }

      try {
        setErrorMessage('Live AI connection dropped. Continuing with deterministic demo fallback.');

        let evaluation = evaluationForFallback;
        let nextPersonality = personalityForFallback;
        let directive = directiveForFallback;

        if (!evaluation) {
          evaluation = fallbackEvaluate({
            userMessage: trimmedInput,
            conversationContext: buildContext(currentConversation, currentQuestionText, personality),
            knownClaims: claimMemory,
            questionNumber,
          });
          evaluationForFallback = evaluation;
        }

        if (!stateAppliedForTurn) {
          const qualityScore = computeQualityScore(evaluation);

          updatePersonality(
            evaluation.personalityDeltas,
            evaluation.confidenceScore,
            evaluation.trustDelta,
          );

          if (
            demoState.modeEnabled &&
            !useInterviewStore.getState().demoState.pressureSpikeDelivered &&
            questionNumber >= 2
          ) {
            applyDemoPressureSpike(evaluation.confidenceScore);
          }

          nextPersonality = useInterviewStore.getState().personality;
          const nextDemoState = useInterviewStore.getState().demoState;
          directive = buildDirective(
            nextPersonality,
            evaluation,
            nextDemoState,
            questionNumber,
            claimMemory,
          );

          recordEvaluation({
            messageId: userMessageId,
            questionNumber,
            question: currentQuestionText,
            answer: trimmedInput,
            evaluation,
            idealAnswer: getIdealAnswerSuggestion(questionNumber),
            rewrittenIdealAnswer: evaluation.idealAnswerRewrite,
            alexThought: evaluation.alexThought,
            pressureAfterAnswer: nextPersonality.pressureLevel,
            trustAfterAnswer: nextPersonality.trustScore,
            interruptionUsed: directive.shouldInterrupt,
            moodAfterAnswer: nextPersonality.currentMood,
          });

          updateMessageMeta(userMessageId, {
            qualityScore,
            mood: nextPersonality.currentMood,
          });
          stateAppliedForTurn = true;
        }

        nextPersonality = nextPersonality ?? useInterviewStore.getState().personality;
        directive = directive ?? buildDirective(
          nextPersonality,
          evaluation,
          useInterviewStore.getState().demoState,
          questionNumber,
          claimMemory,
        );

        if (directive.signatureMoment) {
          setSignatureMomentActive(true);
          setTypingFrozen(true);
          setInterruptionFlash(true);
          void playInterruption();

          if (interruptionTimeoutRef.current) {
            window.clearTimeout(interruptionTimeoutRef.current);
          }

          interruptionTimeoutRef.current = window.setTimeout(() => {
            setInterruptionFlash(false);
          }, 640);

          if (signatureMomentTimeoutRef.current) {
            window.clearTimeout(signatureMomentTimeoutRef.current);
          }

          signatureMomentTimeoutRef.current = window.setTimeout(() => {
            setTypingFrozen(false);
          }, directive.freezeTypingMs ?? 680);
        }

        const fallbackAssistantMessage = fallbackChat({
          messages: currentConversation,
          personalityState: nextPersonality,
          questionNumber: nextQuestionNumber,
          interviewerDirective: directive,
          evaluation,
        });
        const assistantMessage = await streamFallbackAssistantText(
          fallbackAssistantMessage,
          setStreamedAssistantText,
          directive,
        );

        addMessage({
          id: crypto.randomUUID(),
          role: 'assistant',
          content: assistantMessage,
          timestamp: new Date(),
          mood: nextPersonality.currentMood,
          interruption: directive.shouldInterrupt,
        });

        if (directive.shouldInterrupt) {
          setInterruptionFlash(true);
          void playInterruption();

          if (interruptionTimeoutRef.current) {
            window.clearTimeout(interruptionTimeoutRef.current);
          }

          interruptionTimeoutRef.current = window.setTimeout(() => {
            setInterruptionFlash(false);
          }, 480);
        }

        markDirectiveBeats(directive, evaluation, nextPersonality);
        finishTurn();
      } catch (fallbackError) {
        setLoading(false);
        setStreamedAssistantText('');
        setTypingFrozen(false);
        setSignatureMomentActive(false);
        setErrorMessage(
          fallbackError instanceof Error
            ? fallbackError.message
            : error instanceof Error
              ? error.message
              : 'Something went wrong.',
        );
        addMessage({
          id: crypto.randomUUID(),
          role: 'assistant',
          content:
            'We hit a snag continuing the interview. Reset and try again once the API connection is ready.',
          timestamp: new Date(),
          mood: personality.currentMood,
        });
      }
    }
  };

  const currentPrompt = getInterviewQuestion(questionNumber, personality);
  const liveConfidence = latestEvaluation?.confidenceScore ?? 50;
  const lastQuality = latestEvaluation?.responseQuality;

  return (
    <main className="relative min-h-screen overflow-hidden bg-background px-4 py-4 lg:px-6 lg:py-6">
      <div className="absolute inset-0 bg-mesh opacity-50" />
      <motion.div
        className="pointer-events-none absolute inset-0 bg-danger/20"
        animate={{
          opacity:
            signatureMomentActive
              ? [0, 0.22, 0.1, 0]
              : interruptionFlash
                ? [0, 0.42, 0]
                : 0,
        }}
        transition={{ duration: signatureMomentActive ? 0.82 : 0.45, ease: 'easeOut' }}
      />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative mx-auto flex min-h-screen max-w-[1550px] flex-col border-x border-[var(--border)] xl:grid xl:grid-cols-[18rem,minmax(0,1fr),18rem] xl:divide-x xl:divide-[var(--border)]"
      >
        <motion.aside
          className="flex flex-col gap-6 glass-panel border-0 border-r rounded-none xl:border-r-[var(--border)] xl:bg-black/20 p-6"
          animate={{ y: [0, -2, 0] }}
          transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut' }}
        >
          <div>
            <motion.div
              className="flex h-[56px] w-[56px] items-center justify-center rounded-full border border-[var(--accent)] bg-[var(--bg-base)] text-lg font-semibold text-[var(--accent)] relative z-10"
              animate={{
                boxShadow: typingFrozen
                  ? '0 0 40px rgba(226,75,74,0.35)'
                  : isLoading
                    ? ['0 0 0 rgba(59,125,216,0)', '0 0 40px rgba(59,125,216,0.4)', '0 0 0 rgba(59,125,216,0)']
                    : '0 0 0 rgba(0,0,0,0)',
                scale: typingFrozen
                  ? 0.98
                  : isLoading
                    ? [1, 1.02, 1]
                    : 1,
                opacity: typingFrozen ? 0.78 : 1,
              }}
              transition={
                typingFrozen
                  ? { duration: 0.22 }
                  : isLoading
                    ? { duration: 1.4, repeat: Infinity }
                    : { duration: 0.2 }
              }
            >
              AC
            </motion.div>
            <h1 className="mt-4 text-3xl font-light text-[var(--text-primary)]">Alex Chen</h1>
            <p className="mt-1 text-sm text-[var(--text-muted)]">Senior Engineer @ Google</p>
          </div>

          <MoodBadge mood={personality.currentMood} />

          <div className="h-px bg-[var(--border)]" />

          <div>
            <p className="text-xs uppercase tracking-[0.24em] text-white/45">Personality drift</p>
            <div className="mt-4">
              <PersonalityPanel personality={personality} />
            </div>
          </div>

          <div className="mt-auto border border-[var(--border)] bg-transparent p-4">
            <p className="text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">Current question</p>
            <p className="mt-3 text-sm leading-7 text-[var(--text-primary)]">{currentPrompt}</p>
          </div>
        </motion.aside>

        <motion.section
          className="flex min-h-[640px] flex-col overflow-hidden bg-transparent"
          animate={{ y: [0, 1, 0] }}
          transition={{ duration: 7.2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <div className="border-b border-[var(--border)] px-6 py-5">
            <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">Live interview</p>
                <h2 className="mt-2 text-3xl font-light text-[var(--text-primary)]">Emotional pressure simulation</h2>
              </div>
              <p className="max-w-md text-sm font-light leading-7 text-[var(--text-muted)]">
                Alex is tracking ownership, consistency, tradeoffs, and whether your story still holds under scrutiny.
              </p>
            </div>
          </div>

          <div ref={chatViewportRef} className="flex-1 space-y-5 overflow-y-auto px-6 py-6">
            {messages.map((message, index) => (
              <ChatBubble
                key={message.id}
                message={message}
                isLatest={index === messages.length - 1 && !streamedAssistantText}
              />
            ))}

            {streamedAssistantText ? (
              <ChatBubble
                message={{
                  id: 'streaming-assistant',
                  role: 'assistant',
                  content: streamedAssistantText,
                  timestamp: new Date(),
                  mood: personality.currentMood,
                }}
                isLatest
              />
            ) : null}

            {isLoading && !streamedAssistantText ? (
              <TypingIndicator
                mood={personality.currentMood}
                pacing={personality.responsePacing}
                frozen={typingFrozen}
              />
            ) : null}
          </div>

          <div className="border-t border-[var(--border)] bg-transparent">
            <div className="p-4">
              <textarea
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    void handleSend();
                  }
                }}
                placeholder="Type your answer..."
                rows={5}
                className="w-full resize-none bg-transparent px-3 py-3 text-sm leading-7 text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] transition-colors rounded-lg focus:bg-white/5"
              />

              <div className="mt-3 flex flex-col gap-3 border-t border-[var(--border)] pt-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">
                  Enter to send. Shift + Enter for newline.
                </p>

                <button
                  type="button"
                  onClick={() => void handleSend()}
                  onMouseEnter={() => void playHover()}
                  disabled={isLoading || !input.trim()}
                  className="text-[var(--accent)] transition hover:text-[#4b8de7] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isLoading ? '...' : (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
                  )}
                </button>
              </div>
            </div>

            {errorMessage ? (
              <p className="mt-3 text-sm text-danger">{errorMessage}</p>
            ) : null}
          </div>
        </motion.section>

        <motion.aside
          className="flex flex-col gap-6 bg-transparent p-6"
          animate={{ y: [0, 2, 0] }}
          transition={{ duration: 6.9, repeat: Infinity, ease: 'easeInOut' }}
        >
          <div className="border-l-[4px] border-[var(--accent)] pl-3">
            <p className="text-[10px] uppercase tracking-[0.1em] text-[var(--text-muted)]">Live Analysis</p>
          </div>

          <button
            type="button"
            onClick={() => setAudioEnabled(!audioEnabled)}
            onMouseEnter={() => void playHover()}
            className="inline-flex w-fit items-center border border-[var(--border)] bg-transparent px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--text-muted)] transition hover:border-[var(--accent)]"
          >
            {audioEnabled ? 'Sound On' : 'Sound Off'}
          </button>

          <PressureMeter
            pressure={personality.pressureLevel}
            mood={personality.currentMood}
            spikeMagnitude={pressureDelta}
            interruptionActive={interruptionFlash}
          />

          <div className="rounded-none border border-[var(--border)] bg-transparent p-4">
            <p className="text-xs uppercase tracking-[0.24em] text-white/45">Confidence score</p>
            <motion.p
              key={liveConfidence}
              initial={{ opacity: 0.7, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-3 font-[family-name:var(--font-display)] text-5xl text-white"
            >
              {liveConfidence}
            </motion.p>
          </div>

          <div className="rounded-none border border-[var(--border)] bg-transparent p-4">
            <p className="text-xs uppercase tracking-[0.24em] text-white/45">Interviewer trust</p>
            <motion.p
              key={personality.trustScore}
              initial={{ opacity: 0.7, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-3 font-[family-name:var(--font-display)] text-4xl text-white"
            >
              {personality.trustScore}
            </motion.p>
          </div>

          <div className="rounded-none border border-[var(--border)] bg-transparent p-4">
            <p className="text-xs uppercase tracking-[0.24em] text-white/45">Question counter</p>
            <p className="mt-3 text-3xl text-white">Q{questionNumber} of 6</p>
            <p className="mt-2 text-sm leading-7 text-white/48">
              Pacing {personality.responsePacing}. Mood transitions recorded: {personalityHistory.length - 1}
            </p>
            {demoState.modeEnabled ? (
              <p className="mt-2 text-xs uppercase tracking-[0.2em] text-danger/85">
                Demo mode armed
              </p>
            ) : null}
          </div>

          <div className="rounded-none border border-[var(--border)] bg-transparent p-4">
            <p className="text-xs uppercase tracking-[0.24em] text-white/45">Last response</p>
            {lastQuality ? (
              <span
                className={`mt-3 inline-flex rounded-full border px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.22em] ${qualityStyles[lastQuality]}`}
              >
                {lastQuality}
              </span>
            ) : (
              <p className="mt-3 text-sm text-white/45">Awaiting your first answer.</p>
            )}
            {latestEvaluation?.responseIssues.length ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {latestEvaluation.responseIssues.slice(0, 3).map((issue) => (
                  <span
                    key={issue}
                    className="rounded-full border border-white/10 bg-white/[0.03] px-2 py-1 text-[10px] uppercase tracking-[0.18em] text-white/45"
                  >
                    {issue}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        </motion.aside>
      </motion.div>
    </main>
  );
}
