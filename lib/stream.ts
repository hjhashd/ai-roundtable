import { StreamChunk } from '@/types/chat';

export async function* parseSSEStream(
  reader: ReadableStreamDefaultReader<Uint8Array>
): AsyncGenerator<StreamChunk> {
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      
      if (done) {
        if (buffer.trim()) {
          const chunk = parseSSELine(buffer);
          if (chunk) yield chunk;
        }
        yield { content: '', done: true };
        return;
      }

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const chunk = parseSSELine(line);
        if (chunk) yield chunk;
      }
    }
  } finally {
    try { reader.releaseLock(); } catch {}
  }
}

function parseSSELine(line: string): StreamChunk | null {
  const trimmed = line.trim();
  
  if (!trimmed || trimmed.startsWith(':')) {
    return null;
  }

  if (trimmed === 'data: [DONE]') {
    return { content: '', done: true };
  }

  if (!trimmed.startsWith('data: ')) {
    return null;
  }

  const jsonStr = trimmed.slice(6);
  
  try {
    const data = JSON.parse(jsonStr);
    
    if (data.done !== undefined || data.content !== undefined) {
      return data as StreamChunk;
    }

    const content = data.choices?.[0]?.delta?.content || '';
    const finishReason = data.choices?.[0]?.finish_reason;
    
    if (finishReason) {
      return {
        content,
        done: true,
        finishReason,
        usage: data.usage ? {
          promptTokens: data.usage.prompt_tokens,
          completionTokens: data.usage.completion_tokens,
          totalTokens: data.usage.total_tokens,
        } : undefined,
      };
    }

    return {
      content,
      done: false,
    };
  } catch {
    return {
      content: '',
      done: false,
      error: {
        code: 'PARSE_ERROR',
        message: `Failed to parse SSE data: ${jsonStr.slice(0, 100)}`,
        retryable: false,
      },
    };
  }
}

export async function streamToResponse(
  chunks: AsyncGenerator<StreamChunk>,
  signal?: AbortSignal
): Promise<ReadableStream<Uint8Array>> {
  const encoder = new TextEncoder();

  return new ReadableStream({
    async start(controller) {
      try {
        for await (const chunk of chunks) {
          if (signal?.aborted) {
            controller.close();
            return;
          }
          const data = JSON.stringify(chunk);
          controller.enqueue(encoder.encode(`data: ${data}\n\n`));
        }
      } catch (error: any) {
        const errorChunk: StreamChunk = {
          content: '',
          done: true,
          error: {
            code: 'STREAM_ERROR',
            message: error.message || 'Unknown stream error',
            retryable: true,
          },
        };
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(errorChunk)}\n\n`));
      } finally {
        controller.close();
      }
    },
  });
}

export async function mergeChunks(chunks: AsyncGenerator<StreamChunk>): Promise<string> {
  let fullContent = '';
  for await (const chunk of chunks) {
    fullContent += chunk.content;
  }
  return fullContent;
}
