import { getInterviewQuestion } from '@/lib/prompts';
import type {
  ClaimMemory,
  EvaluationResult,
  InterviewDirective,
  Message,
  PersonalityState,
} from '@/lib/types';

const clamp = (value: number, min = 0, max = 100) =>
  Math.min(max, Math.max(min, Math.round(value)));

const hashText = (value: string) => {
  let hash = 2166136261;

  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return hash >>> 0;
};

const pick = <T>(items: readonly T[], seed: string) =>
  items[hashText(seed) % items.length];

const countMatches = (value: string, pattern: RegExp) =>
  value.match(pattern)?.length ?? 0;

const sentenceCase = (value: string) => {
  const trimmed = value.trim();

  if (!trimmed) {
    return trimmed;
  }

  return `${trimmed.charAt(0).toUpperCase()}${trimmed.slice(1)}`;
};

const getResponseQuality = (
  confidenceScore: number,
  clarityScore: number,
  depthScore: number,
): EvaluationResult['responseQuality'] => {
  const average = (confidenceScore + clarityScore + depthScore) / 3;

  if (average >= 82) {
    return 'excellent';
  }

  if (average >= 68) {
    return 'good';
  }

  if (average >= 48) {
    return 'average';
  }

  return 'poor';
};

const buildDeltas = (
  quality: EvaluationResult['responseQuality'],
  isVague: boolean,
  hasContradiction: boolean,
): EvaluationResult['personalityDeltas'] => {
  if (hasContradiction) {
    return {
      patience: -14,
      skepticism: 18,
      warmth: -10,
      aggression: 16,
      dominance: 8,
    };
  }

  if (quality === 'excellent') {
    return {
      patience: 5,
      skepticism: -8,
      warmth: 10,
      aggression: -8,
      dominance: 2,
    };
  }

  if (quality === 'good') {
    return {
      patience: 2,
      skepticism: -3,
      warmth: 5,
      aggression: -3,
      dominance: 1,
    };
  }

  if (quality === 'average') {
    return {
      patience: isVague ? -6 : -3,
      skepticism: isVague ? 8 : 5,
      warmth: -3,
      aggression: isVague ? 6 : 3,
      dominance: 2,
    };
  }

  return {
    patience: -12,
    skepticism: 14,
    warmth: -8,
    aggression: 12,
    dominance: 5,
  };
};

const getTrustDelta = (
  quality: EvaluationResult['responseQuality'],
  isVague: boolean,
  hasContradiction: boolean,
) => {
  if (hasContradiction) {
    return -14;
  }

  if (quality === 'excellent') {
    return 10;
  }

  if (quality === 'good') {
    return 5;
  }

  if (quality === 'average') {
    return isVague ? -5 : -2;
  }

  return -10;
};

const getFirstUsefulSentence = (answer: string) =>
  answer
    .split(/[.!?]\s+/)
    .map((entry) => entry.trim())
    .find((entry) => entry.length >= 18)
    ?.slice(0, 220) ?? answer.trim().slice(0, 220);

export function fallbackEvaluate({
  userMessage,
  knownClaims,
}: {
  userMessage: string;
  conversationContext: string;
  knownClaims: ClaimMemory[];
  questionNumber: number;
}): EvaluationResult {
  const answer = userMessage.trim();
  const lower = answer.toLowerCase();
  const wordCount = answer.split(/\s+/).filter(Boolean).length;
  const hasMetric = /\b\d+(\.\d+)?%?\b|\b(ms|qps|rps|latency|users|requests|million|billion|x)\b/i.test(answer);
  const ownershipHits = countMatches(lower, /\b(i|my|me|owned|led|built|designed|decided|implemented|debugged)\b/g);
  const teamOnlyHits = countMatches(lower, /\b(we|team|they|everyone)\b/g);
  const technicalHits = countMatches(
    lower,
    /\b(cache|database|queue|latency|throughput|api|index|shard|replica|consistency|availability|failure|schema|service|thread|process|memory|lock|redis|kafka|sql|nosql)\b/g,
  );
  const tradeoffHits = countMatches(
    lower,
    /\b(tradeoff|because|therefore|however|but|risk|cost|benefit|failure mode|bottleneck|constraint|scale|measure|metric)\b/g,
  );
  const hedgingHits = countMatches(lower, /\b(maybe|probably|kind of|sort of|basically|stuff|things|etc|somehow)\b/g);
  const isVeryShort = wordCount < 22;
  const isVague =
    isVeryShort ||
    hedgingHits >= 2 ||
    (!hasMetric && technicalHits < 2 && tradeoffHits < 1);

  const priorOwnershipClaim = [...knownClaims]
    .reverse()
    .find((claim) => claim.type === 'ownership' || claim.type === 'leadership');
  const hasContradiction =
    Boolean(priorOwnershipClaim) &&
    (/\b(i didn'?t|not me|wasn'?t mine|mostly the team|someone else)\b/i.test(lower) ||
      (teamOnlyHits >= ownershipHits + 3 && ownershipHits === 0));

  const confidenceScore = clamp(
    34 + Math.min(wordCount, 90) * 0.34 + ownershipHits * 5 + (hasMetric ? 10 : 0) - hedgingHits * 6,
  );
  const clarityScore = clamp(
    38 + Math.min(wordCount, 70) * 0.28 + tradeoffHits * 5 + (answer.includes('\n') ? 4 : 0) - hedgingHits * 5,
  );
  const depthScore = clamp(
    32 + technicalHits * 7 + tradeoffHits * 6 + (hasMetric ? 12 : 0) + Math.min(wordCount, 90) * 0.18,
  );
  const responseQuality = getResponseQuality(confidenceScore, clarityScore, depthScore);
  const responseIssues = [
    isVeryShort ? 'underdeveloped answer' : null,
    !hasMetric ? 'missing metrics' : null,
    ownershipHits === 0 && teamOnlyHits > 0 ? 'generic ownership' : null,
    technicalHits < 2 ? 'thin technical detail' : null,
    tradeoffHits < 1 ? 'unclear tradeoffs' : null,
    hasContradiction ? 'ownership contradiction' : null,
  ].filter((issue): issue is string => Boolean(issue));
  const rememberedClaim = getFirstUsefulSentence(answer);
  const extractedClaims = rememberedClaim
    ? [
        {
          type: ownershipHits > 0 ? ('ownership' as const) : technicalHits > 1 ? ('technical' as const) : ('impact' as const),
          statement: sentenceCase(rememberedClaim),
          normalized: rememberedClaim.toLowerCase().replace(/[^a-z0-9\s]/g, '').slice(0, 120),
          confidence: clamp((confidenceScore + clarityScore) / 2),
        },
      ]
    : [];
  const contradictionChallenge =
    hasContradiction && priorOwnershipClaim
      ? `Earlier you said "${priorOwnershipClaim.statement.slice(0, 92)}." Now you are backing away from ownership. Which version is true?`
      : '';
  const personalityDeltas = buildDeltas(responseQuality, isVague, hasContradiction);

  return {
    confidenceScore,
    clarityScore,
    depthScore,
    hasContradiction,
    isVague,
    quickFeedback:
      responseQuality === 'excellent'
        ? 'Strong signal: clear ownership, real detail, and credible tradeoff reasoning.'
        : responseQuality === 'good'
          ? 'Useful signal, but the answer still needs sharper evidence.'
          : isVague
            ? 'The answer stayed too broad for a high-trust interview.'
            : 'Some signal came through, but the reasoning did not fully land.',
    responseQuality,
    personalityDeltas,
    extractedClaims,
    contradictions: hasContradiction && priorOwnershipClaim
      ? [
          {
            previousClaimId: priorOwnershipClaim.id,
            previousStatement: priorOwnershipClaim.statement,
            newStatement: sentenceCase(rememberedClaim),
            challengeLine: contradictionChallenge,
            severity: 82,
          },
        ]
      : [],
    responseIssues,
    interruptionCandidate: isVague || hasContradiction || responseQuality === 'poor',
    trustDelta: getTrustDelta(responseQuality, isVague, hasContradiction),
    idealAnswerRewrite:
      'I would open with the decision I personally owned, name the constraint, explain the tradeoff, and attach one measurable result so the claim is easy to trust.',
    alexThought:
      responseQuality === 'excellent'
        ? 'Alex saw enough concrete signal to keep pushing at a higher bar.'
        : hasContradiction
          ? 'Alex stopped trusting the ownership story and started checking the facts.'
          : isVague
            ? 'Alex heard motion, but not enough proof.'
            : 'Alex saw some useful signal, but wanted a cleaner chain of reasoning.',
  };
}

export function fallbackChat({
  messages,
  personalityState,
  questionNumber,
  interviewerDirective,
  evaluation,
}: {
  messages: Message[];
  personalityState: PersonalityState;
  questionNumber: number;
  interviewerDirective: InterviewDirective;
  evaluation: EvaluationResult;
}): string {
  const latestAnswer = [...messages].reverse().find((message) => message.role === 'user')?.content ?? '';
  const seed = `${questionNumber}:${personalityState.currentMood}:${evaluation.responseQuality}:${latestAnswer}`;
  const nextQuestion = questionNumber <= 6 ? getInterviewQuestion(questionNumber, personalityState) : null;
  const opening =
    interviewerDirective.contradictionChallenge ??
    (interviewerDirective.shouldInterrupt && interviewerDirective.interruptionLine
      ? interviewerDirective.interruptionLine
      : null);
  const qualityReaction = {
    poor: [
      'That is not enough signal.',
      'I am not convinced by that.',
      'That answer is too thin.',
    ],
    average: [
      'There is a usable point in there, but it is buried.',
      'Some of that makes sense, but it still feels under-specified.',
      'I can follow the direction, not the proof yet.',
    ],
    good: [
      'Okay, that is more concrete.',
      'That is a better answer.',
      'Now there is some real signal.',
    ],
    excellent: [
      'Okay. That is strong.',
      'That is the clearest thing you have said so far.',
      'Good. That answer actually gives me something to evaluate.',
    ],
  } satisfies Record<EvaluationResult['responseQuality'], readonly string[]>;
  const issue = evaluation.responseIssues[0];
  const pressureLine =
    personalityState.pressureLevel >= 72
      ? pick(
          [
            'I am going to push harder because the details matter here.',
            'Slow down and make the ownership precise.',
            'Do not hide behind generalities now.',
          ],
          seed,
        )
      : issue
        ? `The weak spot is ${issue}.`
        : pick(
            [
              'Keep the answer tied to a decision, a tradeoff, and a result.',
              'Stay specific and I will keep following.',
              'The bar here is whether the story survives scrutiny.',
            ],
            seed,
          );
  const guaranteedBeat =
    interviewerDirective.guaranteedBeat === 'warm_moment'
      ? 'Okay, that is better.'
      : interviewerDirective.guaranteedBeat === 'impressive_compliment'
        ? "That's the clearest signal so far."
        : interviewerDirective.guaranteedBeat === 'skeptical_challenge'
          ? 'I still want proof, not a polished summary.'
          : null;
  const parts = [
    opening,
    guaranteedBeat,
    pick(qualityReaction[evaluation.responseQuality], seed),
    pressureLine,
    nextQuestion ? `Next question: ${nextQuestion}` : 'We will stop there. I have enough signal to score this round.',
  ].filter(Boolean);

  return parts.join(' ');
}
