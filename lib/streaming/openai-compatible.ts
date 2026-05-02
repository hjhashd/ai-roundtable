import { APIError } from '@/lib/errors';
import { ProviderType, StreamChunk } from '@/types/chat';

export function buildOpenAICompatibleHeaders(apiKey: string): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${apiKey}`,
  };
}

export async function* streamOpenAICompatible(
  baseUrl: string,
  apiKey: string,
  model: string,
  messages: { role: string; content: string }[],
  signal?: AbortSignal
): AsyncGenerator<StreamChunk> {
  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: buildOpenAICompatibleHeaders(apiKey),
    body: JSON.stringify({
      model,
      messages,
      stream: true,
    }),
    signal,
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new APIError(
      response.status === 401 ? 'UNAUTHORIZED'
        : response.status === 429 ? 'RATE_LIMITED'
        : 'SERVER_ERROR',
      `API error ${response.status}: ${errorBody.slice(0, 200)}`,
      response.status < 500
    );
  }

  const reader = response.body?.getReader();
  if (!reader) throw new APIError('STREAM_ERROR', 'No response body', false);

  yield* parseOpenAISSEStream(reader, signal);
}

async function* parseOpenAISSEStream(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  signal?: AbortSignal
): AsyncGenerator<StreamChunk> {
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      if (signal?.aborted) {
        yield { content: '', done: true };
        return;
      }

      const { done, value } = await reader.read();
      
      if (done) {
        yield { content: '', done: true };
        return;
      }

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith(':')) continue;
        if (trimmed === 'data: [DONE]') continue;
        if (!trimmed.startsWith('data: ')) continue;

        try {
          const json = JSON.parse(trimmed.slice(6));
          const delta = json.choices?.[0]?.delta;
          const finishReason = json.choices?.[0]?.finish_reason;
          const content = delta?.content || '';

          if (finishReason) {
            yield {
              content,
              done: true,
              finishReason,
              usage: json.usage ? {
                promptTokens: json.usage.prompt_tokens || 0,
                completionTokens: json.usage.completion_tokens || 0,
                totalTokens: json.usage.total_tokens || 0,
              } : undefined,
            };
          } else if (content) {
            yield { content, done: false };
          }
        } catch {
          yield {
            content: '',
            done: false,
            error: { code: 'PARSE_ERROR', message: 'Failed to parse chunk', retryable: false },
          };
        }
      }
    }
  } finally {
    try { reader.releaseLock(); } catch {}
  }
}
