import type {
  ClaimMemory,
  ContradictionRecord,
  PersonalityState,
  PressureMoment,
  ResponseReview,
  SessionResult,
} from '@/lib/types';

export const clamp = (value: number, min = 0, max = 100) =>
  Math.min(max, Math.max(min, Math.round(value)));

export const average = (values: number[]) => {
  if (values.length === 0) {
    return 0;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
};

export const uniquePush = (bucket: string[], value: string) => {
  if (!bucket.includes(value)) {
    bucket.push(value);
  }
};

export const createClaimId = (index: number) => `claim-${index + 1}`;
export const createContradictionId = (index: number) => `contradiction-${index + 1}`;

export const buildFinalScores = (
  reviews: ResponseReview[],
  personalityHistory: PersonalityState[],
): SessionResult['finalScores'] => {
  const confidence = clamp(average(reviews.map((review) => review.evaluation.confidenceScore)));
  const clarity = clamp(average(reviews.map((review) => review.evaluation.clarityScore)));
  const technicalDepth = clamp(average(reviews.map((review) => review.evaluation.depthScore)));
  const averagePressure = average(personalityHistory.map((entry) => entry.pressureLevel));
  const hostileMoments = personalityHistory.filter((entry) => entry.currentMood === 'hostile').length;
  const contradictionPenalty = reviews.filter((review) => review.evaluation.hasContradiction).length * 7;
  const vaguenessPenalty = reviews.filter((review) => review.evaluation.isVague).length * 5;

  const composure = clamp(
    100 - averagePressure * 0.65 - hostileMoments * 6 - contradictionPenalty * 0.2,
  );
  const communication = clamp(
    confidence * 0.45 + clarity * 0.55 - contradictionPenalty * 0.35 - vaguenessPenalty * 0.25,
  );
  const overall = clamp(
    confidence * 0.2 +
      clarity * 0.2 +
      technicalDepth * 0.25 +
      composure * 0.15 +
      communication * 0.2,
  );

  return {
    confidence,
    clarity,
    technicalDepth,
    composure,
    communication,
    overall,
  };
};

export const buildStrengths = (
  reviews: ResponseReview[],
  finalScores: SessionResult['finalScores'],
) => {
  const strengths: string[] = [];
  const vagueCount = reviews.filter((review) => review.evaluation.isVague).length;
  const contradictionCount = reviews.filter((review) => review.evaluation.hasContradiction).length;

  if (finalScores.confidence >= 74) {
    uniquePush(strengths, 'You projected conviction and made your points land with authority.');
  }

  if (finalScores.clarity >= 74) {
    uniquePush(strengths, 'Your answers were structured well and easy to follow under pressure.');
  }

  if (finalScores.technicalDepth >= 74) {
    uniquePush(
      strengths,
      'You brought enough technical detail to sound credible instead of staying at buzzword level.',
    );
  }

  if (finalScores.composure >= 70) {
    uniquePush(strengths, 'You held your shape even when the interviewer became noticeably colder.');
  }

  if (vagueCount <= 1 && contradictionCount === 0) {
    uniquePush(strengths, 'Your answers stayed mostly consistent, which helped the interviewer trust you faster.');
  }

  if (strengths.length === 0) {
    uniquePush(strengths, 'You kept engaging through six rounds, which already shows useful interview stamina.');
  }

  const fallbackStrengths = [
    'You stayed in the conversation instead of retreating when the tone sharpened.',
    'Your answers created enough signal to move the interviewer emotionally in real time.',
    'You showed the raw material for stronger interviews once structure and specificity improve.',
  ];

  for (const fallback of fallbackStrengths) {
    if (strengths.length >= 3) {
      break;
    }

    uniquePush(strengths, fallback);
  }

  return strengths.slice(0, 3);
};

export const buildImprovements = (
  reviews: ResponseReview[],
  finalScores: SessionResult['finalScores'],
) => {
  const improvements: string[] = [];
  const vagueCount = reviews.filter((review) => review.evaluation.isVague).length;
  const contradictionCount = reviews.filter((review) => review.evaluation.hasContradiction).length;

  if (finalScores.confidence < 68) {
    uniquePush(
      improvements,
      'State your conclusion earlier, then defend it with one concrete example instead of easing into it.',
    );
  }

  if (finalScores.clarity < 68) {
    uniquePush(
      improvements,
      'Use a tighter structure: situation, decision, tradeoff, and result so your answers land faster.',
    );
  }

  if (finalScores.technicalDepth < 68) {
    uniquePush(
      improvements,
      'Add implementation details like scale limits, failure modes, metrics, and tradeoffs to sound more credible.',
    );
  }

  if (vagueCount > 0) {
    uniquePush(
      improvements,
      'Replace broad claims with one concrete metric, engineering choice, or failure lesson in every answer.',
    );
  }

  if (contradictionCount > 0) {
    uniquePush(
      improvements,
      'Keep your ownership story consistent so the interviewer never has to question what you actually did.',
    );
  }

  if (finalScores.composure < 60) {
    uniquePush(
      improvements,
      'Practice two-second pauses before answering so pressure does not turn your response thin or defensive.',
    );
  }

  if (improvements.length < 3) {
    uniquePush(
      improvements,
      'Turn every big claim into evidence by naming the system, the tradeoff, and the impact.',
    );
  }

  return improvements.slice(0, 3);
};

export const buildPressureSpikeMoments = (
  history: PersonalityState[],
  reviews: ResponseReview[],
): PressureMoment[] => {
  const moments: PressureMoment[] = [];

  for (let index = 1; index < history.length; index += 1) {
    const current = history[index];
    const previous = history[index - 1];
    const delta = current.pressureLevel - previous.pressureLevel;

    if (delta >= 10 || current.pressureLevel >= 72) {
      const review = reviews[Math.min(index - 1, reviews.length - 1)];
      moments.push({
        questionNumber: review?.questionNumber ?? index,
        pressureLevel: current.pressureLevel,
        summary:
          review?.evaluation.hasContradiction
            ? 'Pressure spiked when the ownership story stopped sounding consistent.'
            : review?.evaluation.isVague
              ? 'Pressure rose when the answer turned broad and under-specified.'
              : 'Pressure rose because the interviewer sensed weak tradeoff reasoning.',
      });
    }
  }

  return moments.slice(0, 4);
};

export const buildCommunicationPatternAnalysis = (
  reviews: ResponseReview[],
  contradictions: ContradictionRecord[],
) => {
  const avgConfidence = average(reviews.map((review) => review.evaluation.confidenceScore));
  const avgClarity = average(reviews.map((review) => review.evaluation.clarityScore));
  const vagueCount = reviews.filter((review) => review.evaluation.isVague).length;

  if (contradictions.length > 0) {
    return 'Your communication pattern broke whenever ownership became ambiguous. Alex trusted you more when you named your exact contribution and less when the story widened into team language.';
  }

  if (avgConfidence >= 72 && avgClarity >= 72) {
    return 'Your communication pattern was direct and fairly composed. The strongest moments came when you made a point quickly, then backed it with one concrete detail.';
  }

  if (vagueCount >= 2) {
    return 'Your pattern leaned broad under pressure. When you slowed down and named a real decision, the interview felt stronger immediately.';
  }

  return 'Your communication pattern had useful signal, but it became thinner when the interviewer pushed for specifics. More concrete evidence would make the same ideas feel much more credible.';
};

export const buildTrustCollapseMoments = (reviews: ResponseReview[]) =>
  reviews
    .filter((review) => review.evaluation.trustDelta <= -8)
    .sort((left, right) => left.evaluation.trustDelta - right.evaluation.trustDelta)
    .slice(0, 3)
    .map(
      (review) =>
        `Question ${review.questionNumber}: trust dropped when ${review.evaluation.quickFeedback.toLowerCase()}`,
    );

export const buildStrongestAnswerMoment = (reviews: ResponseReview[]) => {
  const strongest = [...reviews].sort((left, right) => {
    const leftScore =
      left.evaluation.confidenceScore + left.evaluation.clarityScore + left.evaluation.depthScore;
    const rightScore =
      right.evaluation.confidenceScore + right.evaluation.clarityScore + right.evaluation.depthScore;

    return rightScore - leftScore;
  })[0];

  if (!strongest) {
    return 'No strongest answer moment was captured.';
  }

  return `Your strongest moment was Question ${strongest.questionNumber}, when the answer sounded most credible under pressure: ${strongest.evaluation.quickFeedback}`;
};

export const buildWeakestConfidenceMoment = (reviews: ResponseReview[]) => {
  const weakest = [...reviews].sort(
    (left, right) => left.evaluation.confidenceScore - right.evaluation.confidenceScore,
  )[0];

  if (!weakest) {
    return 'No weak confidence moment was captured.';
  }

  return `Your weakest confidence moment was Question ${weakest.questionNumber}. That answer sounded least certain and gave Alex the most room to doubt you.`;
};

export const buildWeakestComposureMoment = (reviews: ResponseReview[]) => {
  const weakest = [...reviews].sort(
    (left, right) => right.pressureAfterAnswer - left.pressureAfterAnswer,
  )[0];

  if (!weakest) {
    return 'No composure drop was captured.';
  }

  return `Your composure looked weakest after Question ${weakest.questionNumber}, when pressure hit ${weakest.pressureAfterAnswer}/100 and the conversation became least forgiving.`;
};

export const buildContradictionImpactAnalysis = (
  contradictions: ContradictionRecord[],
  reviews: ResponseReview[],
) => {
  if (contradictions.length === 0) {
    return 'Your story stayed coherent enough that Alex never had a reason to openly challenge whether you were changing the facts.';
  }

  const contradictionReview = reviews.find((review) => review.evaluation.hasContradiction);

  if (!contradictionReview) {
    return 'A contradiction was detected, and it immediately weakened interviewer trust.';
  }

  return `Once the ownership story shifted in Question ${contradictionReview.questionNumber}, trust collapsed quickly. Alex stopped evaluating potential and started checking whether your claims were reliable at all.`;
};

export const dedupeClaims = (
  existingClaims: ClaimMemory[],
  incomingClaims: ResponseReview['evaluation']['extractedClaims'],
  messageId: string,
  questionNumber: number,
) => {
  const knownNormalizations = new Set(existingClaims.map((claim) => claim.normalized));
  const freshClaims: ClaimMemory[] = [];

  for (const claim of incomingClaims) {
    const normalized = claim.normalized.trim().toLowerCase();

    if (!claim.statement.trim() || !normalized || knownNormalizations.has(normalized)) {
      continue;
    }

    knownNormalizations.add(normalized);
    freshClaims.push({
      id: createClaimId(existingClaims.length + freshClaims.length),
      type: claim.type,
      statement: claim.statement.trim(),
      normalized,
      confidence: clamp(claim.confidence),
      questionNumber,
      messageId,
    });
  }

  return freshClaims;
};
