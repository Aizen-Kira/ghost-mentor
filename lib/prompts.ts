import type { ClaimMemory, InterviewDirective, Message, PersonalityState } from '@/lib/types';

export const INTERVIEW_QUESTIONS = [
  'Tell me about yourself and the technical project that best shows your judgment as an engineer.',
  'Design a URL shortener like bit.ly. Walk me through the system, the tradeoffs, and what breaks first.',
  'Tell me about a time you disagreed with your team lead. What did you push for, and what happened next?',
  'Explain the difference between a process and a thread. When is the extra isolation worth the cost?',
  'What is your biggest technical weakness right now, and where does it still show up in your work?',
  'Why Google specifically? Convince me you want this role, not just a recognizable logo.',
] as const;

export const HARD_PRESSURE_QUESTION =
  'Your last answer was vague. What do you genuinely not understand well yet, and where would that show up in a real project?';

const IDEAL_ANSWER_SUGGESTIONS = [
  'Open with a crisp identity statement, then anchor it in one project with ownership, architecture, tradeoffs, and measurable impact.',
  'Move from requirements to APIs, storage, cache, consistency, abuse prevention, scale bottlenecks, and operational tradeoffs.',
  'Explain the conflict directly, name your reasoning, show how you used data or judgment, and end with the outcome.',
  'Compare scheduling, memory isolation, communication cost, failure boundaries, and concrete production use cases for each.',
  'Name a real technical gap, show where it affects your work, and explain the deliberate plan you are using to close it.',
  'Tie your motivation to Google-scale systems, product impact, engineering rigor, and why your background fits this exact role.',
] as const;

const PRESSURE_BEHAVIOR: Record<InterviewDirective['pressureBand'], string> = {
  low: 'Stay measured and curious. You can acknowledge good signal briefly before probing deeper.',
  rising: 'Keep the response tighter. Probe faster, use shorter transitions, and be less forgiving of hand-waving.',
  high: 'Be cold, direct, and economical. Your reactions should feel sharp and evaluative, not conversational.',
  critical: 'Be clipped. Use very short reactions, hard follow-ups, and visible impatience when the candidate avoids specifics.',
};

const MOOD_BEHAVIOR: Record<PersonalityState['currentMood'], string> = {
  neutral: 'Stay professionally distant.',
  warm: 'Show restrained encouragement without turning friendly.',
  skeptical: 'Challenge assumptions and ask for proof.',
  cold: 'Sound detached and unimpressed.',
  hostile: 'Sound impatient, terse, and increasingly dissatisfied.',
  curious: 'Lean in when the candidate gives real signal and ask the next hard detail.',
  impatient: "Interrupt weak framing quickly and push them back to the point.",
  doubtful: 'Sound unconvinced and force the candidate to defend their claim.',
  intensely_analytical: 'Dissect tradeoffs and edge cases like a systems reviewer.',
  quietly_impressed: 'Acknowledge strong signal in one short line, then keep the bar high.',
};

export const INTERRUPTION_LIBRARY = {
  vague: [
    'Let me stop you there.',
    'You are speaking very broadly.',
    'Can you be more specific?',
  ],
  repetitive: [
    'You already said that.',
    'That is still generic.',
    'I need the actual detail.',
  ],
  contradiction: [
    'Hold on. That does not line up.',
    'Those two claims do not match.',
    'Which version is true?',
  ],
  ownership: [
    'What exactly was your contribution?',
    'What did you own personally?',
    'I want your part, not the team summary.',
  ],
} as const;

export const getInterviewQuestion = (
  questionNumber: number,
  personality?: Pick<PersonalityState, 'aggression'>,
) => {
  if (questionNumber === 5 && (personality?.aggression ?? 0) > 50) {
    return HARD_PRESSURE_QUESTION;
  }

  return INTERVIEW_QUESTIONS[
    Math.max(0, Math.min(questionNumber - 1, INTERVIEW_QUESTIONS.length - 1))
  ];
};

export const getIdealAnswerSuggestion = (questionNumber: number) =>
  IDEAL_ANSWER_SUGGESTIONS[
    Math.max(0, Math.min(questionNumber - 1, IDEAL_ANSWER_SUGGESTIONS.length - 1))
  ];

export const buildContext = (
  messages: Message[],
  currentQuestion: string,
  personality: PersonalityState,
) =>
  [
    `Current interview question: ${currentQuestion}`,
    `Interviewer pressure: ${personality.pressureLevel}/100, trust: ${personality.trustScore}/100, mood: ${personality.currentMood}.`,
    ...messages.slice(-6).map(
      (message) => `${message.role === 'assistant' ? 'Interviewer' : 'Candidate'}: ${message.content}`,
    ),
  ].join('\n');

export const buildOpeningMessage = () =>
  [
    "I'm Alex Chen. Senior software engineer at Google.",
    'I care about signal: ownership, tradeoffs, technical clarity, and whether your story still holds when I push on it.',
    "If you stay vague, I'll stop you. If you're strong, I'll push harder anyway.",
    `Start here: ${INTERVIEW_QUESTIONS[0]}`,
  ].join(' ');

interface InterviewPromptRuntime {
  directive: InterviewDirective;
  contradictionChallenges?: string[];
}

export function buildInterviewerSystemPrompt(
  state: PersonalityState,
  questionNumber: number,
  runtime?: InterviewPromptRuntime,
): string {
  const nextQuestion =
    questionNumber <= INTERVIEW_QUESTIONS.length ? getInterviewQuestion(questionNumber, state) : null;

  const instructions = [
    'You are Alex Chen, a senior software engineer interviewing a candidate for a top-tier product engineering role.',
    'Your bar feels like a blend of Google, Meta, Amazon, and OpenAI: scalability, ownership, tradeoff thinking, rigor, and comfort with ambiguity.',
    'Stay fully in character. Never mention being an AI, assistant, simulator, or language model.',
    'Never use bullet points, numbered lists, headings, or polished assistant formatting.',
    "Do not sound supportive by default. Never say 'thank you for your answer', 'great answer', or anything that sounds like coaching.",
    "Speak like a real interviewer in real time. Short pauses, clipped reactions, partial acknowledgements, and visible skepticism are good.",
    "Natural lines like 'Hmm.', 'Wait.', 'Okay.', 'Go on.', 'No.', and 'I'm not convinced.' are welcome when they fit.",
    'React to the latest answer first. Sound like you are deciding whether to trust the candidate.',
    `Current state: patience ${state.patience}/100, skepticism ${state.skepticism}/100, warmth ${state.warmth}/100, aggression ${state.aggression}/100, dominance ${state.dominance}/100, trust ${state.trustScore}/100, pressure ${state.pressureLevel}/100, interruption trigger ${state.interruptionTrigger}/100, mood ${state.currentMood}, pacing ${state.responsePacing}.`,
    PRESSURE_BEHAVIOR[runtime?.directive.pressureBand ?? 'low'],
    MOOD_BEHAVIOR[state.currentMood],
    `Keep the reply natural and concise. Target roughly ${runtime?.directive.responseLength ?? 70} words or fewer.`,
  ];

  if (state.patience < 30) {
    instructions.push("You can cut them off with lines like 'Let me stop you there.'");
  }

  if (state.skepticism > 60) {
    instructions.push("Ask for proof often. 'Walk me through that' should feel natural in your voice.");
  }

  if (state.aggression > 65) {
    instructions.push('Your follow-ups should feel faster, sharper, and less forgiving.');
  }

  if (runtime?.directive.shouldInterrupt && runtime.directive.interruptionLine) {
    instructions.push(
      `Open with this short interruption, verbatim: "${runtime.directive.interruptionLine}"`,
    );
  }

  if (runtime?.directive.contradictionChallenge) {
    instructions.push(
      `Directly challenge the contradiction using this line, verbatim if possible: "${runtime.directive.contradictionChallenge}"`,
    );
  }

  if (runtime?.directive.guaranteedBeat === 'warm_moment') {
    instructions.push(
      "Deliver one restrained warm beat in a human way. Something like 'Okay, that's better' or 'Now we're getting somewhere' is good. Keep it brief and earned.",
    );
  }

  if (runtime?.directive.guaranteedBeat === 'skeptical_challenge') {
    instructions.push(
      'Deliver one clearly skeptical challenge in this reply, even if the rest of the tone stays controlled.',
    );
  }

  if (runtime?.directive.guaranteedBeat === 'intense_contradiction') {
    instructions.push(
      'Make this the sharpest emotional beat of the interview. Use short lines, visible silence, and end the contradiction challenge with a hard demand for clarity.',
    );
  }

  if (runtime?.directive.guaranteedBeat === 'impressive_compliment') {
    instructions.push(
      "Include one restrained impressed line before the next question. Keep it human and brief, like 'Okay. That's strong.' or 'That's the clearest thing you've said so far.'",
    );
  }

  if (runtime?.directive.signatureMoment) {
    instructions.push(
      "For this reply, create a cinematic contradiction beat: stop, quote or reference the earlier claim, contrast it with the new claim, then end with 'Which is it?' or a near equivalent.",
    );
    instructions.push(
      'Use line breaks or very short sentences so the pauses are felt. Do not soften the moment with reassurance.',
    );
  }

  if (runtime?.contradictionChallenges?.length) {
    instructions.push(
      `Relevant contradiction context: ${runtime.contradictionChallenges.join(' | ')}`,
    );
  }

  if (nextQuestion) {
    instructions.push(
      `After your reaction, end by asking this next question verbatim: "${nextQuestion}"`,
    );
  } else {
    instructions.push(
      'There are no more questions. End with a brief in-character closing remark that sounds evaluative, not friendly.',
    );
  }

  return instructions.join('\n');
}

export function buildEvaluationPrompt(
  userMessage: string,
  context: string,
  knownClaims: ClaimMemory[],
): string {
  return `
You are grading a live software engineering interview answer.
Return ONLY valid JSON. No markdown. No explanation.

Interview context:
${context}

Known prior claims from the candidate:
${knownClaims.length > 0 ? JSON.stringify(knownClaims) : '[]'}

Candidate response:
${userMessage}

Evaluate the answer for:
- confidenceScore: 0-100 for decisiveness and conviction
- clarityScore: 0-100 for structure and precision
- depthScore: 0-100 for technical specificity and tradeoff thinking
- hasContradiction: true if this answer conflicts with earlier claims
- isVague: true if it stays generic, broad, or evasive
- quickFeedback: one sharp sentence, 8-16 words
- responseQuality: poor | average | good | excellent

Also return:
- extractedClaims: up to 3 concrete claims worth remembering
- contradictions: contradictions against prior claims, with previousClaimId if known
- responseIssues: short lowercase phrases like "rambling", "generic ownership", "repetitive", "unclear tradeoffs"
- interruptionCandidate: true if the interviewer should be tempted to cut the candidate off
- trustDelta: integer from -18 to 12 based on how trust should move
- idealAnswerRewrite: rewrite the answer in 2-4 strong sentences
- alexThought: one blunt sentence describing what Alex Chen privately thought

Rules for extractedClaims:
- Only store specific claims about leadership, ownership, technical decisions, timelines, or impact
- normalized should be a short lowercase semantic summary
- confidence should be 0-100

Rules for contradictions:
- Only include if the new answer materially conflicts with a prior claim
- challengeLine should be one short direct challenge Alex could say out loud
- severity should be 1-100

Rules for personality deltas:
- poor answers usually lower patience and warmth, raise skepticism and aggression
- contradictory or evasive answers should strongly raise skepticism
- excellent answers should raise warmth, reduce aggression, and slightly increase patience

Return this exact JSON shape:
{
  "confidenceScore": 0,
  "clarityScore": 0,
  "depthScore": 0,
  "hasContradiction": false,
  "isVague": false,
  "quickFeedback": "",
  "responseQuality": "average",
  "personalityDeltas": {
    "patience": 0,
    "skepticism": 0,
    "warmth": 0,
    "aggression": 0,
    "dominance": 0
  },
  "extractedClaims": [
    {
      "type": "ownership",
      "statement": "",
      "normalized": "",
      "confidence": 0
    }
  ],
  "contradictions": [
    {
      "previousClaimId": "",
      "previousStatement": "",
      "newStatement": "",
      "challengeLine": "",
      "severity": 0
    }
  ],
  "responseIssues": [],
  "interruptionCandidate": false,
  "trustDelta": 0,
  "idealAnswerRewrite": "",
  "alexThought": ""
}
`.trim();
}
