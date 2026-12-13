import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowUp,
  Check,
  ChevronDown,
  MessageSquare,
  Plus,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ChatMessageBubble } from '../components/chat/ChatMessageBubble';

const RESPONSE_MODES = [
  {
    id: 'concise',
    label: 'Quick answer',
    detail: 'Plain-English summary and immediate checks',
  },
  {
    id: 'balanced',
    label: 'Balanced guide',
    detail: 'Clear explanation, causes, and next steps',
  },
  {
    id: 'detailed',
    label: 'In-depth notes',
    detail: 'Full sensor context and manual citations',
  },
] as const;

export function Chat() {
  const {
    vehicle,
    activeAnalysis,
    chatMessages,
    chatLoading,
    preferences,
    updatePreferences,
    submitChatMessage,
    resetChatConversation,
  } = useApp();

  const [input, setInput] = useState('');
  const [modeMenuOpen, setModeMenuOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const modeMenuRef = useRef<HTMLDivElement>(null);

  const activeMode =
    RESPONSE_MODES.find((m) => m.id === preferences.chat.responseDetail) ??
    RESPONSE_MODES[1];

  // Auto-submit query parameter if navigated from Dashboard or Suggestions
  useEffect(() => {
    const q = searchParams.get('q');
    if (q && q.trim()) {
      setSearchParams({}, { replace: true });
      void submitChatMessage(q);
    }
  }, [searchParams, setSearchParams, submitChatMessage]);

  // Smooth auto-scroll on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, chatLoading]);

  // Close mode menu on outside click
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        modeMenuRef.current &&
        !modeMenuRef.current.contains(e.target as Node)
      ) {
        setModeMenuOpen(false);
      }
    };
    if (modeMenuOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [modeMenuOpen]);

  const adjustTextareaHeight = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  };

  const handleSend = async () => {
    const text = input.trim();
    if (!text || chatLoading) return;
    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
    await submitChatMessage(text);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  const canSend = Boolean(input.trim()) && !chatLoading;
  const isEmpty = chatMessages.length === 0;

  const composer = (
    <div
      className="w-full rounded-xl transition-all"
      style={{
        backgroundColor: 'var(--bg-surface)',
        border: focused
          ? '1.5px solid var(--text-primary)'
          : '1px solid var(--border-strong)',
        boxShadow: 'var(--shadow-floating)',
      }}
    >
      <div className="px-5 pt-4 pb-2">
        <label htmlFor="wheelie-chat-input" className="sr-only">
          Ask Wheelie a question about your vehicle
        </label>
        <textarea
          id="wheelie-chat-input"
          ref={textareaRef}
          rows={isEmpty ? 2 : 1}
          value={input}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChange={(e) => {
            setInput(e.target.value);
            adjustTextareaHeight();
          }}
          onKeyDown={handleKeyDown}
          placeholder="Ask about engine temperature, unusual readings, or your car's overall health..."
          className={`w-full bg-transparent resize-none text-[15px] leading-relaxed focus:outline-none ${
            isEmpty ? 'min-h-[64px]' : 'min-h-[34px]'
          }`}
          style={{ color: 'var(--text-primary)' }}
        />
      </div>

      {/* Bottom Toolbar inside Composer Box */}
      <div className="px-4 pb-3.5 pt-1.5 flex items-center justify-between gap-3">
        {/* Bottom-left: Response Depth Selector */}
        <div className="relative" ref={modeMenuRef}>
          <button
            type="button"
            onClick={() => setModeMenuOpen((open) => !open)}
            aria-expanded={modeMenuOpen}
            aria-haspopup="listbox"
            className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
            style={{
              color: 'var(--text-secondary)',
              backgroundColor: modeMenuOpen
                ? 'var(--bg-elevated)'
                : 'transparent',
            }}
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <circle
                cx="12"
                cy="12"
                r="9"
                stroke="var(--text-secondary)"
                strokeWidth="2"
              />
              <circle cx="12" cy="12" r="2.75" fill="var(--text-secondary)" />
              <path
                d="M12 3.5V7.5M19.4 16.2L16 14.2M4.6 16.2L8 14.2"
                stroke="var(--text-secondary)"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
            </svg>
            <span>{activeMode.label}</span>
            <ChevronDown className="w-3.5 h-3.5 opacity-70" />
          </button>

          {modeMenuOpen && (
            <div
              role="listbox"
              aria-label="Response depth"
              className="absolute left-0 bottom-full mb-2 w-64 rounded-xl p-1.5 z-30"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-strong)',
                boxShadow: 'var(--shadow-floating)',
              }}
            >
              {RESPONSE_MODES.map((mode) => {
                const selected = mode.id === activeMode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      updatePreferences((prev) => ({
                        ...prev,
                        chat: { ...prev.chat, responseDetail: mode.id },
                      }));
                      setModeMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg flex items-start justify-between gap-2 transition-colors cursor-pointer"
                    style={{
                      backgroundColor: selected
                        ? 'var(--accent-soft)'
                        : 'transparent',
                    }}
                  >
                    <div>
                      <p
                        className="text-xs font-semibold"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {mode.label}
                      </p>
                      <p
                        className="text-[11px] mt-0.5"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {mode.detail}
                      </p>
                    </div>
                    {selected && (
                      <Check
                        className="w-3.5 h-3.5 mt-0.5 shrink-0"
                        style={{ color: 'var(--text-primary)' }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom-right: Square Arrow-Up Submit Button */}
        <button
          type="button"
          disabled={!canSend}
          onClick={() => void handleSend()}
          aria-label="Send message"
          className="w-9 h-9 rounded-lg flex items-center justify-center transition-all cursor-pointer disabled:cursor-not-allowed shrink-0"
          style={{
            backgroundColor: canSend
              ? 'var(--accent-solid)'
              : 'var(--bg-elevated)',
            color: canSend ? 'var(--accent-contrast)' : 'var(--text-muted)',
            border: '1px solid var(--border-strong)',
          }}
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  // Empty State: Clean Centered Conversational Prompt (no recommended chips per user preference)
  if (isEmpty) {
    return (
      <div className="min-h-[calc(100vh-230px)] flex flex-col items-center justify-center px-2">
        <div className="w-full max-w-[720px] flex flex-col items-center">
          <h1
            className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-center [text-wrap:balance]"
            style={{ color: 'var(--text-primary)' }}
          >
            Ask anything about your vehicle.
          </h1>
          <p
            className="mt-2.5 text-sm sm:text-base text-center max-w-lg"
            style={{ color: 'var(--text-secondary)' }}
          >
            Plain-English answers grounded in {activeAnalysis.sourceFileName}
            {activeAnalysis.manualAvailable ? ' and your vehicle manual.' : '.'}
          </p>

          <div className="mt-7 w-full">{composer}</div>
        </div>
      </div>
    );
  }

  // Active Conversation Layout
  return (
    <div className="flex flex-col h-[calc(100vh-210px)] min-h-[460px] max-w-[780px] mx-auto">
      {/* Minimal Conversation Header */}
      <div
        className="pb-4 mb-4 flex flex-wrap items-center justify-between gap-3 shrink-0"
        style={{ borderBottom: '1px solid var(--border)' }}
      >
        <p className="text-xs font-mono tabular-nums" style={{ color: 'var(--text-muted)' }}>
          {vehicle.name} · {activeAnalysis.sourceFileName} ·{' '}
          {activeAnalysis.manualAvailable
            ? 'Manual linked'
            : 'No manual attached'}
        </p>

        <button
          type="button"
          onClick={resetChatConversation}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          style={{
            backgroundColor: 'var(--bg-surface)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-strong)',
          }}
        >
          <Plus className="w-3.5 h-3.5" />
          New conversation
        </button>
      </div>

      {/* Scrollable Message Thread */}
      <div className="flex-1 overflow-y-auto pr-1 space-y-5 pb-4">
        {chatMessages.map((msg) => (
          <ChatMessageBubble key={msg.id} message={msg} />
        ))}

        {chatLoading && (
          <div
            className="flex items-start gap-3.5"
            role="status"
            aria-label="Wheelie is writing a reply"
          >
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--accent-solid)',
                color: 'var(--accent-contrast)',
                border: '1px solid var(--border-strong)',
              }}
            >
              <MessageSquare className="w-4 h-4" />
            </div>
            <div
              className="surface-card px-4 py-3 text-sm flex items-center gap-2"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span>Reviewing your trip readings</span>
              <span className="inline-flex gap-1" aria-hidden="true">
                <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce [animation-delay:-0.2s]" />
                <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce [animation-delay:-0.1s]" />
                <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce" />
              </span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Bottom Composer */}
      <div className="pt-3 shrink-0">{composer}</div>
    </div>
  );
}
