import { ProxyAgent, setGlobalDispatcher } from 'undici';
import { HttpsProxyAgent } from 'https-proxy-agent';
import { SocksProxyAgent } from 'socks-proxy-agent';
import { ProxyConfig } from '@/types/proxy';

let globalProxyAgent: ProxyAgent | null = null;

export function createProxyAgent(config: ProxyConfig) {
  const { protocol, host, port, username, password } = config;

  let proxyUrl: string;
  if (username && password) {
    proxyUrl = `${protocol}://${encodeURIComponent(username)}:${encodeURIComponent(password)}@${host}:${port}`;
  } else {
    proxyUrl = `${protocol}://${host}:${port}`;
  }

  switch (protocol) {
    case 'http':
    case 'https':
      return new HttpsProxyAgent(proxyUrl);
    case 'socks5':
      return new SocksProxyAgent(proxyUrl);
    default:
      throw new Error(`Unsupported proxy protocol: ${protocol}`);
  }
}

export function createUndiciProxyAgent(config: ProxyConfig): ProxyAgent {
  const { protocol, host, port, username, password } = config;

  let proxyUrl: string;
  if (username && password) {
    proxyUrl = `${protocol}://${encodeURIComponent(username)}:${encodeURIComponent(password)}@${host}:${port}`;
  } else {
    proxyUrl = `${protocol}://${host}:${port}`;
  }

  return new ProxyAgent(proxyUrl);
}

export async function fetchWithProxy(url: string, config: ProxyConfig, options: RequestInit = {}): Promise<Response> {
  const agent = createUndiciProxyAgent(config);

  const { fetch: undiciFetch } = await import('undici');

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const response = await (undiciFetch as any)(url, {
    ...options,
    dispatcher: agent,
  });

  return response as unknown as Response;
}
