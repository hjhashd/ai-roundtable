import { NextResponse } from 'next/server';
import { ProviderType } from '@/types/chat';
import pool from '@/lib/mysql';
import { RowDataPacket } from 'mysql2';
import { ProxyConfig } from '@/types/proxy';
import { fetchWithProxy, createUndiciProxyAgent } from '@/lib/proxy/proxy-agent';
import { selectBestKey, handleSuccess, handleFailure } from '@/lib/services/key-rotation';
import { decryptData } from '@/lib/crypto';

const PROVIDER_BASE_URLS: Record<ProviderType, string> = {
  gemini: '',
  deepseek: 'https://api.deepseek.com/v1',
  kimi: 'https://api.moonshot.cn/v1',
  siliconflow: 'https://api.siliconflow.cn/v1',
};

interface ProxyConfigRow extends RowDataPacket {
  id: number;
  config_type: string;
  target_id: string | null;
  enabled: number;
  protocol: string;
  host: string;
  port: number;
  username: string | null;
  password: string | null;
}

interface CustomProviderRow extends RowDataPacket {
  id: string;
  base_url: string;
  api_key: string;
  protocol: string;
  use_proxy: number;
  proxy_enabled: number;
}

function getEncryptionKey(): string {
  return process.env.ENCRYPTION_MASTER_KEY || 'ai-roundtable-default-master-key-2026';
}

async function getCustomProviderData(providerId: string): Promise<CustomProviderRow | null> {
  const [rows] = await pool.query<(CustomProviderRow & RowDataPacket)[]>(
    'SELECT id, base_url, api_key, protocol, use_proxy, proxy_enabled FROM custom_providers WHERE id = ? AND enabled = 1 LIMIT 1',
    [providerId]
  );
  return rows.length > 0 ? rows[0] : null;
}

async function getProxyAgentForProvider(providerId: string) {
  const [globalRows] = await pool.query<(ProxyConfigRow & RowDataPacket)[]>(
    "SELECT * FROM proxy_configs WHERE config_type = 'global' LIMIT 1"
  );

  const [providerRows] = await pool.query<(ProxyConfigRow & RowDataPacket)[]>(
    "SELECT * FROM proxy_configs WHERE config_type = 'provider' AND target_id = ? AND enabled = 1 LIMIT 1",
    [providerId]
  );

  if (providerRows.length > 0) {
    const row = providerRows[0];
    return buildProxyAgentFromRow(row);
  }

  if (globalRows.length > 0 && globalRows[0].enabled === 1) {
    const row = globalRows[0];
    return buildProxyAgentFromRow(row);
  }

  return null;
}

function buildProxyAgentFromRow(row: ProxyConfigRow): ProxyConfig {
  return {
    enabled: true,
    protocol: row.protocol as ProxyConfig['protocol'],
    host: row.host,
    port: row.port,
    username: row.username || undefined,
    password: row.password || undefined,
  };
}

async function resolveApiKey(
  providerId: string,
  fallbackKey: string,
): Promise<{ apiKey: string; apiKeyId: string | null }> {
  try {
    const result = await selectBestKey(providerId);
    const encryptionKey = getEncryptionKey();
    const decrypted = await decryptData(result.selectedKey.encryptedKey, encryptionKey);
    console.log(`[KeyRotation] 选择密钥: ${result.selectedKey.keyName} (${result.rotationReason}) for ${providerId}`);
    return { apiKey: decrypted, apiKeyId: result.selectedKey.id };
  } catch {
    if (fallbackKey) {
      console.log(`[KeyRotation] 回退到原有密钥: ${providerId}`);
      return { apiKey: fallbackKey, apiKeyId: null };
    }
    throw { name: 'NoAvailableKeyError', message: `供应商 ${providerId} 没有可用的API密钥` };
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { provider, apiKey, stream } = body;

    if (!provider) {
      return NextResponse.json({ error: 'Provider is required' }, { status: 400 });
    }

    if (provider.startsWith('custom_')) {
      return handleCustomProvider(provider, body, req.signal);
    }

    if (provider === 'gemini') {
      return handleGemini(body, req.signal);
    }

    if (provider === 'deepseek' || provider === 'kimi' || provider === 'siliconflow') {
      return handleOpenAICompatible(provider as 'deepseek' | 'kimi' | 'siliconflow', body, req.signal);
    }

    return NextResponse.json({ error: `Unknown provider: ${provider}` }, { status: 400 });
  } catch (error: any) {
    console.error('API Route Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

async function handleCustomProvider(providerId: string, body: any, signal: AbortSignal) {
  const customProvider = await getCustomProviderData(providerId);
  if (!customProvider) {
    return NextResponse.json({ error: `Custom provider not found or disabled: ${providerId}` }, { status: 404 });
  }

  const proxyConfig = await getProxyAgentForProvider(providerId);

  if (customProvider.protocol === 'gemini') {
    return handleCustomGemini(providerId, customProvider.api_key, body, signal);
  }

  return handleCustomOpenAICompatible(providerId, customProvider, body, signal, proxyConfig);
}

async function createAgentForFetch(proxyConfig: ProxyConfig) {
  const { createProxyAgent } = await import('@/lib/proxy/proxy-agent');
  return createProxyAgent(proxyConfig);
}

async function handleCustomGemini(
  providerId: string,
  apiKey: string,
  body: any,
  signal: AbortSignal
) {
  const { modelId, history, systemInstruction, stream } = body;
  let apiKeyId: string | null = null;
  let resolvedApiKey = apiKey;
  const startTime = Date.now();

  try {
    const resolved = await resolveApiKey(providerId, apiKey);
    resolvedApiKey = resolved.apiKey;
    apiKeyId = resolved.apiKeyId;
  } catch {}

  try {
    const { GoogleGenAI } = await import('@google/genai');
    const genAI = new GoogleGenAI({ apiKey: resolvedApiKey });

    const contents = history.map((h: any) => ({
      role: h.role === 'user' ? 'user' : 'model',
      parts: [{ text: h.role === 'assistant' ? `[${h.modelId || ''}]: ${h.content}` : h.content }]
    }));

    if (stream) {
      const responseStream = await genAI.models.generateContentStream({
        model: modelId,
        contents,
        config: { systemInstruction },
      });

      const encoder = new TextEncoder();
      const readable = new ReadableStream({
        async start(controller) {
          try {
            for await (const chunk of responseStream) {
              if (signal.aborted) break;
              const text = chunk.text || '';
              if (text) {
                controller.enqueue(
                  encoder.encode(`data: ${JSON.stringify({ content: text, done: false, provider: providerId, model: modelId })}\n\n`)
                );
              }
            }
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ content: '', done: true, finishReason: 'stop' })}\n\n`)
            );
            controller.close();
          } catch (e: any) {
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ content: '', done: true, error: { code: 'STREAM_ERROR', message: e.message, retryable: true } })}\n\n`)
            );
            controller.close();
          }
        },
      });

      return new Response(readable, {
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive',
        },
      });
    }

    const result = await genAI.models.generateContent({
      model: modelId,
      contents,
      config: { systemInstruction },
    });

    if (apiKeyId) {
      handleSuccess(apiKeyId, Date.now() - startTime).catch(() => {});
    }
    return NextResponse.json({ text: result.text });
  } catch (error: any) {
    if (apiKeyId) {
      handleFailure(apiKeyId, {
        errorMessage: error.message,
        errorType: 'server_error',
        responseTimeMs: Date.now() - startTime,
        requestModel: modelId,
      }).catch(() => {});
    }
    console.error('Custom Gemini API Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

async function handleCustomOpenAICompatible(
  providerId: string,
  customProvider: CustomProviderRow,
  body: any,
  signal: AbortSignal,
  proxyConfig: ProxyConfig | null
) {
  const { modelId, history, systemInstruction, stream } = body;
  const baseUrl = customProvider.base_url.replace(/\/+$/, '');
  const apiKey = customProvider.api_key;
  let apiKeyId: string | null = null;
  let resolvedApiKey = apiKey;
  const startTime = Date.now();

  try {
    const resolved = await resolveApiKey(providerId, apiKey);
    resolvedApiKey = resolved.apiKey;
    apiKeyId = resolved.apiKeyId;
  } catch {}

  const messages: { role: string; content: string }[] = [];
  if (systemInstruction) {
    messages.push({ role: 'system', content: systemInstruction });
  }
  messages.push(...history.map((h: any) => ({
    role: h.role,
    content: h.content,
  })));

  try {
    const fetchOptions: RequestInit = {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${resolvedApiKey}`,
      },
      body: JSON.stringify({
        model: modelId,
        messages,
        stream: !!stream,
      }),
      signal,
    };

    let response: Response;
    const fetchUrl = `${baseUrl}/chat/completions`;
    if (proxyConfig) {
      console.log(`[custom:${providerId}] Using proxy: ${proxyConfig.host}:${proxyConfig.port}`);
      response = await fetchWithProxy(fetchUrl, proxyConfig, fetchOptions);
    } else {
      response = await fetch(fetchUrl, fetchOptions);
    }

    if (!response.ok) {
      const errorText = await response.text();
      if (apiKeyId) {
        handleFailure(apiKeyId, {
          errorMessage: `HTTP ${response.status}: ${errorText.slice(0, 200)}`,
          errorType: classifyHttpError(response.status),
          responseStatus: response.status,
          responseTimeMs: Date.now() - startTime,
          requestModel: modelId,
          requestUrl: fetchUrl,
        }).catch(() => {});
      }
      return NextResponse.json(
        { error: `Provider error: ${response.status} - ${errorText.slice(0, 200)}` },
        { status: response.status }
      );
    }

    if (apiKeyId) {
      handleSuccess(apiKeyId, Date.now() - startTime).catch(() => {});
    }

    if (stream) {
      return buildStreamResponse(response, signal, providerId, modelId);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || '';
    return NextResponse.json({
      text: content,
      usage: data.usage ? {
        promptTokens: data.usage.prompt_tokens,
        completionTokens: data.usage.completion_tokens,
        totalTokens: data.usage.total_tokens,
      } : undefined,
    });
  } catch (error: any) {
    if (apiKeyId) {
      handleFailure(apiKeyId, {
        errorMessage: error.message,
        errorType: error.name === 'AbortError' ? 'timeout' : 'network',
        responseTimeMs: Date.now() - startTime,
        requestModel: modelId,
      }).catch(() => {});
    }
    console.error('Custom OpenAI Compatible Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

async function handleGemini(body: any, signal: AbortSignal) {
  const { modelId, history, systemInstruction, apiKey, stream } = body;
  let apiKeyId: string | null = null;
  let resolvedApiKey = apiKey;
  const startTime = Date.now();

  try {
    const resolved = await resolveApiKey('gemini', apiKey);
    resolvedApiKey = resolved.apiKey;
    apiKeyId = resolved.apiKeyId;
  } catch {}

  const proxyConfig = await getProxyAgentForProvider('gemini');

  const contents = history.map((h: any) => ({
    role: h.role === 'user' ? 'user' : 'model',
    parts: [{ text: h.role === 'assistant' ? `[${h.modelId || ''}]: ${h.content}` : h.content }]
  }));

  const requestBody: any = {
    contents,
    generationConfig: {
      temperature: 0.7,
      topP: 0.95,
      maxOutputTokens: 8192,
    },
  };

  if (systemInstruction) {
    requestBody.systemInstruction = {
      parts: [{ text: systemInstruction }],
    };
  }

  const baseUrl = `https://generativelanguage.googleapis.com/v1beta/models/${modelId}`;
  const url = stream
    ? `${baseUrl}:streamGenerateContent?alt=sse&key=${resolvedApiKey}`
    : `${baseUrl}:generateContent?key=${resolvedApiKey}`;

  try {
    let response: Response;

    if (proxyConfig) {
      console.log(`[handleGemini] Using proxy: ${proxyConfig.host}:${proxyConfig.port}`);
      response = await fetchWithProxy(url, proxyConfig, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
        signal,
      });
    } else {
      response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
        signal,
      });
    }

    if (!response.ok) {
      const errorText = await response.text();
      if (apiKeyId) {
        handleFailure(apiKeyId, {
          errorMessage: `HTTP ${response.status}: ${errorText.slice(0, 200)}`,
          errorType: classifyHttpError(response.status),
          responseStatus: response.status,
          responseTimeMs: Date.now() - startTime,
          requestModel: modelId,
          requestUrl: url,
        }).catch(() => {});
      }
      console.error(`[handleGemini] API Error: ${response.status} - ${errorText.slice(0, 300)}`);
      return NextResponse.json(
        { error: `Gemini API Error: ${response.status} - ${errorText.slice(0, 200)}` },
        { status: response.status }
      );
    }

    if (apiKeyId) {
      handleSuccess(apiKeyId, Date.now() - startTime).catch(() => {});
    }

    if (stream) {
      return buildGeminiStreamResponse(response, signal, modelId);
    }

    const data = await response.json();
    const content = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return NextResponse.json({
      text: content,
      usage: data.usageMetadata ? {
        promptTokens: data.usageMetadata.promptTokenCount,
        completionTokens: data.usageMetadata.candidatesTokenCount,
        totalTokens: data.usageMetadata.totalTokenCount,
      } : undefined,
    });
  } catch (error: any) {
    if (apiKeyId) {
      handleFailure(apiKeyId, {
        errorMessage: error.message,
        errorType: error.name === 'AbortError' ? 'timeout' : 'network',
        responseTimeMs: Date.now() - startTime,
        requestModel: modelId,
      }).catch(() => {});
    }
    console.error('Gemini API Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

function buildGeminiStreamResponse(
  response: globalThis.Response,
  signal: AbortSignal,
  modelId: string
) {
  const encoder = new TextEncoder();
  const readable = new ReadableStream({
    async start(controller) {
      try {
        const reader = response.body?.getReader();
        if (!reader) {
          controller.close();
          return;
        }

        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          if (signal.aborted) break;

          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });

          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || !trimmed.startsWith('data: ')) continue;

            try {
              const json = JSON.parse(trimmed.slice(6));
              const candidate = json.candidates?.[0];
              const parts = candidate?.content?.parts || [];
              const text = parts
                .filter((p: any) => p.text)
                .map((p: any) => p.text)
                .join('');
              const thoughtText = parts
                .filter((p: any) => p.thought || p.thinking)
                .map((p: any) => p.text || p.thought || '')
                .join('');
              const finishReason = candidate?.finishReason;

              if (text || thoughtText) {
                controller.enqueue(
                  encoder.encode(`data: ${JSON.stringify({ content: text, thinkingContent: thoughtText, done: false, provider: 'gemini', model: modelId })}\n\n`)
                );
              }

              if (finishReason) {
                controller.enqueue(
                  encoder.encode(`data: ${JSON.stringify({
                    content: '',
                    thinkingContent: '',
                    done: true,
                    provider: 'gemini',
                    model: modelId,
                    finishReason,
                    usage: json.usageMetadata ? {
                      promptTokens: json.usageMetadata.promptTokenCount,
                      completionTokens: json.usageMetadata.candidatesTokenCount,
                      totalTokens: json.usageMetadata.totalTokenCount,
                    } : undefined,
                  })}\n\n`)
                );
              }
            } catch {}
          }
        }

        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ content: '', done: true, provider: 'gemini', model: modelId })}\n\n`)
        );
        controller.close();
      } catch (e: any) {
        console.error('[handleGemini] Stream error:', e);
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ content: '', done: true, error: { code: 'STREAM_ERROR', message: e.message, retryable: true } })}\n\n`)
        );
        controller.close();
      }
    },
  });

  return new Response(readable, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}

function classifyHttpError(status: number): string {
  if (status === 401 || status === 403) return 'auth';
  if (status === 429) return 'rate_limit';
  if (status >= 500) return 'server_error';
  return 'server_error';
}

async function handleOpenAICompatible(
  provider: 'deepseek' | 'kimi' | 'siliconflow',
  body: any,
  signal: AbortSignal
) {
  const { modelId, history, systemInstruction, apiKey, stream } = body;
  const baseUrl = PROVIDER_BASE_URLS[provider];
  let apiKeyId: string | null = null;
  let resolvedApiKey = apiKey;
  const startTime = Date.now();

  try {
    const resolved = await resolveApiKey(provider, apiKey);
    resolvedApiKey = resolved.apiKey;
    apiKeyId = resolved.apiKeyId;
  } catch {}

  const proxyConfig = await getProxyAgentForProvider(provider);

  const messages: { role: string; content: string }[] = [];
  if (systemInstruction) {
    messages.push({ role: 'system', content: systemInstruction });
  }
  messages.push(...history.map((h: any) => ({
    role: h.role,
    content: h.content,
  })));

  try {
    const fetchOptions: RequestInit = {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${resolvedApiKey}`,
      },
      body: JSON.stringify({
        model: modelId,
        messages,
        stream: !!stream,
      }),
      signal,
    };

    let response: Response;
    const fetchUrl = `${baseUrl}/chat/completions`;
    if (proxyConfig) {
      console.log(`[${provider}] Using proxy: ${proxyConfig.host}:${proxyConfig.port}`);
      response = await fetchWithProxy(fetchUrl, proxyConfig, fetchOptions);
    } else {
      response = await fetch(fetchUrl, fetchOptions);
    }

    if (!response.ok) {
      const errorText = await response.text();
      if (apiKeyId) {
        handleFailure(apiKeyId, {
          errorMessage: `HTTP ${response.status}: ${errorText.slice(0, 200)}`,
          errorType: classifyHttpError(response.status),
          responseStatus: response.status,
          responseTimeMs: Date.now() - startTime,
          requestModel: modelId,
          requestUrl: fetchUrl,
        }).catch(() => {});
      }
      return NextResponse.json(
        { error: `Provider ${provider} error: ${response.status} - ${errorText.slice(0, 200)}` },
        { status: response.status }
      );
    }

    if (apiKeyId) {
      handleSuccess(apiKeyId, Date.now() - startTime).catch(() => {});
    }

    if (stream) {
      return buildStreamResponse(response, signal, provider, modelId);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || '';
    return NextResponse.json({
      text: content,
      usage: data.usage ? {
        promptTokens: data.usage.prompt_tokens,
        completionTokens: data.usage.completion_tokens,
        totalTokens: data.usage.total_tokens,
      } : undefined,
    });
  } catch (error: any) {
    if (apiKeyId) {
      handleFailure(apiKeyId, {
        errorMessage: error.message,
        errorType: error.name === 'AbortError' ? 'timeout' : 'network',
        responseTimeMs: Date.now() - startTime,
        requestModel: modelId,
      }).catch(() => {});
    }
    console.error(`${provider} API Error:`, error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

function buildStreamResponse(
  response: globalThis.Response,
  signal: AbortSignal,
  provider: string,
  modelId: string
) {
  const encoder = new TextEncoder();
  const readable = new ReadableStream({
    async start(controller) {
      try {
        const reader = response.body?.getReader();
        if (!reader) {
          controller.close();
          return;
        }

        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          if (signal.aborted) break;

          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || trimmed.startsWith(':') || trimmed === 'data: [DONE]') continue;
            if (!trimmed.startsWith('data: ')) continue;

            try {
              const json = JSON.parse(trimmed.slice(6));
              const delta = json.choices?.[0]?.delta;
              const finishReason = json.choices?.[0]?.finish_reason;
              const content = delta?.content || '';
              const reasoningContent = delta?.reasoning_content || '';

              if (finishReason) {
                controller.enqueue(
                  encoder.encode(`data: ${JSON.stringify({
                    content,
                    thinkingContent: reasoningContent,
                    done: true,
                    provider,
                    model: modelId,
                    finishReason,
                    usage: json.usage ? {
                      promptTokens: json.usage.prompt_tokens,
                      completionTokens: json.usage.completion_tokens,
                      totalTokens: json.usage.total_tokens,
                    } : undefined,
                  })}\n\n`)
                );
              } else if (content || reasoningContent) {
                controller.enqueue(
                  encoder.encode(`data: ${JSON.stringify({ content, thinkingContent: reasoningContent, done: false, provider, model: modelId })}\n\n`)
                );
              }
            } catch {}
          }
        }
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ content: '', done: true })}\n\n`)
        );
        controller.close();
      } catch (e: any) {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ content: '', done: true, error: { code: 'STREAM_ERROR', message: e.message, retryable: true } })}\n\n`)
        );
        controller.close();
      }
    },
  });

  return new Response(readable, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}
