import { NextRequest, NextResponse } from 'next/server';
import { sanitizeChatSummary } from '@/lib/chatSummaryGuard';
import { answerLocallyFromSummary } from '@/lib/localAssistant';
import type { AggregatedChatSummary } from '@/lib/types';

export const runtime = 'nodejs';

const MAX_BODY_BYTES = 12 * 1024;
const TIMEOUT_MS = 12_000;
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 20;
const MAX_IP_BUCKETS = 500;

const ipBuckets = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  if (ipBuckets.size > MAX_IP_BUCKETS) {
    for (const [key, timestamps] of ipBuckets.entries()) {
      const active = timestamps.filter((ts) => now - ts < RATE_WINDOW_MS);
      if (active.length === 0) {
        ipBuckets.delete(key);
      } else {
        ipBuckets.set(key, active);
      }
    }
  }
  const recent = (ipBuckets.get(ip) ?? []).filter(
    (ts) => now - ts < RATE_WINDOW_MS
  );
  if (recent.length >= RATE_MAX_REQUESTS) {
    ipBuckets.set(ip, recent);
    return true;
  }
  recent.push(now);
  ipBuckets.set(ip, recent);
  return false;
}

function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0]?.trim() || 'unknown';
  return req.headers.get('x-real-ip') || 'local';
}

interface ChatMessageInput {
  role: 'user' | 'assistant';
  content: string;
}

interface ChatRequestPayload {
  summary?: AggregatedChatSummary;
  messages?: ChatMessageInput[];
  firstName?: string;
}

const SYSTEM_PROMPT =
  'You are Overdesk Assistant, a concise business operations advisor. Use ONLY the aggregated metrics provided in the user context. Give specific, actionable advice with exact rupee figures (₹). Keep replies plain text (no markdown tables or emojis) and strictly under 120 words.';

async function callConfiguredLlm(
  summary: AggregatedChatSummary,
  messages: ChatMessageInput[]
): Promise<string | null> {
  const apiKey = process.env.LLM_API_KEY?.trim();
  if (!apiKey) return null;

  const provider = (process.env.LLM_PROVIDER || 'openai').toLowerCase().trim();
  const model = (process.env.LLM_MODEL || '').trim();

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  const contextBlock = `Aggregated Business Summary:\n${JSON.stringify(summary)}`;
  const trimmedMessages = messages.slice(-6).map((m) => ({
    role: m.role,
    content: String(m.content).slice(0, 600),
  }));

  try {
    if (provider === 'anthropic') {
      const resp = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'content-type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: model || 'claude-3-5-haiku-latest',
          max_tokens: 240,
          system: `${SYSTEM_PROMPT}\n\n${contextBlock}`,
          messages: trimmedMessages,
        }),
      });
      if (!resp.ok) return null;
      const data = (await resp.json()) as {
        content?: Array<{ type?: string; text?: string }>;
      };
      const text = data.content?.find((c) => c.type === 'text')?.text?.trim();
      return text || null;
    }

    if (provider === 'gemini') {
      const targetModel = model || 'gemini-2.0-flash';
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          signal: controller.signal,
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: `${SYSTEM_PROMPT}\n\n${contextBlock}` }] },
            contents: trimmedMessages.map((m) => ({
              role: m.role === 'assistant' ? 'model' : 'user',
              parts: [{ text: m.content }],
            })),
            generationConfig: { maxOutputTokens: 240, temperature: 0.3 },
          }),
        }
      );
      if (!resp.ok) return null;
      const data = (await resp.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      return text || null;
    }

    // Default: OpenAI-compatible chat completions
    const resp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: model || 'gpt-4o-mini',
        max_tokens: 240,
        temperature: 0.3,
        messages: [
          { role: 'system', content: `${SYSTEM_PROMPT}\n\n${contextBlock}` },
          ...trimmedMessages,
        ],
      }),
    });
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content?.trim();
    return text || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function GET() {
  return NextResponse.json({
    aiConfigured: Boolean(process.env.LLM_API_KEY?.trim()),
  });
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  if (isRateLimited(ip)) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a minute.' },
      { status: 429 }
    );
  }

  const contentLengthHeader = req.headers.get('content-length');
  if (contentLengthHeader && Number(contentLengthHeader) > MAX_BODY_BYTES) {
    return NextResponse.json(
      { error: 'Payload exceeds 12 KB limit.' },
      { status: 413 }
    );
  }

  let rawBody: string;
  try {
    rawBody = await req.text();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  if (Buffer.byteLength(rawBody, 'utf8') > MAX_BODY_BYTES) {
    return NextResponse.json(
      { error: 'Payload exceeds 12 KB limit.' },
      { status: 413 }
    );
  }

  let payload: ChatRequestPayload;
  try {
    payload = JSON.parse(rawBody) as ChatRequestPayload;
  } catch {
    return NextResponse.json({ error: 'Malformed JSON payload.' }, { status: 400 });
  }

  const safeSummary = sanitizeChatSummary(payload?.summary);
  if (
    !payload ||
    typeof payload !== 'object' ||
    !safeSummary ||
    !Array.isArray(payload.messages)
  ) {
    return NextResponse.json(
      { error: 'Request must include a valid aggregated summary and messages.' },
      { status: 400 }
    );
  }

  const lastMessages: ChatMessageInput[] = payload.messages
    .slice(-6)
    .filter(
      (m): m is ChatMessageInput =>
        Boolean(m) &&
        (m.role === 'user' || m.role === 'assistant') &&
        typeof m.content === 'string' &&
        m.content.trim().length > 0
    );

  const lastUserMsg =
    [...lastMessages].reverse().find((m) => m.role === 'user')?.content ??
    'What should I do first?';

  const firstName =
    typeof payload.firstName === 'string'
      ? payload.firstName.trim().slice(0, 40)
      : undefined;

  const llmReply = await callConfiguredLlm(safeSummary, lastMessages);
  if (llmReply) {
    return NextResponse.json({ mode: 'ai', reply: llmReply });
  }

  const fallbackReply = answerLocallyFromSummary(
    lastUserMsg,
    safeSummary,
    firstName
  );
  return NextResponse.json({ mode: 'local', reply: fallbackReply });
}
