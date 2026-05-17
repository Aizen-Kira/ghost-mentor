import { NextResponse } from 'next/server';
import OpenAI from 'openai';

import { buildEvaluationPrompt } from '@/lib/prompts';
import type { ClaimMemory, ClaimType, EvaluationResult } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface EvaluateRequestBody {
  userMessage?: string;
  conversationContext?: string;
  knownClaims?: ClaimMemory[];
}

const clamp = (value: number, min: number, max: number) => {
  if (!Number.isFinite(value)) {
    return min;
  }

  return Math.min(max, Math.max(min, Math.round(value)));
};

const extractJsonObject = (content: string) => {
  const start = content.indexOf('{');
  const end = content.lastIndexOf('}');

  if (start === -1 || end === -1 || end <= start) {
    throw new Error('No JSON object found.');
  }

  return content.slice(start, end + 1);
};

const validateEvaluationResult = (value: unknown): EvaluationResult => {
  if (!value || typeof value !== 'object') {
    throw new Error('Evaluation payload is not an object.');
  }

  const candidate = value as Record<string, unknown>;
  const personalityDeltas = candidate.personalityDeltas;

  if (!personalityDeltas || typeof personalityDeltas !== 'object') {
    throw new Error('Missing personality deltas.');
  }

  const deltaCandidate = personalityDeltas as Record<string, unknown>;
  const responseQuality = candidate.responseQuality;

  if (
    responseQuality !== 'poor' &&
    responseQuality !== 'average' &&
    responseQuality !== 'good' &&
    responseQuality !== 'excellent'
  ) {
    throw new Error('Invalid response quality.');
  }

  const parseClaimType = (value: unknown): ClaimType => {
    if (
      value === 'leadership' ||
      value === 'ownership' ||
      value === 'technical' ||
      value === 'timeline' ||
      value === 'impact'
    ) {
      return value;
    }

    return 'technical';
  };

  const extractedClaims = Array.isArray(candidate.extractedClaims)
    ? candidate.extractedClaims
        .filter((claim) => claim && typeof claim === 'object')
        .map((claim) => {
          const claimCandidate = claim as Record<string, unknown>;

          return {
            type: parseClaimType(claimCandidate.type),
            statement:
              typeof claimCandidate.statement === 'string'
                ? claimCandidate.statement.trim().slice(0, 220)
                : '',
            normalized:
              typeof claimCandidate.normalized === 'string'
                ? claimCandidate.normalized.trim().toLowerCase().slice(0, 120)
                : '',
            confidence: clamp(Number(claimCandidate.confidence ?? 0), 0, 100),
          };
        })
    : [];

  const contradictions = Array.isArray(candidate.contradictions)
    ? candidate.contradictions
        .filter((entry) => entry && typeof entry === 'object')
        .map((entry) => {
          const contradictionCandidate = entry as Record<string, unknown>;

          return {
            previousClaimId:
              typeof contradictionCandidate.previousClaimId === 'string'
                ? contradictionCandidate.previousClaimId.trim()
                : undefined,
            previousStatement:
              typeof contradictionCandidate.previousStatement === 'string'
                ? contradictionCandidate.previousStatement.trim().slice(0, 220)
                : '',
            newStatement:
              typeof contradictionCandidate.newStatement === 'string'
                ? contradictionCandidate.newStatement.trim().slice(0, 220)
                : '',
            challengeLine:
              typeof contradictionCandidate.challengeLine === 'string'
                ? contradictionCandidate.challengeLine.trim().slice(0, 140)
                : '',
            severity: clamp(Number(contradictionCandidate.severity ?? 0), 0, 100),
          };
        })
    : [];

  const responseIssues = Array.isArray(candidate.responseIssues)
    ? candidate.responseIssues
        .filter((issue): issue is string => typeof issue === 'string')
        .map((issue) => issue.trim().toLowerCase().slice(0, 40))
        .filter(Boolean)
    : [];

  return {
    confidenceScore: clamp(Number(candidate.confidenceScore ?? 0), 0, 100),
    clarityScore: clamp(Number(candidate.clarityScore ?? 0), 0, 100),
    depthScore: clamp(Number(candidate.depthScore ?? 0), 0, 100),
    hasContradiction: Boolean(candidate.hasContradiction),
    isVague: Boolean(candidate.isVague),
    quickFeedback:
      typeof candidate.quickFeedback === 'string'
        ? candidate.quickFeedback.trim().slice(0, 240)
        : 'Give a clearer, more evidence-backed answer.',
    responseQuality,
    personalityDeltas: {
      patience: clamp(Number(deltaCandidate.patience ?? 0), -20, 10),
      skepticism: clamp(Number(deltaCandidate.skepticism ?? 0), -15, 20),
      warmth: clamp(Number(deltaCandidate.warmth ?? 0), -15, 20),
      aggression: clamp(Number(deltaCandidate.aggression ?? 0), -15, 20),
      dominance: clamp(Number(deltaCandidate.dominance ?? 0), -10, 10),
    },
    extractedClaims,
    contradictions,
    responseIssues,
    interruptionCandidate: Boolean(candidate.interruptionCandidate),
    trustDelta: clamp(Number(candidate.trustDelta ?? 0), -18, 12),
    idealAnswerRewrite:
      typeof candidate.idealAnswerRewrite === 'string'
        ? candidate.idealAnswerRewrite.trim().slice(0, 420)
        : 'Open with a clearer conclusion, then support it with specific technical detail.',
    alexThought:
      typeof candidate.alexThought === 'string'
        ? candidate.alexThought.trim().slice(0, 220)
        : 'There was not enough specific signal in that answer.',
  };
};

export async function POST(request: Request) {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return NextResponse.json({ error: 'Missing OPENAI_API_KEY.' }, { status: 500 });
  }

  try {
    const openai = new OpenAI({ apiKey });
    const body = (await request.json()) as EvaluateRequestBody;

    if (!body.userMessage || typeof body.userMessage !== 'string') {
      return NextResponse.json({ error: 'userMessage is required.' }, { status: 400 });
    }

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      temperature: 0.25,
      max_tokens: 700,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content:
            'You rigorously evaluate engineering interview answers with contradiction awareness and return structured JSON.',
        },
        {
          role: 'user',
          content: buildEvaluationPrompt(
            body.userMessage,
            body.conversationContext ?? 'No prior context.',
            Array.isArray(body.knownClaims) ? body.knownClaims : [],
          ),
        },
      ],
    });

    const rawContent = completion.choices[0]?.message?.content ?? '{}';
    const parsed = JSON.parse(extractJsonObject(rawContent)) as unknown;
    const evaluation = validateEvaluationResult(parsed);

    return NextResponse.json(evaluation);
  } catch {
    return NextResponse.json(
      { error: 'Unable to evaluate the response.' },
      { status: 500 },
    );
  }
}
