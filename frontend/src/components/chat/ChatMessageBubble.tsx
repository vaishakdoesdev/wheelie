import { BookOpen, MessageSquare, User } from 'lucide-react';
import { motion } from 'motion/react';
import type { ChatMessage } from '../../types/diagnostics';
import { MarkdownRenderer } from './MarkdownRenderer';

export function ChatMessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === 'user';

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      className={`flex items-start gap-3.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
    >
      {/* Avatar */}
      <div
        className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
        style={{
          backgroundColor: isUser ? 'var(--bg-subtle)' : 'var(--accent-solid)',
          color: isUser ? 'var(--text-primary)' : 'var(--accent-contrast)',
          border: '1px solid var(--border-strong)',
        }}
        aria-hidden="true"
      >
        {isUser ? <User className="w-4 h-4" /> : <MessageSquare className="w-4 h-4" />}
      </div>

      {/* Message Card */}
      <div
        className="max-w-[85%] sm:max-w-[78%] rounded-xl px-4 sm:px-5 py-3.5 space-y-3 text-left"
        style={{
          backgroundColor: isUser ? 'var(--bg-elevated)' : 'var(--bg-surface)',
          color: 'var(--text-primary)',
          border: isUser
            ? '1px solid var(--border-strong)'
            : '1px solid var(--border)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        {isUser ? (
          <p className="text-[15px] leading-relaxed whitespace-pre-wrap">
            {message.content}
          </p>
        ) : (
          <>
            <MarkdownRenderer content={message.content} />

            {/* Sensor Evidence Strip */}
            {message.evidence && message.evidence.length > 0 && (
              <div
                className="pt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs font-mono tabular-nums"
                style={{ borderTop: '1px solid var(--border)' }}
              >
                {message.evidence.map((ev) => (
                  <div key={ev.label}>
                    <span style={{ color: 'var(--text-muted)' }}>
                      {ev.label}:{' '}
                    </span>
                    <span
                      className="font-semibold"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {ev.value}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Manual Citation */}
            {message.manualRef && (
              <div
                className="p-2.5 rounded-lg flex items-center gap-2 text-xs"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  border: '1px solid var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                <span>Manual reference: {message.manualRef}</span>
              </div>
            )}
          </>
        )}

        <div
          className="flex items-center justify-between gap-3 text-[11px] font-mono tabular-nums pt-0.5"
          style={{ color: 'var(--text-muted)' }}
        >
          <span>{isUser ? 'You' : 'Wheelie'}</span>
          <span>
            {message.isDemoResponse ? 'Sample assistant · ' : ''}
            {message.timestamp}
          </span>
        </div>
      </div>
    </motion.div>
  );
}
