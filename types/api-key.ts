export type ApiKeyStatus = 'healthy' | 'cooled_down' | 'disabled' | 'expired' | 'rate_limited';
export type ProviderKeyType = 'predefined' | 'custom';
export type ErrorType = 'network' | 'auth' | 'rate_limit' | 'server_error' | 'timeout';
export type AuditAction = 'create' | 'update' | 'delete' | 'toggle' | 'import' | 'export' | 'test';
export type AuditTargetType = 'api_key' | 'provider_config' | 'system';
export type AuditResult = 'success' | 'failed' | 'partial';

export interface ApiKey {
  id: string;
  providerId: string;
  providerType: ProviderKeyType;

  keyName: string;
  encryptedKey: string;
  keyFingerprint: string;
  maskDisplay: string;

  priority: number;
  weight: number;

  isActive: boolean;
  isPrimary: boolean;
  status: ApiKeyStatus;

  failureCount: number;
  lastFailureAt: number | null;
  cooldownUntil: number | null;
  totalFailures: number;
  totalSuccesses: number;

  lastUsedAt: number | null;
  usageCountToday: number;
  usageCountTotal: number;

  createdBy: string | null;
  notes: string | null;
  expiresAt: number | null;

  createdAt: number;
  updatedAt: number;
}

export interface CreateApiKeyRequest {
  providerId: string;
  providerType?: ProviderKeyType;
  keyName: string;
  apiKey: string;
  priority?: number;
  weight?: number;
  notes?: string;
  expiresAt?: number;
}

export interface UpdateApiKeyRequest {
  keyName?: string;
  priority?: number;
  weight?: number;
  isActive?: boolean;
  notes?: string;
  expiresAt?: number | null;
}

export interface ApiKeyListItem {
  id: string;
  providerId: string;
  providerType: ProviderKeyType;
  keyName: string;
  maskDisplay: string;
  priority: number;
  weight: number;
  isActive: boolean;
  isPrimary: boolean;
  status: ApiKeyStatus;
  failureCount: number;
  totalFailures: number;
  totalSuccesses: number;
  lastUsedAt: number | null;
  createdAt: number;
  updatedAt: number;
}

export interface ApiKeysResponse {
  success: boolean;
  data: ApiKeyListItem[];
  meta: {
    total: number;
    providersCount: number;
    healthyKeys: number;
    cooledDownKeys: number;
    disabledKeys: number;
  };
}

export interface ApiCallLog {
  id: string;
  apiKeyId: string;
  providerId: string;
  conversationId: string | null;

  requestModel: string;
  requestMethod: string;
  requestUrl: string;
  requestParams: Record<string, unknown> | null;

  responseStatus: number | null;
  responseTimeMs: number | null;
  errorCode: string | null;
  errorMessage: string | null;
  errorType: ErrorType | null;
  isSuccess: boolean;

  promptTokens: number | null;
  completionTokens: number | null;
  totalTokens: number | null;

  createdAt: number;
}

export interface FailureLogFilters {
  page?: number;
  pageSize?: number;
  providerId?: string;
  apiKeyId?: string;
  errorType?: ErrorType;
  statusCode?: number;
  startDate?: number;
  endDate?: number;
  sortBy?: 'created_at' | 'response_time_ms' | 'error_count';
  sortOrder?: 'asc' | 'desc';
}

export interface FailureLogsResponse {
  success: boolean;
  data: {
    logs: ApiCallLog[];
    pagination: {
      page: number;
      pageSize: number;
      totalItems: number;
      totalPages: number;
      hasNext: boolean;
      hasPrev: boolean;
    };
    summary: {
      totalFailures: number;
      uniqueProviders: number;
      uniqueApiKeys: number;
      errorTypeDistribution: Record<ErrorType, number>;
      avgResponseTime: number;
    };
  };
}

export interface AuditLog {
  id: string;
  action: AuditAction;
  target_type: AuditTargetType;
  target_id: string;

  operator: string;
  operatorIp: string | null;

  oldValue: Record<string, unknown> | null;
  newValue: Record<string, unknown> | null;

  result: AuditResult;
  message: string | null;

  createdAt: number;
}

export interface HealthStatus {
  timestamp: number;
  overallHealth: 'excellent' | 'good' | 'warning' | 'critical';
  providers: ProviderHealth[];
}

export interface ProviderHealth {
  providerId: string;
  providerName: string;
  status: 'excellent' | 'good' | 'warning' | 'critical';

  totalKeys: number;
  activeKeys: number;
  healthyKeys: number;
  cooledDownKeys: number;

  primaryKey: {
    id: string;
    keyName: string;
    status: ApiKeyStatus;
    uptimePercentage: number;
  } | null;

  stats: {
    totalCalls24h: number;
    successes24h: number;
    failures24h: number;
    successRate: number;
    avgResponseTimeMs: number;
    lastFailureAt: number | null;
    consecutiveFailures: number;
  };

  alerts: Alert[];
}

export interface Alert {
  id: string;
  type: AlertType;
  severity: 'info' | 'warning' | 'critical';
  message: string;
  providerId: string;
  triggeredAt: number;
  acknowledgedAt: number | null;
  isAcknowledged: boolean;
  metadata: Record<string, unknown>;
}

export type AlertType =
  | 'consecutive_failures'
  | 'high_failure_rate'
  | 'critical_failure_rate'
  | 'all_keys_down'
  | 'key_expiring'
  | 'key_expired'
  | 'rate_limit_imminent';

export interface KeySelectionResult {
  selectedKey: ApiKeyInfo;
  fallbackChain: ApiKeyInfo[];
  rotationReason: 'primary' | 'automatic_fallback' | 'manual';
}

export interface ApiKeyInfo {
  id: string;
  providerId: string;
  keyName: string;
  encryptedKey: string;
  maskDisplay: string;
  priority: number;
  weight: number;
  isActive: boolean;
  isPrimary: boolean;
  status: ApiKeyStatus;
  failureCount: number;
  cooldownUntil: number | null;
  totalSuccesses: number;
  totalFailures: number;
}

export interface CoolDownAction {
  action: 'cooled_down' | 'counted';
  cooldownUntil?: number;
  shouldRetry: boolean;
  nextKeyId?: string | null;
}

export interface RecoveryReport {
  checked: number;
  recovered: number;
  timestamp: number;
}

export interface KeyRotationConfig {
  cooldown: {
    threshold: number;
    baseCooldownMs: number;
    maxCooldownMs: number;
    backoffFactor: number;
  };
  retry: {
    maxRetries: number;
    retryDelayMs: number;
    enableRetryOnTimeout: boolean;
  };
  cache: {
    ttlMs: number;
    maxSize: number;
  };
  monitoring: {
    successLogSampleRate: number;
    logAllFailures: boolean;
    retentionDays: number;
  };
  alerts: {
    enabled: boolean;
    consecutiveFailureThreshold: number;
    successRateWarningThreshold: number;
    successRateCriticalThreshold: number;
    alertCooldownMs: number;
  };
  recovery: {
    checkIntervalMs: number;
    autoRecover: boolean;
    probeBeforeRecover: boolean;
  };
}
