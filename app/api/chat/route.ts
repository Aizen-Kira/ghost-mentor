import OpenAI from 'openai';

import { buildInterviewerSystemPrompt } from '@/lib/prompts';
import type { InterviewDirective, Message, PersonalityState } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface ChatRequestBody {
  messages?: Message[];
  personalityState?: PersonalityState;
  questionNumber?: number;
  interviewerDirective?: InterviewDirective;
  contradictionChallenges?: string[];
}

const isPersonalityState = (value: unknown): value is PersonalityState => {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const candidate = value as Record<string, unknown>;

  return (
    typeof candidate.patience === 'number' &&
    typeof candidate.skepticism === 'number' &&
    typeof candidate.warmth === 'number' &&
    typeof candidate.aggression === 'number' &&
    typeof candidate.dominance === 'number' &&
    typeof candidate.currentMood === 'string' &&
    typeof candidate.pressureLevel === 'number' &&
    typeof candidate.interruptionTrigger === 'number' &&
    typeof candidate.trustScore === 'number' &&
    typeof candidate.responsePacing === 'string'
  );
};

const sleep = (delayMs: number) =>
  new Promise((resolve) => {
    setTimeout(resolve, delayMs);
  });

const getChunkDelay = (content: string, directive: InterviewDirective) => {
  let delay = directive.chunkDelayMs;

  if (directive.signatureMoment) {
    if (content.includes('\n')) {
      delay += directive.sentenceDelayMs ?? 240;
    } else if (/[.?!:]/.test(content)) {
      delay += Math.round((directive.sentenceDelayMs ?? 240) * 0.55);
    }
  }

  return delay;
};

export async function POST(request: Request) {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return new Response('Missing OPENAI_API_KEY.', { status: 500 });
  }

  try {
    const openai = new OpenAI({ apiKey });
    const body = (await request.json()) as ChatRequestBody;

    if (!Array.isArray(body.messages) || !isPersonalityState(body.personalityState)) {
      return new Response('Invalid payload.', { status: 400 });
    }

    const questionNumber =
      typeof body.questionNumber === 'number' && Number.isFinite(body.questionNumber)
        ? body.questionNumber
        : 1;

    const interviewerDirective: InterviewDirective = body.interviewerDirective ?? {
      shouldInterrupt: false,
      pressureBand: 'low',
      responsePacing: 'measured',
      responseLength: 90,
      initialDelayMs: 260,
      chunkDelayMs: 24,
      sentenceDelayMs: 0,
      freezeTypingMs: 0,
      signatureMoment: false,
    };

    const stream = await openai.chat.completions.create({
      model: 'gpt-4o',
      temperature: 0.86,
      max_tokens: 300,
      stream: true,
      messages: [
        {
          role: 'system',
          content: buildInterviewerSystemPrompt(body.personalityState, questionNumber, {
            directive: interviewerDirective,
            contradictionChallenges: body.contradictionChallenges ?? [],
          }),
        },
        ...body.messages.map((message) => ({
          role: message.role,
          content: message.content,
        })),
      ],
    });

    const encoder = new TextEncoder();

    const responseStream = new ReadableStream<Uint8Array>({
      async start(controller) {
        let failed = false;
        let firstChunkSent = false;

        try {
          for await (const chunk of stream) {
            const content = chunk.choices[0]?.delta?.content;

            if (!content) {
              continue;
            }

            if (!firstChunkSent && interviewerDirective.initialDelayMs > 0) {
              await sleep(interviewerDirective.initialDelayMs);
              firstChunkSent = true;
            }

            controller.enqueue(encoder.encode(`data: ${JSON.stringify(content)}\n\n`));

            const chunkDelay = getChunkDelay(content, interviewerDirective);

            if (chunkDelay > 0) {
              await sleep(chunkDelay);
            }
          }

          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
        } catch (error) {
          failed = true;
          controller.error(error);
        } finally {
          if (!failed) {
            controller.close();
          }
        }
      },
    });

    return new Response(responseStream, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      },
    });
  } catch {
    return new Response('Unable to start chat stream.', { status: 500 });
  }
}
