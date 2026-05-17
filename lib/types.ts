export type MoodType =
  | 'neutral'
  | 'warm'
  | 'skeptical'
  | 'cold'
  | 'hostile'
  | 'curious'
  | 'impatient'
  | 'doubtful'
  | 'intensely_analytical'
  | 'quietly_impressed';

export type ResponsePacing = 'measured' | 'pressured' | 'cutting';

export type PressureBand = 'low' | 'rising' | 'high' | 'critical';

export type ClaimType =
  | 'leadership'
  | 'ownership'
  | 'technical'
  | 'timeline'
  | 'impact';

export interface ClaimMemory {
  id: string;
  type: ClaimType;
  statement: string;
  normalized: string;
  confidence: number;
  questionNumber: number;
  messageId: string;
}

export interface ContradictionRecord {
  id: string;
  previousClaimId?: string;
  previousStatement: string;
  newStatement: string;
  challengeLine: string;
  severity: number;
  questionNumber: number;
}

export interface PressureMoment {
  questionNumber: number;
  pressureLevel: number;
  summary: string;
}

export interface DemoState {
  modeEnabled: boolean;
  warmMomentDelivered: boolean;
  interruptionDelivered: boolean;
  pressureSpikeDelivered: boolean;
  skepticalChallengeDelivered: boolean;
  contradictionChallengeDelivered: boolean;
  intenseMomentDelivered: boolean;
  impressiveMomentDelivered: boolean;
}

export interface PersonalityState {
  patience: number;
  skepticism: number;
  warmth: number;
  aggression: number;
  dominance: number;
  currentMood: MoodType;
  pressureLevel: number;
  interruptionTrigger: number;
  trustScore: number;
  responsePacing: ResponsePacing;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  qualityScore?: number;
  mood?: MoodType;
  interruption?: boolean;
}

export interface EvaluationResult {
  confidenceScore: number;
  clarityScore: number;
  depthScore: number;
  hasContradiction: boolean;
  isVague: boolean;
  quickFeedback: string;
  responseQuality: 'poor' | 'average' | 'good' | 'excellent';
  personalityDeltas: {
    patience: number;
    skepticism: number;
    warmth: number;
    aggression: number;
    dominance: number;
  };
  extractedClaims: Array<{
    type: ClaimType;
    statement: string;
    normalized: string;
    confidence: number;
  }>;
  contradictions: Array<{
    previousClaimId?: string;
    previousStatement: string;
    newStatement: string;
    challengeLine: string;
    severity: number;
  }>;
  responseIssues: string[];
  interruptionCandidate: boolean;
  trustDelta: number;
  idealAnswerRewrite: string;
  alexThought: string;
}

export interface ResponseReview {
  messageId: string;
  questionNumber: number;
  question: string;
  answer: string;
  evaluation: EvaluationResult;
  idealAnswer: string;
  rewrittenIdealAnswer: string;
  alexThought: string;
  pressureAfterAnswer: number;
  trustAfterAnswer: number;
  interruptionUsed: boolean;
  moodAfterAnswer: MoodType;
}

export interface SessionResult {
  messages: Message[];
  personalityHistory: PersonalityState[];
  finalScores: {
    confidence: number;
    clarity: number;
    technicalDepth: number;
    composure: number;
    communication: number;
    overall: number;
  };
  improvements: string[];
  strengths: string[];
  claimMemory: ClaimMemory[];
  contradictions: ContradictionRecord[];
  pressureSpikeMoments: PressureMoment[];
  trustCollapseMoments: string[];
  strongestAnswerMoment: string;
  weakestConfidenceMoment: string;
  weakestComposureMoment: string;
  communicationPatternAnalysis: string;
  contradictionImpactAnalysis: string;
  interviewerTrustScore: number;
  rewrittenIdealAnswer: string;
  alexThought: string;
}

export interface InterviewDirective {
  shouldInterrupt: boolean;
  interruptionLine?: string;
  contradictionChallenge?: string;
  pressureBand: PressureBand;
  responsePacing: ResponsePacing;
  responseLength: number;
  initialDelayMs: number;
  chunkDelayMs: number;
  sentenceDelayMs?: number;
  freezeTypingMs?: number;
  signatureMoment?: boolean;
  guaranteedBeat?:
    | 'warm_moment'
    | 'skeptical_challenge'
    | 'intense_contradiction'
    | 'impressive_compliment'
    | null;
}
