"use client";
import { useState, useCallback, useEffect } from 'react';
import { StreamChunk, ProviderType } from '@/types/chat';
import { APIError } from '@/lib/errors';

interface UseStreamingChatOptions {
  onChunk?: (chunk: StreamChunk) => void;
  apiKeys: Partial<Record<ProviderType, string>>;
  customProviderApiKeys?: Record<string, string>;
}

interface UseStreamingChatReturn {
  sendMessage: (
    modelId: string,
    provider: ProviderType | string,
    history: { role: string; content: string }[],
    systemInstruction: string,
  ) => Promise<{ content: string; thinkingContent?: string; usage?: StreamChunk['usage']; finishReason?: string }>;
  cancelStream: () => void;
  cancelAllStreams: () => void;
  isStreaming: boolean;
}

export function useStreamingChat(options: UseStreamingChatOptions): UseStreamingChatReturn {
  const { onChunk, apiKeys, customProviderApiKeys } = options;
  const [activeStreams, setActiveStreams] = useState<Map<string, AbortController>>(new Map());
  const [isStreaming, setIsStreaming] = useState(false);
  const currentAbortRef = { current: null as AbortController | null };

  useEffect(() => {
    return () => {
      activeStreams.forEach(ctrl => ctrl.abort());
    };
  }, []);

  const sendMessage = useCallback(async (
    modelId: string,
    provider: ProviderType | string,
    history: { role: string; content: string }[],
    systemInstruction: string,
  ): Promise<{ content: string; thinkingContent?: string; usage?: StreamChunk['usage']; finishReason?: string }> => {
    const abortController = new AbortController();
    currentAbortRef.current = abortController;
    const streamId = Math.random().toString(36).substring(7);

    setActiveStreams(prev => new Map(prev).set(streamId, abortController));
    setIsStreaming(true);

    try {
      const isCustomProvider = typeof provider === 'string' && provider.startsWith('custom_');
      const apiKey = isCustomProvider
        ? (customProviderApiKeys?.[provider] || '')
        : apiKeys[provider as ProviderType];

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          modelId,
          provider,
          history,
          systemInstruction,
          apiKey,
          stream: true,
        }),
        signal: abortController.signal,
      });

      if (!response.ok) {
        const errorBody = await response.text();
        throw new APIError(
          response.status === 401 ? 'UNAUTHORIZED'
            : response.status === 429 ? 'RATE_LIMITED'
            : 'SERVER_ERROR',
          `HTTP ${response.status}: ${errorBody.slice(0, 200)}`,
          response.status >= 500 || response.status === 429
        );
      }

      const reader = response.body?.getReader();
      if (!reader) throw new APIError('STREAM_ERROR', 'No response body', false);

      const decoder = new TextDecoder();
      let buffer = '';
      let fullContent = '';
      let fullThinkingContent = '';
      let finalUsage: StreamChunk['usage'];
      let finalFinishReason: string | undefined;

      while (true) {
        const { done, value } = await reader.read();
        
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || trimmed.startsWith(':') || !trimmed.startsWith('data: ')) continue;

          try {
            const chunk: StreamChunk = JSON.parse(trimmed.slice(6));
            
            if (chunk.error) {
              throw new APIError(
                chunk.error.code as any,
                chunk.error.message,
                chunk.error.retryable
              );
            }

            fullContent += chunk.content;
            if (chunk.thinkingContent) {
              fullThinkingContent += chunk.thinkingContent;
            }
            if (chunk.usage) finalUsage = chunk.usage;
            if (chunk.finishReason) finalFinishReason = chunk.finishReason;

            onChunk?.(chunk);

            if (chunk.done) break;
          } catch (e) {
            if (e instanceof APIError) throw e;
          }
        }
      }

      return { content: fullContent, thinkingContent: fullThinkingContent || undefined, usage: finalUsage, finishReason: finalFinishReason };
    } catch (error: any) {
      if (error.name === 'AbortError') {
        return { content: '' };
      }
      if (error instanceof APIError) {
        throw error;
      }
      throw new APIError('NETWORK_ERROR', error.message || 'Network error', true);
    } finally {
      setActiveStreams(prev => {
        const next = new Map(prev);
        next.delete(streamId);
        return next;
      });
      if (currentAbortRef.current === abortController) {
        currentAbortRef.current = null;
      }
      setIsStreaming(false);
    }
  }, [apiKeys, customProviderApiKeys, onChunk]);

  const cancelStream = useCallback(() => {
    if (currentAbortRef.current) {
      currentAbortRef.current.abort();
      currentAbortRef.current = null;
    }
  }, []);

  const cancelAllStreams = useCallback(() => {
    activeStreams.forEach(ctrl => ctrl.abort());
    setActiveStreams(new Map());
    currentAbortRef.current = null;
    setIsStreaming(false);
  }, [activeStreams]);

  return { sendMessage, cancelStream, cancelAllStreams, isStreaming };
}
