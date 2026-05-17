import type { EvaluationResult, MoodType, PersonalityState, ResponsePacing } from '@/lib/types';

const clamp = (value: number, min = 0, max = 100) =>
  Math.min(max, Math.max(min, Math.round(value)));

const derivePressureLevel = ({
  aggression,
  skepticism,
  patience,
}: Pick<PersonalityState, 'aggression' | 'skepticism' | 'patience'>) =>
  clamp(aggression * 0.4 + skepticism * 0.3 + (100 - patience) * 0.3);

const deriveInterruptionTrigger = ({
  aggression,
  skepticism,
  patience,
}: Pick<PersonalityState, 'aggression' | 'skepticism' | 'patience'>) =>
  clamp(aggression * 0.38 + skepticism * 0.42 + (100 - patience) * 0.2);

const deriveResponsePacing = (pressureLevel: number): ResponsePacing => {
  if (pressureLevel >= 78) {
    return 'cutting';
  }

  if (pressureLevel >= 48) {
    return 'pressured';
  }

  return 'measured';
};

const deriveMood = (
  state: Pick<PersonalityState, 'warmth' | 'aggression' | 'skepticism' | 'patience' | 'dominance'>,
  confidenceScore: number,
): MoodType => {
  if (state.patience < 22 || state.aggression > 82) {
    return 'hostile';
  }

  if (state.warmth > 78 && confidenceScore > 82 && state.skepticism < 45) {
    return 'quietly_impressed';
  }

  if (state.skepticism > 78 && state.patience < 36) {
    return 'impatient';
  }

  if (state.skepticism > 70 && confidenceScore < 58) {
    return 'doubtful';
  }

  if (state.dominance > 68 && state.skepticism > 56) {
    return 'intensely_analytical';
  }

  if (state.warmth > 58 && state.skepticism < 42) {
    return 'curious';
  }

  if (state.warmth > 65 && state.aggression < 30) {
    return 'warm';
  }

  if (state.skepticism > 60 && state.patience > 40) {
    return 'skeptical';
  }

  if (state.patience < 40 && state.aggression < 60) {
    return 'cold';
  }

  return 'neutral';
};

export const DEFAULT_PERSONALITY_STATE: PersonalityState = {
  patience: 80,
  skepticism: 20,
  warmth: 50,
  aggression: 10,
  dominance: 40,
  currentMood: 'neutral',
  pressureLevel: 16,
  interruptionTrigger: 16,
  trustScore: 58,
  responsePacing: 'measured',
};

export function applyDeltas(
  current: PersonalityState,
  deltas: EvaluationResult['personalityDeltas'],
  lastConfidenceScore: number,
): PersonalityState {
  const nextValues = {
    patience: clamp(current.patience + deltas.patience),
    skepticism: clamp(current.skepticism + deltas.skepticism),
    warmth: clamp(current.warmth + deltas.warmth),
    aggression: clamp(current.aggression + deltas.aggression),
    dominance: clamp(current.dominance + deltas.dominance),
  };

  const confidenceScore = clamp(lastConfidenceScore);
  const pressureLevel = derivePressureLevel(nextValues);
  const currentMood = deriveMood(nextValues, confidenceScore);

  return {
    ...nextValues,
    currentMood,
    pressureLevel,
    interruptionTrigger: deriveInterruptionTrigger(nextValues),
    trustScore: current.trustScore,
    responsePacing: deriveResponsePacing(pressureLevel),
  };
}
