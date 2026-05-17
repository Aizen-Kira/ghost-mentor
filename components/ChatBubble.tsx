'use client';

import { memo } from 'react';
import { motion } from 'framer-motion';

import type { Message } from '@/lib/types';

interface ChatBubbleProps {
  message: Message;
  isLatest: boolean;
}

const getScoreTone = (score: number) => {
  if (score > 70) {
    return 'border-[var(--success)]/30 bg-[var(--success)]/10 text-[var(--success)]';
  }

  if (score >= 40) {
    return 'border-[var(--warning)]/30 bg-[var(--warning)]/10 text-[var(--warning)]';
  }

  return 'border-[var(--danger)]/30 bg-[var(--danger)]/10 text-[var(--danger)]';
};

function ChatBubbleComponent({ message, isLatest }: ChatBubbleProps) {
  const isAssistant = message.role === 'assistant';
  const timestamp = new Date(message.timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className={`flex w-full ${isAssistant ? 'justify-start' : 'justify-end'}`}
    >
      <div
        className={`flex w-full gap-3 ${
          isAssistant ? 'flex-row max-w-[90%] md:max-w-[78%]' : 'flex-row-reverse max-w-[85%] md:max-w-[70%]'
        }`}
      >
        <motion.div
          className={`flex flex-col ${isAssistant ? 'items-start' : 'items-end'} w-full`}
        >
          <div className={`mb-2 flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-[var(--text-muted)] ${!isAssistant ? 'flex-row-reverse' : ''}`}>
            <span>{isAssistant ? 'Alex Chen' : 'Candidate'}</span>
            <span className="h-1 w-1 rounded-full bg-[var(--border)]" />
            <span>{timestamp}</span>
            {!isAssistant && typeof message.qualityScore === 'number' ? (
              <span
                className={`mx-2 rounded-full border px-2 py-1 tracking-[0.16em] ${getScoreTone(
                  message.qualityScore,
                )}`}
              >
                quality {message.qualityScore}
              </span>
            ) : null}
            {isAssistant && message.interruption ? (
              <span className="rounded-full border border-[var(--danger)]/25 bg-[var(--danger)]/10 px-2 py-1 text-[var(--danger)]">
                interrupted
              </span>
            ) : null}
          </div>

          <motion.div
            className={`p-[14px_18px] text-sm leading-7 text-[var(--text-primary)] ${
              isAssistant
                ? 'bg-black/20 backdrop-blur-md border-l-2 border-[var(--accent)] rounded-[0_16px_16px_16px] shadow-[inset_1px_1px_1px_rgba(255,255,255,0.05)]'
                : 'bg-black/10 backdrop-blur-md border border-[var(--border)] rounded-[16px_16px_0_16px] text-right shadow-[inset_1px_1px_1px_rgba(255,255,255,0.05)]'
            }`}
            animate={
              message.interruption
                ? {
                    boxShadow: [
                      '0 0 0 rgba(226, 75, 74, 0)',
                      '0 0 28px rgba(226, 75, 74, 0.3)',
                      '0 0 0 rgba(226, 75, 74, 0)',
                    ],
                  }
                : {}
            }
            transition={message.interruption ? { duration: 0.7 } : { duration: 0.2 }}
          >
            <p className="whitespace-pre-wrap">{message.content}</p>
          </motion.div>
        </motion.div>
      </div>
    </motion.div>
  );
}

export const ChatBubble = memo(ChatBubbleComponent);

ChatBubble.displayName = 'ChatBubble';
