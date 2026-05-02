import { NextResponse } from 'next/server';
import { ProviderType } from '@/types/chat';
import pool from '@/lib/mysql';
import { RowDataPacket } from 'mysql2';
import { getProviderProxyConfig } from '@/lib/proxy/proxy-utils';
import { fetchWithProxy } from '@/lib/proxy/proxy-agent';

interface CustomProviderRow extends RowDataPacket {
  id: string;
  base_url: string;
  api_key: string;
  protocol: string;
}

export async function POST(req: Request) {
  try {
    const { provider, apiKey, baseUrl, protocol } = await req.json();

    if (!provider) {
      return NextResponse.json({ valid: false, error: 'Provider is required' }, { status: 400 });
    }

    if (provider.startsWith('custom_')) {
      return validateCustomProvider(provider, baseUrl, apiKey, protocol);
    }

    if (!apiKey) {
      return NextResponse.json({ valid: false, error: 'API Key is required' }, { status: 400 });
    }

    if (provider === 'gemini') {
      return validateGemini(apiKey);
    }

    if (provider === 'deepseek' || provider === 'kimi' || provider === 'siliconflow') {
      return validateOpenAICompatible(provider as 'deepseek' | 'kimi' | 'siliconflow', apiKey);
    }

    return NextResponse.json({ valid: false, error: 'Unknown provider' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ valid: false, error: error.message }, { status: 500 });
  }
}

async function validateCustomProvider(
  providerId: string,
  baseUrl?: string,
  apiKey?: string,
  protocol?: string
) {
  let customProvider: CustomProviderRow | null = null;

  if (!baseUrl && !apiKey) {
    const [rows] = await pool.query<(CustomProviderRow & RowDataPacket)[]>(
      'SELECT id, base_url, api_key, protocol FROM custom_providers WHERE id = ? LIMIT 1',
      [providerId]
    );
    if (rows.length > 0) {
      customProvider = rows[0];
    }
  }

  const effectiveBaseUrl = baseUrl || customProvider?.base_url;
  const effectiveApiKey = apiKey || customProvider?.api_key;
  const effectiveProtocol = protocol || customProvider?.protocol || 'openai-compatible';

  if (!effectiveApiKey || !effectiveBaseUrl) {
    return NextResponse.json({ valid: false, models: [], error: 'API Key and Base URL are required' });
  }

  const cleanBaseUrl = effectiveBaseUrl.replace(/\/+$/, '');

  if (effectiveProtocol === 'gemini') {
    return validateCustomGemini(effectiveApiKey, providerId);
  }

  return validateCustomOpenAICompatible(cleanBaseUrl, effectiveApiKey, providerId);
}

async function validateCustomGemini(apiKey: string, providerId?: string) {
  try {
    const proxyConfig = providerId ? await getProviderProxyConfig(providerId) : null;
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;
    console.log('[validateCustomGemini] Fetching URL:', url.replace(/key=.*/, 'key=***'));

    let response: Response;

    if (proxyConfig && proxyConfig.enabled) {
      console.log('[validateCustomGemini] Using undici proxy:', proxyConfig.host, proxyConfig.port);
      response = await fetchWithProxy(url, proxyConfig);
    } else {
      response = await fetch(url);
    }

    if (!response.ok) return NextResponse.json({ valid: false, models: [] });

    const data = await response.json();
    const models = (data.models || [])
      .filter((m: any) => m.supportedGenerationMethods?.includes('generateContent'))
      .map((m: any) => m.name.replace('models/', ''));

    return NextResponse.json({ valid: true, models });
  } catch (error: any) {
    console.error('[validateCustomGemini] Exception:', error.message);
    return NextResponse.json({ valid: false, models: [], error: error.message || 'Connection failed' });
  }
}

async function validateCustomOpenAICompatible(baseUrl: string, apiKey: string, providerId?: string) {
  try {
    const proxyConfig = providerId ? await getProviderProxyConfig(providerId) : null;
    const url = `${baseUrl}/models`;
    console.log('[validateCustomOpenAICompatible] Fetching URL:', url);

    let response: Response;

    if (proxyConfig && proxyConfig.enabled) {
      console.log('[validateCustomOpenAICompatible] Using undici proxy:', proxyConfig.host, proxyConfig.port);
      response = await fetchWithProxy(url, proxyConfig, {
        headers: { 'Authorization': `Bearer ${apiKey}` },
      });
    } else {
      response = await fetch(url, {
        headers: { 'Authorization': `Bearer ${apiKey}` },
      });
    }

    if (!response.ok) return NextResponse.json({ valid: false, models: [] });

    const data = await response.json();
    const models = (data.data || []).map((m: any) => m.id);

    return NextResponse.json({ valid: true, models });
  } catch (error: any) {
    console.error('[validateCustomOpenAICompatible] Exception:', error.message);
    return NextResponse.json({ valid: false, models: [], error: error.message || 'Connection failed' });
  }
}

async function validateGemini(apiKey: string) {
  try {
    const proxyConfig = await getProviderProxyConfig('gemini');
    console.log('[validateGemini] Proxy config result:', JSON.stringify(proxyConfig, null, 2));

    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;
    console.log('[validateGemini] Fetching URL:', url.replace(/key=.*/, 'key=***'));

    let response: Response;

    if (proxyConfig && proxyConfig.enabled) {
      console.log('[validateGemini] Using undici proxy:', proxyConfig.host, proxyConfig.port);
      try {
        response = await fetchWithProxy(url, proxyConfig);
        console.log('[validateGemini] Undici fetch successful');
      } catch (proxyError: any) {
        console.error('[validateGemini] Undici proxy fetch failed:', proxyError.message);
        throw proxyError;
      }
    } else {
      console.warn('[validateGemini] No proxy config, using direct connection');
      response = await fetch(url);
    }

    console.log('[validateGemini] Response status:', response.status, response.statusText);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[validateGemini] Error response:', errorText);
      return NextResponse.json({ valid: false, models: [], error: `HTTP ${response.status}: ${errorText}` });
    }

    const data = await response.json();
    console.log('[validateGemini] Raw data keys:', Object.keys(data));
    console.log('[validateGemini] Models count:', data.models?.length || 0);

    const models = (data.models || [])
      .filter((m: any) => m.supportedGenerationMethods?.includes('generateContent'))
      .map((m: any) => m.name.replace('models/', ''));

    console.log('[validateGemini] Filtered models:', models);

    if (models.length === 0) {
      console.warn('[validateGemini] No valid models found after filtering');
    }

    return NextResponse.json({ valid: true, models });
  } catch (error: any) {
    console.error('[validateGemini] Exception details:', {
      name: error.name,
      message: error.message,
      code: error.code,
      cause: error.cause,
      stack: error.stack?.split('\n').slice(0, 5).join('\n'),
    });
    return NextResponse.json({ valid: false, models: [], error: error.message || 'Connection failed' });
  }
}

async function validateOpenAICompatible(provider: Extract<ProviderType, 'deepseek' | 'kimi' | 'siliconflow'>, apiKey: string) {
  const baseUrls: Record<string, string> = {
    deepseek: 'https://api.deepseek.com/v1',
    kimi: 'https://api.moonshot.cn/v1',
    siliconflow: 'https://api.siliconflow.cn/v1',
  };

  try {
    const proxyConfig = await getProviderProxyConfig(provider);
    const url = `${baseUrls[provider]}/models`;
    console.log(`[validateOpenAICompatible] Fetching URL for ${provider}:`, url);

    let response: Response;

    if (proxyConfig && proxyConfig.enabled) {
      console.log(`[validateOpenAICompatible] Using undici proxy for ${provider}:`, proxyConfig.host, proxyConfig.port);
      response = await fetchWithProxy(url, proxyConfig, {
        headers: { 'Authorization': `Bearer ${apiKey}` },
      });
    } else {
      response = await fetch(url, {
        headers: { 'Authorization': `Bearer ${apiKey}` },
      });
    }

    console.log(`[validateOpenAICompatible] Response status for ${provider}:`, response.status);

    if (!response.ok) return NextResponse.json({ valid: false, models: [] });

    const data = await response.json();
    const models = (data.data || []).map((m: any) => m.id);

    return NextResponse.json({ valid: true, models });
  } catch (error: any) {
    console.error(`[validateOpenAICompatible] Exception for ${provider}:`, error.message);
    return NextResponse.json({ valid: false, models: [], error: error.message || 'Connection failed' });
  }
}
