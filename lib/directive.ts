import {
  buildDemoContradictionChallenge,
  getPressureBand,
  selectInterruptionLine,
} from '@/lib/interviewHelpers';
import type {
  ClaimMemory,
  DemoState,
  EvaluationResult,
  InterviewDirective,
  PersonalityState,
} from '@/lib/types';

export const buildDirective = (
  personality: PersonalityState,
  evaluation: EvaluationResult,
  demoState: DemoState,
  questionNumber: number,
  claimMemory: ClaimMemory[],
): InterviewDirective => {
  const pressureBand = getPressureBand(personality.pressureLevel);
  let interruptionChance = personality.interruptionTrigger / 100;

  if (evaluation.interruptionCandidate) {
    interruptionChance += 0.14;
  }

  if (evaluation.isVague) {
    interruptionChance += 0.1;
  }

  if (evaluation.hasContradiction) {
    interruptionChance += 0.2;
  }

  if (personality.aggression > 60) {
    interruptionChance += 0.08;
  }

  if (personality.skepticism > 70) {
    interruptionChance += 0.08;
  }

  if (personality.patience < 30) {
    interruptionChance += 0.12;
  }

  if (questionNumber === 1) {
    interruptionChance -= 0.08;
  }

  interruptionChance = Math.max(0, Math.min(0.88, interruptionChance));

  const forcedInterruption =
    demoState.modeEnabled &&
    !demoState.interruptionDelivered &&
    questionNumber >= 2;

  const shouldInterrupt = forcedInterruption || Math.random() < interruptionChance;
  let contradictionChallenge = evaluation.contradictions[0]?.challengeLine;

  let guaranteedBeat: InterviewDirective['guaranteedBeat'] = null;

  if (
    demoState.modeEnabled &&
    !demoState.warmMomentDelivered &&
    ((questionNumber === 1 && evaluation.responseQuality !== 'poor') || questionNumber >= 2)
  ) {
    guaranteedBeat = 'warm_moment';
  }

  if (
    demoState.modeEnabled &&
    !demoState.skepticalChallengeDelivered &&
    !guaranteedBeat &&
    questionNumber >= 3
  ) {
    guaranteedBeat = 'skeptical_challenge';
  }

  if (
    demoState.modeEnabled &&
    !demoState.contradictionChallengeDelivered &&
    questionNumber >= 4 &&
    !contradictionChallenge
  ) {
    contradictionChallenge = buildDemoContradictionChallenge(claimMemory, evaluation);
  }

  const signatureMoment =
    Boolean(contradictionChallenge) &&
    (evaluation.hasContradiction ||
      (demoState.modeEnabled &&
        !demoState.intenseMomentDelivered &&
        questionNumber >= 4));

  if (
    signatureMoment &&
    demoState.modeEnabled &&
    !demoState.intenseMomentDelivered
  ) {
    guaranteedBeat = 'intense_contradiction';
  }

  if (
    demoState.modeEnabled &&
    !demoState.impressiveMomentDelivered &&
    !guaranteedBeat &&
    (
      (questionNumber >= 4 && evaluation.responseQuality !== 'poor') ||
      questionNumber >= 5
    )
  ) {
    guaranteedBeat = 'impressive_compliment';
  }

  const responseLength =
    signatureMoment
      ? 36
      : pressureBand === 'critical'
      ? 32
      : pressureBand === 'high'
        ? 48
        : pressureBand === 'rising'
          ? 68
          : 92;

  const initialDelayMs =
    signatureMoment
      ? 860
      : shouldInterrupt || contradictionChallenge
        ? 110
      : personality.responsePacing === 'cutting'
        ? 160
        : personality.responsePacing === 'pressured'
          ? 260
          : 520;

  const chunkDelayMs =
    signatureMoment
      ? 40
      : shouldInterrupt
      ? 10
      : personality.responsePacing === 'cutting'
        ? 14
        : personality.responsePacing === 'pressured'
          ? 24
          : 42;

  return {
    shouldInterrupt,
    interruptionLine: shouldInterrupt ? selectInterruptionLine(evaluation) : undefined,
    contradictionChallenge,
    pressureBand,
    responsePacing: personality.responsePacing,
    responseLength,
    initialDelayMs,
    chunkDelayMs,
    sentenceDelayMs: signatureMoment ? 260 : 0,
    freezeTypingMs: signatureMoment ? 680 : 0,
    signatureMoment,
    guaranteedBeat,
  };
};
