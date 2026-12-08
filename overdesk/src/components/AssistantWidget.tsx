'use client';

import React, { useEffect, useRef, useState } from 'react';
import { GhostMascot } from '@/components/BrandAssets';
import { answerLocallyFromSummary } from '@/lib/localAssistant';
import type { AggregatedChatSummary } from '@/lib/types';

interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  content: string;
}

const SUGGESTION_CHIPS = [
  'What should I do first?',
  'Explain my health score',
  'Which customers are at risk?',
  'How do I add my CSV files?',
];

export function AssistantWidget({
  summary,
  firstName,
}: {
  summary: AggregatedChatSummary;
  firstName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [aiLive, setAiLive] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const msgSeqRef = useRef(0);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const wasOpenRef = useRef(false);
  const listEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const welcomeMessage: ChatMessage = {
    id: 'welcome',
    role: 'assistant',
    content: firstName
      ? `Hello ${firstName}. Ask me about your top rupee priorities, Business Health score, at-risk customers, stock cover, or CSV setup.`
      : 'Hello. Ask me about your top rupee priorities, Business Health score, at-risk customers, stock cover, or CSV setup.',
  };
  const renderedMessages = [welcomeMessage, ...messages];

  useEffect(() => {
    let active = true;
    fetch('/api/chat')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { aiConfigured?: boolean } | null) => {
        if (active && data && typeof data.aiConfigured === 'boolean') {
          setAiLive(data.aiConfigured);
        }
      })
      .catch(() => {
        if (active) setAiLive(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      listEndRef.current?.scrollIntoView({ behavior: 'auto' });
      inputRef.current?.focus();
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false;
      triggerRef.current?.focus();
    }

    if (!open) return;

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, messages]);

  async function sendQuestion(rawText: string) {
    const text = rawText.trim();
    if (!text || thinking) return;

    msgSeqRef.current += 1;
    const userMsg: ChatMessage = {
      id: `u-${msgSeqRef.current}`,
      role: 'user',
      content: text,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setThinking(true);

    try {
      const payload = {
        summary,
        firstName,
        messages: nextHistory.slice(-6).map((m) => ({
          role: m.role,
          content: m.content,
        })),
      };

      const resp = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });

      msgSeqRef.current += 1;
      const replyId = `a-${msgSeqRef.current}`;
      if (resp.ok) {
        const data = (await resp.json()) as { mode?: string; reply?: string };
        setAiLive(data.mode === 'ai');
        const replyText =
          data.reply?.trim() ||
          answerLocallyFromSummary(text, summary, firstName);
        setMessages((prev) => [
          ...prev,
          { id: replyId, role: 'assistant', content: replyText },
        ]);
      } else {
        const fallback = answerLocallyFromSummary(text, summary, firstName);
        setMessages((prev) => [
          ...prev,
          { id: replyId, role: 'assistant', content: fallback },
        ]);
      }
    } catch {
      msgSeqRef.current += 1;
      const fallback = answerLocallyFromSummary(text, summary, firstName);
      setMessages((prev) => [
        ...prev,
        { id: `a-${msgSeqRef.current}`, role: 'assistant', content: fallback },
      ]);
    } finally {
      setThinking(false);
    }
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Ask Overdesk assistant"
        className="inline-flex cursor-pointer items-center gap-2.5 border border-[#C8E37E]/50 bg-[#17382B] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1f4a39] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8E37E]"
      >
        <GhostMascot size={28} />
        <span>Ask Overdesk</span>
      </button>

      {open && (
        <section
          role="dialog"
          aria-label="Overdesk Assistant"
          className="fixed bottom-20 right-4 z-50 flex h-[540px] max-h-[80vh] w-[min(410px,calc(100vw-2rem))] flex-col border border-[var(--od-border)] bg-[var(--od-surface)] text-[var(--od-text)]"
        >
          {/* Dark gradient header */}
          <div
            className="flex items-center justify-between gap-3 px-4 py-3 text-white"
            style={{
              background: 'linear-gradient(180deg, #000000 0%, #17382B 100%)',
            }}
          >
            <div className="flex items-center gap-2.5">
              <GhostMascot size={32} />
              <div>
                <h2 className="font-heading text-sm font-semibold text-white">
                  Overdesk Assistant
                </h2>
                <p className="flex items-center gap-1.5 text-[11px] text-white/80">
                  <span
                    aria-hidden="true"
                    className={`inline-block h-2 w-2 rounded-full ${
                      aiLive ? 'bg-[#4ADE80]' : 'bg-[#F59E0B]'
                    }`}
                  />
                  <span>{aiLive ? 'AI connected' : 'Local guidance mode'}</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setOpen(false)}
              className="cursor-pointer border border-white/25 px-2.5 py-1 text-xs font-medium text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8E37E]"
            >
              Close
            </button>
          </div>

          {/* Messages */}
          <div
            role="log"
            aria-live="polite"
            aria-label="Conversation history"
            className="flex-1 space-y-3 overflow-y-auto bg-[var(--od-page)] p-4"
          >
            {renderedMessages.map((msg) =>
              msg.role === 'assistant' ? (
                <div key={msg.id} className="flex items-start gap-2.5">
                  <div className="mt-0.5 shrink-0">
                    <GhostMascot size={26} />
                  </div>
                  <div className="max-w-[82%] border border-[var(--od-border)] bg-[var(--od-surface)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--od-text)]">
                    {msg.content}
                  </div>
                </div>
              ) : (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[82%] bg-[#17382B] px-3.5 py-2.5 text-sm leading-relaxed text-white">
                    {msg.content}
                  </div>
                </div>
              )
            )}

            {thinking && (
              <div className="flex items-center gap-2.5">
                <GhostMascot size={26} />
                <div className="border border-[var(--od-border)] bg-[var(--od-surface)] px-3.5 py-2 text-xs font-medium text-[var(--od-muted)]">
                  Thinking...
                </div>
              </div>
            )}
            <div ref={listEndRef} />
          </div>

          {/* Suggestion chips */}
          <div className="flex flex-wrap gap-1.5 border-t border-[var(--od-border)] bg-[var(--od-surface)] px-3 py-2">
            {SUGGESTION_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => void sendQuestion(chip)}
                className="cursor-pointer border border-[var(--od-border)] bg-[var(--od-page)] px-2.5 py-1 text-[11px] font-medium text-[var(--od-ink)] hover:border-[var(--od-ink)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--od-ink)]"
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendQuestion(input);
            }}
            className="flex items-center gap-2 border-t border-[var(--od-border)] bg-[var(--od-surface)] p-3"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about priorities, stock, or risk..."
              aria-label="Ask Overdesk a question"
              className="flex-1 border border-[var(--od-border)] bg-[var(--od-page)] px-3 py-2 text-sm text-[var(--od-text)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--od-ink)]"
            />
            <button
              type="submit"
              disabled={thinking || !input.trim()}
              className="cursor-pointer bg-[#17382B] px-3.5 py-2 text-xs font-semibold text-[#C8E37E] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--od-ink)]"
            >
              Send
            </button>
          </form>
        </section>
      )}
    </>
  );
}
