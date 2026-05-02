export type ProxyProtocol = 'http' | 'https' | 'socks5';

export interface ProxyConfig {
  enabled: boolean;
  protocol: ProxyProtocol;
  host: string;
  port: number;
  username?: string;
  password?: string;
}

export interface ProviderProxySetting {
  providerId: string;
  useProxy: boolean;
  overrideGlobalProxy?: boolean;
  customProxyConfig?: Partial<ProxyConfig>;
}

export interface ProxyStatus {
  connected: boolean;
  latency?: number;
  lastCheckedAt: number;
  error?: string;
}

export interface FullProxyConfig {
  globalProxy: ProxyConfig;
  providerSettings: ProviderProxySetting[];
  status: Record<string, ProxyStatus>;
}
