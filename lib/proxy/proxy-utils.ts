import pool from '@/lib/mysql';
import { RowDataPacket } from 'mysql2';
import { ProxyConfig, ProxyStatus } from '@/types/proxy';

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
  use_global_override: number;
  status_connected: number | null;
  status_latency: number | null;
  status_last_check: number | null;
  status_error: string | null;
  created_at: number;
  updated_at: number;
}

function parseProxyConfig(row: ProxyConfigRow) {
  return {
    id: row.id,
    configType: row.config_type as 'global' | 'provider',
    targetId: row.target_id || undefined,
    enabled: row.enabled === 1,
    protocol: row.protocol as ProxyConfig['protocol'],
    host: row.host,
    port: row.port,
    username: row.username || undefined,
    password: row.password || undefined,
    useGlobalOverride: row.use_global_override === 1,
    statusConnected: row.status_connected === null ? null : row.status_connected === 1,
    statusLatency: row.status_latency,
    statusLastCheck: row.status_last_check,
    statusError: row.status_error,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function getGlobalProxyConfig(): Promise<ProxyConfig | null> {
  const [rows] = await pool.query<(ProxyConfigRow & RowDataPacket)[]>(
    `SELECT * FROM proxy_configs WHERE config_type = 'global' LIMIT 1`
  );
  if (rows.length === 0) return null;
  const row = parseProxyConfig(rows[0]);
  return {
    enabled: row.enabled,
    protocol: row.protocol,
    host: row.host,
    port: row.port,
    username: row.username,
    password: row.password,
  };
}

export async function getProviderProxyConfig(providerId: string): Promise<ProxyConfig | null> {
  console.log(`[getProviderProxyConfig] Querying for provider: "${providerId}"`);

  const [rows] = await pool.query<(ProxyConfigRow & RowDataPacket)[]>(
    `SELECT * FROM proxy_configs WHERE config_type = 'provider' AND target_id = ? LIMIT 1`,
    [providerId]
  );

  console.log(`[getProviderProxyConfig] Found ${rows.length} row(s) for provider "${providerId}"`);
  if (rows.length > 0) {
    console.log(`[getProviderProxyConfig] Row data:`, JSON.stringify(rows[0], null, 2));
  }

  if (rows.length === 0) return null;
  const row = parseProxyConfig(rows[0]);
  if (!row.enabled) {
    console.warn(`[getProviderProxyConfig] Provider "${providerId}" exists but enabled=${row.enabled}`);
    return null;
  }

  if (row.useGlobalOverride) {
    console.log(`[getProviderProxyConfig] Provider "${providerId}" using global override`);
    return {
      enabled: true,
      protocol: row.protocol,
      host: row.host,
      port: row.port,
      username: row.username,
      password: row.password,
    };
  }

  const providerOwnConfig: ProxyConfig = {
    enabled: true,
    protocol: row.protocol,
    host: row.host,
    port: row.port,
    username: row.username,
    password: row.password,
  };

  console.log(`[getProviderProxyConfig] Provider "${providerId}" has own config:`, JSON.stringify(providerOwnConfig));

  if (row.host && row.port) {
    console.log(`[getProviderProxyConfig] Returning provider's own proxy config for "${providerId}"`);
    return providerOwnConfig;
  }

  const globalConfig = await getGlobalProxyConfig();
  if (globalConfig && globalConfig.enabled) {
    console.log(`[getProviderProxyConfig] Falling back to global proxy for "${providerId}"`);
    return globalConfig;
  }

  console.warn(`[getProviderProxyConfig] No valid proxy config found for "${providerId}"`);
  return null;
}

export async function getAllProxyConfigs() {
  const [rows] = await pool.query<(ProxyConfigRow & RowDataPacket)[]>(
    `SELECT * FROM proxy_configs ORDER BY config_type, target_id`
  );
  return rows.map(parseProxyConfig);
}

export function getEffectiveProxyForRequest(
  providerId: string,
  globalProxy: ProxyConfig | null,
  providerProxyConfig: ProxyConfig | null
): ProxyConfig | null {
  if (providerProxyConfig && providerProxyConfig.enabled) {
    return providerProxyConfig;
  }
  if (globalProxy && globalProxy.enabled) {
    return globalProxy;
  }
  return null;
}

export async function testProxyConnection(config: ProxyConfig): Promise<ProxyStatus> {
  const now = Date.now();
  try {
    const { fetchWithProxy } = await import('./proxy-agent');

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    const start = Date.now();
    const response = await fetchWithProxy('https://httpbin.org/ip', config, {
      signal: controller.signal,
    });
    clearTimeout(timeout);

    const latency = Date.now() - start;

    return {
      connected: response.ok,
      latency,
      lastCheckedAt: now,
    };
  } catch (e: any) {
    return {
      connected: false,
      lastCheckedAt: now,
      error: e.message || 'Connection failed',
    };
  }
}
