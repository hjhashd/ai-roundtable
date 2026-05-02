import { Message, Conversation, ProviderType } from '@/types/chat';
import { ModelEntry } from '@/types/custom-provider';
import {
  ApiKey,
  CreateApiKeyRequest,
  UpdateApiKeyRequest,
  ApiKeysResponse,
  FailureLogFilters,
  FailureLogsResponse,
  HealthStatus,
  Alert,
  AuditLog
} from '@/types/api-key';

export interface ProviderConfigData {
  id: ProviderType;
  apiKey: string;
  availableModels: string[];
  selectedModels: string[];
  activeModels: string[];
  updatedAt: number;
}

export interface ProxyConfigData {
  configType: 'global' | 'provider';
  targetId?: string;
  enabled: boolean;
  protocol: 'http' | 'https' | 'socks5';
  host: string;
  port: number;
  username?: string;
  password?: string;
  useGlobalOverride?: boolean;
  statusConnected?: boolean | null;
  statusLatency?: number | null;
  statusLastCheck?: number | null;
  statusError?: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface CustomProviderData {
  id: string;
  name: string;
  displayName: string;
  baseUrl: string;
  apiKey: string;
  protocol: string;
  models: ModelEntry[];
  enabled: boolean;
  useProxy: boolean;
  proxyEnabled: boolean;
  createdAt: number;
  updatedAt: number;
}

const api = async (url: string, options?: RequestInit) => {
  const res = await fetch(url, options);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `HTTP ${res.status}`);
  }
  return res.json();
};

export const saveMessage = async (message: Message) => {
  await api('/api/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(message),
  });
};

export const saveConversation = async (conversation: Conversation) => {
  await api('/api/conversations', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(conversation),
  });
};

export const getMessagesByConversation = async (conversationId: string) => {
  return api(`/api/messages?conversationId=${encodeURIComponent(conversationId)}`);
};

export const getAllConversations = async () => {
  return api('/api/conversations');
};

export const deleteConversation = async (id: string) => {
  await api(`/api/conversations/${encodeURIComponent(id)}`, { method: 'DELETE' });
};

export const saveProviderConfig = async (config: ProviderConfigData) => {
  await api('/api/provider-configs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...config, updatedAt: Date.now() }),
  });
};

export const getProviderConfig = async (provider: ProviderType): Promise<ProviderConfigData | undefined> => {
  const result = await api(`/api/provider-configs/${encodeURIComponent(provider)}`);
  return result ?? undefined;
};

export const getAllProviderConfigs = async (): Promise<ProviderConfigData[]> => {
  return api('/api/provider-configs');
};

export const deleteProviderConfig = async (provider: ProviderType) => {
  await api(`/api/provider-configs/${encodeURIComponent(provider)}`, { method: 'DELETE' });
};

export const getAllProxyConfigs = async (): Promise<ProxyConfigData[]> => {
  return api('/api/proxy/config');
};

export const saveProxyConfig = async (data: Partial<ProxyConfigData> & { configType: 'global' | 'provider'; targetId?: string }) => {
  await api('/api/proxy/config', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...data, updatedAt: Date.now() }),
  });
};

export const testProxyConnection = async (config: {
  protocol: string;
  host: string;
  port: number;
  username?: string;
  password?: string;
}) => {
  return api('/api/proxy/test', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(config),
  });
};

export const getAllCustomProviders = async (): Promise<CustomProviderData[]> => {
  return api('/api/providers');
};

export const getCustomProvider = async (id: string): Promise<CustomProviderData | undefined> => {
  const result = await api(`/api/providers/${encodeURIComponent(id)}`);
  return result ?? undefined;
};

export const createCustomProvider = async (data: Omit<CustomProviderData, 'createdAt' | 'updatedAt'>) => {
  await api('/api/providers', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
};

export const updateCustomProvider = async (id: string, data: Partial<CustomProviderData>) => {
  await api(`/api/providers/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
};

export const deleteCustomProvider = async (id: string) => {
  await api(`/api/providers/${encodeURIComponent(id)}`, { method: 'DELETE' });
};

export const getApiKeys = async (params?: {
  providerId?: string;
  status?: string;
  isActive?: boolean;
}): Promise<ApiKeysResponse> => {
  const searchParams = new URLSearchParams();
  if (params?.providerId) searchParams.set('providerId', params.providerId);
  if (params?.status) searchParams.set('status', params.status);
  if (params?.isActive !== undefined) searchParams.set('isActive', String(params.isActive));

  const query = searchParams.toString();
  return api(`/api/api-keys${query ? `?${query}` : ''}`);
};

export const getApiKeyById = async (id: string): Promise<ApiKey> => {
  return api(`/api/api-keys/${encodeURIComponent(id)}`);
};

export const getApiKeysByProvider = async (providerId: string): Promise<ApiKey[]> => {
  return api(`/api/api-keys/provider/${encodeURIComponent(providerId)}`);
};

export const createApiKey = async (data: CreateApiKeyRequest): Promise<{ success: boolean; data: { id: string }; auditLogId: string }> => {
  return api('/api/api-keys', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
};

export const updateApiKey = async (id: string, data: UpdateApiKeyRequest): Promise<{ success: boolean; data: ApiKey }> => {
  return api(`/api/api-keys/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
};

export const deleteApiKey = async (id: string): Promise<void> => {
  await api(`/api/api-keys/${encodeURIComponent(id)}`, { method: 'DELETE' });
};

export const toggleApiKey = async (id: string): Promise<{ success: boolean; data: { previousState: boolean; currentState: boolean } }> => {
  return api(`/api/api-keys/${encodeURIComponent(id)}/toggle`, {
    method: 'POST',
  });
};

export const setPrimaryKey = async (id: string): Promise<{
  success: boolean;
  data: { newPrimaryKeyId: string; previousPrimaryKeyId: string | null; adjustedKeysCount: number };
}> => {
  return api(`/api/api-keys/${encodeURIComponent(id)}/set-primary`, {
    method: 'POST',
  });
};

export const getFailureLogs = async (filters?: FailureLogFilters): Promise<FailureLogsResponse> => {
  const searchParams = new URLSearchParams();
  if (filters?.page) searchParams.set('page', String(filters.page));
  if (filters?.pageSize) searchParams.set('pageSize', String(filters.pageSize));
  if (filters?.providerId) searchParams.set('providerId', filters.providerId);
  if (filters?.apiKeyId) searchParams.set('apiKeyId', filters.apiKeyId);
  if (filters?.errorType) searchParams.set('errorType', filters.errorType);
  if (filters?.statusCode) searchParams.set('statusCode', String(filters.statusCode));
  if (filters?.startDate) searchParams.set('startDate', String(filters.startDate));
  if (filters?.endDate) searchParams.set('endDate', String(filters.endDate));
  if (filters?.sortBy) searchParams.set('sortBy', filters.sortBy);
  if (filters?.sortOrder) searchParams.set('sortOrder', filters.sortOrder);

  const query = searchParams.toString();
  return api(`/api/api-keys/failure-logs${query ? `?${query}` : ''}`);
};

export const getHealthStatus = async (): Promise<HealthStatus> => {
  const result = await api('/api/api-keys/health-status');
  return (result as any).data || result;
};

export const getAlerts = async (): Promise<Alert[]> => {
  const result = await api('/api/api-keys/alerts');
  return result.data || [];
};

export const acknowledgeAlert = async (alertId: string): Promise<void> => {
  await api(`/api/api-keys/alerts/${encodeURIComponent(alertId)}/acknowledge`, {
    method: 'POST',
  });
};

export const checkMigrationStatus = async (): Promise<{
  needsMigration: boolean;
  sourceCount: number;
  targetCount: number;
}> => {
  return api('/api/api-keys/migrate');
};

export const migrateFromProviderConfigs = async (): Promise<{
  success: boolean;
  message: string;
  migrated: number;
}> => {
  return api('/api/api-keys/migrate', { method: 'POST' });
};

export const getAuditLogs = async (params?: {
  action?: string;
  targetType?: string;
  targetId?: string;
  limit?: number;
  offset?: number;
}): Promise<AuditLog[]> => {
  const searchParams = new URLSearchParams();
  if (params?.action) searchParams.set('action', params.action);
  if (params?.targetType) searchParams.set('targetType', params.targetType);
  if (params?.targetId) searchParams.set('targetId', params.targetId);
  if (params?.limit) searchParams.set('limit', String(params.limit));
  if (params?.offset) searchParams.set('offset', String(params.offset));

  const query = searchParams.toString();
  return api(`/api/audit-logs${query ? `?${query}` : ''}`);
};
