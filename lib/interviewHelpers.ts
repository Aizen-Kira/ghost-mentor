import { INTERRUPTION_LIBRARY } from '@/lib/prompts';
import type { ClaimMemory, EvaluationResult, PressureBand } from '@/lib/types';

export const computeQualityScore = (evaluation: EvaluationResult) =>
  Math.round(
    (evaluation.confidenceScore + evaluation.clarityScore + evaluation.depthScore) / 3,
  );

export const getPressureBand = (pressureLevel: number): PressureBand => {
  if (pressureLevel >= 82) {
    return 'critical';
  }

  if (pressureLevel >= 62) {
    return 'high';
  }

  if (pressureLevel >= 34) {
    return 'rising';
  }

  return 'low';
};

export const pickFrom = (items: readonly string[]) =>
  items[Math.floor(Math.random() * items.length)] ?? items[0];

export const shortenClaim = (statement: string) => {
  const trimmed = statement.trim();

  if (trimmed.length <= 92) {
    return trimmed;
  }

  return `${trimmed.slice(0, 89).trimEnd()}...`;
};

export const hasIssue = (evaluation: EvaluationResult, fragment: string) =>
  evaluation.responseIssues.some((issue) => issue.includes(fragment));

export const selectInterruptionLine = (evaluation: EvaluationResult) => {
  if (evaluation.hasContradiction || evaluation.contradictions.length > 0) {
    return pickFrom(INTERRUPTION_LIBRARY.contradiction);
  }

  if (hasIssue(evaluation, 'ownership')) {
    return pickFrom(INTERRUPTION_LIBRARY.ownership);
  }

  if (hasIssue(evaluation, 'repet')) {
    return pickFrom(INTERRUPTION_LIBRARY.repetitive);
  }

  return pickFrom(INTERRUPTION_LIBRARY.vague);
};

export const buildDemoContradictionChallenge = (
  claimMemory: ClaimMemory[],
  evaluation: EvaluationResult,
) => {
  const candidateClaim = [...claimMemory]
    .reverse()
    .find((claim) => claim.type === 'ownership' || claim.type === 'leadership');

  if (!candidateClaim) {
    return evaluation.isVague
      ? 'Earlier you sounded more certain. Right now it feels slippery. Which version should I believe?'
      : 'Your story shifted. Slow down and tell me what was actually yours.';
  }

  return `Earlier you said "${shortenClaim(candidateClaim.statement)}." Now it sounds less direct. Which is it?`;
};
