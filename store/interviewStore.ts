'use client';

import { create } from 'zustand';

import { DEFAULT_PERSONALITY_STATE, applyDeltas } from '@/lib/personalityEngine';
import {
  buildCommunicationPatternAnalysis,
  buildContradictionImpactAnalysis,
  buildFinalScores,
  buildImprovements,
  buildPressureSpikeMoments,
  buildStrengths,
  buildStrongestAnswerMoment,
  buildTrustCollapseMoments,
  buildWeakestComposureMoment,
  buildWeakestConfidenceMoment,
  clamp,
  createContradictionId,
  dedupeClaims,
} from '@/lib/sessionBuilder';
import type {
  ClaimMemory,
  ContradictionRecord,
  DemoState,
  EvaluationResult,
  Message,
  PersonalityState,
  ResponseReview,
  SessionResult,
} from '@/lib/types';

interface InterviewState {
  messages: Message[];
  personality: PersonalityState;
  personalityHistory: PersonalityState[];
  questionNumber: number;
  sessionResult: SessionResult | null;
  isLoading: boolean;
  isComplete: boolean;
  latestEvaluation: EvaluationResult | null;
  answerReviews: ResponseReview[];
  claimMemory: ClaimMemory[];
  contradictions: ContradictionRecord[];
  demoState: DemoState;
  addMessage: (msg: Message) => void;
  updateMessageMeta: (
    messageId: string,
    patch: Partial<Pick<Message, 'qualityScore' | 'mood' | 'interruption'>>,
  ) => void;
  recordEvaluation: (review: ResponseReview) => void;
  updatePersonality: (
    deltas: EvaluationResult['personalityDeltas'],
    confidenceScore: number,
    trustDelta: number,
  ) => void;
  applyDemoPressureSpike: (confidenceScore: number) => void;
  setDemoMode: (enabled: boolean) => void;
  markDemoBeat: (
    beat:
      | 'warmMomentDelivered'
      | 'interruptionDelivered'
      | 'pressureSpikeDelivered'
      | 'skepticalChallengeDelivered'
      | 'contradictionChallengeDelivered'
      | 'intenseMomentDelivered'
      | 'impressiveMomentDelivered',
  ) => void;
  setLoading: (val: boolean) => void;
  advanceQuestion: () => void;
  completeSession: () => void;
  resetSession: () => void;
  restorePersistedSession: () => boolean;
}

type PersistedInterviewState = Pick<
  InterviewState,
  | 'messages'
  | 'personality'
  | 'personalityHistory'
  | 'questionNumber'
  | 'sessionResult'
  | 'isComplete'
  | 'latestEvaluation'
  | 'answerReviews'
  | 'claimMemory'
  | 'contradictions'
  | 'demoState'
>;

interface PersistedInterviewPayload {
  version: 1;
  savedAt: string;
  state: PersistedInterviewState;
}

const SESSION_STORAGE_KEY = 'ghost-mentor-latest-session';

const initialDemoState: DemoState = {
  modeEnabled: false,
  warmMomentDelivered: false,
  interruptionDelivered: false,
  pressureSpikeDelivered: false,
  skepticalChallengeDelivered: false,
  contradictionChallengeDelivered: false,
  intenseMomentDelivered: false,
  impressiveMomentDelivered: false,
};

const initialState = {
  messages: [] as Message[],
  personality: DEFAULT_PERSONALITY_STATE,
  personalityHistory: [DEFAULT_PERSONALITY_STATE],
  questionNumber: 1,
  sessionResult: null as SessionResult | null,
  isLoading: false,
  isComplete: false,
  latestEvaluation: null as EvaluationResult | null,
  answerReviews: [] as ResponseReview[],
  claimMemory: [] as ClaimMemory[],
  contradictions: [] as ContradictionRecord[],
  demoState: initialDemoState,
};

const isBrowser = () => typeof window !== 'undefined';

const reviveMessageDates = (messages: Message[]) =>
  messages.map((message) => ({
    ...message,
    timestamp: new Date(message.timestamp),
  }));

const normalizePersistedState = (value: unknown): PersistedInterviewState | null => {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const payload = value as Partial<PersistedInterviewPayload>;

  if (payload.version !== 1 || !payload.state || typeof payload.state !== 'object') {
    return null;
  }

  const state = payload.state as Partial<PersistedInterviewState>;

  if (
    !Array.isArray(state.messages) ||
    !state.personality ||
    typeof state.personality !== 'object' ||
    !Array.isArray(state.personalityHistory) ||
    typeof state.questionNumber !== 'number' ||
    !Array.isArray(state.answerReviews) ||
    !Array.isArray(state.claimMemory) ||
    !Array.isArray(state.contradictions) ||
    !state.demoState ||
    typeof state.demoState !== 'object'
  ) {
    return null;
  }

  return {
    messages: reviveMessageDates(state.messages),
    personality: state.personality,
    personalityHistory: state.personalityHistory,
    questionNumber: clamp(state.questionNumber, 1, 6),
    sessionResult: state.sessionResult
      ? {
          ...state.sessionResult,
          messages: reviveMessageDates(state.sessionResult.messages),
        }
      : null,
    isComplete: Boolean(state.isComplete),
    latestEvaluation: state.latestEvaluation ?? null,
    answerReviews: state.answerReviews,
    claimMemory: state.claimMemory,
    contradictions: state.contradictions,
    demoState: state.demoState,
  };
};

const readPersistedSession = () => {
  if (!isBrowser()) {
    return null;
  }

  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);

    if (!raw) {
      return null;
    }

    return normalizePersistedState(JSON.parse(raw));
  } catch {
    window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
    return null;
  }
};

const persistSession = (state: InterviewState) => {
  if (!isBrowser()) {
    return;
  }

  if (
    state.messages.length === 0 &&
    state.answerReviews.length === 0 &&
    !state.sessionResult &&
    !state.isComplete
  ) {
    return;
  }

  const payload: PersistedInterviewPayload = {
    version: 1,
    savedAt: new Date().toISOString(),
    state: {
      messages: state.messages,
      personality: state.personality,
      personalityHistory: state.personalityHistory,
      questionNumber: state.questionNumber,
      sessionResult: state.sessionResult,
      isComplete: state.isComplete,
      latestEvaluation: state.latestEvaluation,
      answerReviews: state.answerReviews,
      claimMemory: state.claimMemory,
      contradictions: state.contradictions,
      demoState: state.demoState,
    },
  };

  try {
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Storage can fail in private modes or quota edge cases; the interview should keep running.
  }
};

const clearPersistedSession = () => {
  if (!isBrowser()) {
    return;
  }

  try {
    window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage cleanup failures; reset still applies in memory.
  }
};

export const useInterviewStore = create<InterviewState>((set) => ({
  ...initialState,
  addMessage: (msg) =>
    set((state) => ({
      messages: [...state.messages, msg],
    })),
  updateMessageMeta: (messageId, patch) =>
    set((state) => ({
      messages: state.messages.map((message) =>
        message.id === messageId ? { ...message, ...patch } : message,
      ),
    })),
  recordEvaluation: (review) =>
    set((state) => {
      const newClaims = dedupeClaims(
        state.claimMemory,
        review.evaluation.extractedClaims,
        review.messageId,
        review.questionNumber,
      );
      const contradictions: ContradictionRecord[] = review.evaluation.contradictions
        .filter(
          (entry) =>
            entry.previousStatement.trim() &&
            entry.newStatement.trim() &&
            entry.challengeLine.trim(),
        )
        .map((entry, index) => ({
          id: createContradictionId(state.contradictions.length + index),
          previousClaimId: entry.previousClaimId?.trim() || undefined,
          previousStatement: entry.previousStatement.trim(),
          newStatement: entry.newStatement.trim(),
          challengeLine: entry.challengeLine.trim(),
          severity: clamp(entry.severity, 1, 100),
          questionNumber: review.questionNumber,
        }));

      return {
        latestEvaluation: review.evaluation,
        answerReviews: [...state.answerReviews, review],
        claimMemory: [...state.claimMemory, ...newClaims],
        contradictions: [...state.contradictions, ...contradictions],
      };
    }),
  updatePersonality: (deltas, confidenceScore, trustDelta) =>
    set((state) => {
      const nextState = applyDeltas(state.personality, deltas, confidenceScore);

      return {
        personality: {
          ...nextState,
          trustScore: clamp(state.personality.trustScore + trustDelta),
        },
        personalityHistory: [
          ...state.personalityHistory,
          {
            ...nextState,
            trustScore: clamp(state.personality.trustScore + trustDelta),
          },
        ],
      };
    }),
  applyDemoPressureSpike: (confidenceScore) =>
    set((state) => {
      if (!state.demoState.modeEnabled || state.demoState.pressureSpikeDelivered) {
        return {};
      }

      const nextState = applyDeltas(
        state.personality,
        {
          patience: -12,
          skepticism: 10,
          warmth: -8,
          aggression: 16,
          dominance: 8,
        },
        confidenceScore,
      );

      const trustScore = clamp(state.personality.trustScore - 7);

      return {
        personality: {
          ...nextState,
          trustScore,
        },
        personalityHistory: [
          ...state.personalityHistory,
          {
            ...nextState,
            trustScore,
          },
        ],
        demoState: {
          ...state.demoState,
          pressureSpikeDelivered: true,
        },
      };
    }),
  setDemoMode: (enabled) =>
    set((state) => ({
      demoState: enabled
        ? {
            ...state.demoState,
            modeEnabled: true,
          }
        : {
            ...initialDemoState,
          },
    })),
  markDemoBeat: (beat) =>
    set((state) => ({
      demoState: {
        ...state.demoState,
        [beat]: true,
      },
    })),
  setLoading: (val) =>
    set({
      isLoading: val,
    }),
  advanceQuestion: () =>
    set((state) => ({
      questionNumber: Math.min(state.questionNumber + 1, 6),
    })),
  completeSession: () =>
    set((state) => {
      const finalScores = buildFinalScores(state.answerReviews, state.personalityHistory);
      const weakestReview = [...state.answerReviews].sort(
        (left, right) => left.evaluation.confidenceScore - right.evaluation.confidenceScore,
      )[0];
      const sessionResult: SessionResult = {
        messages: state.messages,
        personalityHistory: state.personalityHistory,
        finalScores,
        improvements: buildImprovements(state.answerReviews, finalScores),
        strengths: buildStrengths(state.answerReviews, finalScores),
        claimMemory: state.claimMemory,
        contradictions: state.contradictions,
        pressureSpikeMoments: buildPressureSpikeMoments(state.personalityHistory, state.answerReviews),
        trustCollapseMoments: buildTrustCollapseMoments(state.answerReviews),
        strongestAnswerMoment: buildStrongestAnswerMoment(state.answerReviews),
        weakestConfidenceMoment: buildWeakestConfidenceMoment(state.answerReviews),
        weakestComposureMoment: buildWeakestComposureMoment(state.answerReviews),
        communicationPatternAnalysis: buildCommunicationPatternAnalysis(
          state.answerReviews,
          state.contradictions,
        ),
        contradictionImpactAnalysis: buildContradictionImpactAnalysis(
          state.contradictions,
          state.answerReviews,
        ),
        interviewerTrustScore: state.personality.trustScore,
        rewrittenIdealAnswer:
          weakestReview?.rewrittenIdealAnswer ??
          'No rewritten ideal answer was generated for this session.',
        alexThought:
          weakestReview?.alexThought ??
          'Alex never had enough signal to form a sharp internal reaction.',
      };

      return {
        sessionResult,
        isComplete: true,
        isLoading: false,
      };
    }),
  resetSession: () =>
    set(() => {
      clearPersistedSession();

      return {
        ...initialState,
        personality: { ...DEFAULT_PERSONALITY_STATE },
        personalityHistory: [{ ...DEFAULT_PERSONALITY_STATE }],
        demoState: { ...initialDemoState },
      };
    }),
  restorePersistedSession: () => {
    const persisted = readPersistedSession();

    if (!persisted) {
      return false;
    }

    set({
      ...persisted,
      isLoading: false,
    });

    return true;
  },
}));

if (isBrowser()) {
  useInterviewStore.subscribe((state) => {
    persistSession(state);
  });
}
