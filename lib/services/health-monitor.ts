import pool from '@/lib/mysql';
import { RowDataPacket } from 'mysql2';
import { ProviderHealth, HealthStatus, ApiKeyInfo, FailureLogFilters } from '@/types/api-key';
import { KEY_ROTATION_CONFIG } from '@/lib/config/key-rotation-config';

interface ProviderStatRow extends RowDataPacket {
  total_calls: number;
  successes: number;
  failures: number;
  avg_response_time: number;
  last_failure_at: number | null;
  consecutive_failures: number;
}

interface ErrorDistRow extends RowDataPacket {
  error_type: string;
  cnt: number;
}

function calculateProviderHealth(
  successRate: number,
  activeKeys: number,
  healthyKeys: number,
  totalKeys: number
): 'excellent' | 'good' | 'warning' | 'critical' {
  if (totalKeys === 0 || activeKeys === 0) return 'critical';
  if (healthyKeys === 0) return 'critical';
  if (successRate >= 98) return 'excellent';
  if (successRate >= 95) return 'good';
  if (successRate >= 90) return 'warning';
  return 'critical';
}

function calculateOverallHealth(providers: ProviderHealth[]): 'excellent' | 'good' | 'warning' | 'critical' {
  if (providers.length === 0) return 'critical';
  const hasCritical = providers.some(p => p.status === 'critical');
  const hasWarning = providers.some(p => p.status === 'warning');
  if (hasCritical) return 'critical';
  if (hasWarning) return 'warning';
  const allExcellent = providers.every(p => p.status === 'excellent');
  return allExcellent ? 'excellent' : 'good';
}

async function getProviderStats24h(providerId: string): Promise<ProviderStatRow> {
  const now = Date.now();
  const dayAgo = now - 24 * 3600_000;

  const [rows] = await pool.query<ProviderStatRow[]>(
    `SELECT
      COUNT(*) as total_calls,
      SUM(CASE WHEN is_success = 1 THEN 1 ELSE 0 END) as successes,
      SUM(CASE WHEN is_success = 0 THEN 1 ELSE 0 END) as failures,
      COALESCE(AVG(response_time_ms), 0) as avg_response_time,
      MAX(CASE WHEN is_success = 0 THEN created_at ELSE NULL END) as last_failure_at,
      0 as consecutive_failures
     FROM api_call_logs
     WHERE provider_id = ? AND created_at >= ?`,
    [providerId, dayAgo]
  );
  return rows[0];
}

function getProviderConsecutiveFailures(keys: ApiKeyInfo[]): number {
  const primaryKey = keys.find(k => k.isPrimary);
  if (primaryKey) return primaryKey.failureCount;
  const sortedActive = keys.filter(k => k.isActive).sort((a, b) => a.priority - b.priority);
  return sortedActive.length > 0 ? sortedActive[0].failureCount : 0;
}

function calculateUptime(key: ApiKeyInfo): number {
  const totalCalls = key.totalSuccesses + key.totalFailures;
  if (totalCalls === 0) return 100;
  return Math.round((key.totalSuccesses / totalCalls) * 10000) / 100;
}

const PROVIDER_NAMES: Record<string, string> = {
  gemini: 'Google Gemini',
  deepseek: 'DeepSeek',
  kimi: 'Kimi (Moonshot)',
  siliconflow: 'SiliconFlow',
};

export async function getAllProvidersHealthStatus(): Promise<HealthStatus> {
  const [allApiKeys] = await pool.query<(RowDataPacket & {
    id: string; provider_id: string; key_name: string; status: string;
    is_active: number; is_primary: number; priority: number;
    failure_count: number; cooldown_until: number | null;
    total_successes: number; total_failures: number;
  })[]>(
    'SELECT id, provider_id, key_name, status, is_active, is_primary, priority, failure_count, cooldown_until, total_successes, total_failures FROM api_keys ORDER BY provider_id, priority ASC'
  );

  const keysByProvider = new Map<string, ApiKeyInfo[]>();
  for (const row of allApiKeys) {
    const key: ApiKeyInfo = {
      id: row.id,
      providerId: row.provider_id,
      keyName: row.key_name,
      encryptedKey: '',
      maskDisplay: '',
      priority: row.priority,
      weight: 100,
      isActive: row.is_active === 1,
      isPrimary: row.is_primary === 1,
      status: row.status as ApiKeyInfo['status'],
      failureCount: row.failure_count,
      cooldownUntil: row.cooldown_until,
      totalSuccesses: row.total_successes,
      totalFailures: row.total_failures,
    };
    if (!keysByProvider.has(row.provider_id)) {
      keysByProvider.set(row.provider_id, []);
    }
    keysByProvider.get(row.provider_id)!.push(key);
  }

  const providers: ProviderHealth[] = [];

  for (const [providerId, keys] of keysByProvider) {
    const stats = await getProviderStats24h(providerId);
    const totalKeys = keys.length;
    const activeKeys = keys.filter(k => k.isActive).length;
    const healthyKeys = keys.filter(k => k.isActive && k.status === 'healthy').length;
    const cooledDownKeys = keys.filter(k => k.isActive && k.status === 'cooled_down').length;
    const totalCalls = stats.total_calls || (stats.successes + stats.failures);
    const successRate = totalCalls > 0 ? Math.round((stats.successes / totalCalls) * 10000) / 100 : 100;
    const consecutiveFailures = getProviderConsecutiveFailures(keys);
    const healthLevel = calculateProviderHealth(successRate, activeKeys, healthyKeys, totalKeys);

    const primaryKey = keys.find(k => k.isPrimary);
    const primaryKeyInfo = primaryKey ? {
      id: primaryKey.id,
      keyName: primaryKey.keyName,
      status: primaryKey.status,
      uptimePercentage: calculateUptime(primaryKey),
    } : null;

    providers.push({
      providerId,
      providerName: PROVIDER_NAMES[providerId] || providerId,
      status: healthLevel,
      totalKeys,
      activeKeys,
      healthyKeys,
      cooledDownKeys,
      primaryKey: primaryKeyInfo,
      stats: {
        totalCalls24h: totalCalls,
        successes24h: stats.successes,
        failures24h: stats.failures,
        successRate,
        avgResponseTimeMs: Math.round(stats.avg_response_time),
        lastFailureAt: stats.last_failure_at,
        consecutiveFailures,
      },
      alerts: [],
    });
  }

  return {
    timestamp: Date.now(),
    overallHealth: calculateOverallHealth(providers),
    providers,
  };
}

export async function getFailureLogs(filters: FailureLogFilters) {
  const page = filters.page || 1;
  const pageSize = Math.min(filters.pageSize || 20, 100);
  const offset = (page - 1) * pageSize;

  let whereClause = 'WHERE is_success = 0';
  const params: (string | number)[] = [];

  if (filters.providerId) {
    whereClause += ' AND provider_id = ?';
    params.push(filters.providerId);
  }
  if (filters.apiKeyId) {
    whereClause += ' AND api_key_id = ?';
    params.push(filters.apiKeyId);
  }
  if (filters.errorType) {
    whereClause += ' AND error_type = ?';
    params.push(filters.errorType);
  }
  if (filters.statusCode) {
    whereClause += ' AND response_status = ?';
    params.push(filters.statusCode);
  }
  if (filters.startDate) {
    whereClause += ' AND created_at >= ?';
    params.push(filters.startDate);
  }
  if (filters.endDate) {
    whereClause += ' AND created_at <= ?';
    params.push(filters.endDate);
  }

  const sortBy = filters.sortBy || 'created_at';
  const sortOrder = filters.sortOrder || 'desc';
  const allowedSortFields = ['created_at', 'response_time_ms'];
  const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'created_at';
  const safeSortOrder = sortOrder === 'asc' ? 'ASC' : 'DESC';

  const countParams = [...params];
  const [countRows] = await pool.query<RowDataPacket[]>(
    `SELECT COUNT(*) as total FROM api_call_logs ${whereClause}`,
    countParams
  );
  const totalItems = (countRows[0] as { total: number }).total;

  const queryParams = [...params, pageSize, offset];
  const [logRows] = await pool.query<RowDataPacket[]>(
    `SELECT * FROM api_call_logs ${whereClause} ORDER BY ${safeSortBy} ${safeSortOrder} LIMIT ? OFFSET ?`,
    queryParams
  );

  const logs = logRows.map((row: any) => ({
    id: row.id,
    apiKeyId: row.api_key_id,
    providerId: row.provider_id,
    conversationId: row.conversation_id,
    requestModel: row.request_model,
    requestMethod: row.request_method,
    requestUrl: row.request_url,
    requestParams: row.request_params,
    responseStatus: row.response_status,
    responseTimeMs: row.response_time_ms,
    errorCode: row.error_code,
    errorMessage: row.error_message,
    errorType: row.error_type,
    isSuccess: row.is_success === 1,
    promptTokens: row.prompt_tokens,
    completionTokens: row.completion_tokens,
    totalTokens: row.total_tokens,
    createdAt: row.created_at,
  }));

  const [summaryRows] = await pool.query<(ErrorDistRow & RowDataPacket)[]>(
    `SELECT error_type, COUNT(*) as cnt FROM api_call_logs ${whereClause} GROUP BY error_type`,
    params
  );

  const errorTypeDistribution: Record<string, number> = {};
  for (const row of summaryRows) {
    errorTypeDistribution[row.error_type || 'unknown'] = row.cnt;
  }

  const [avgTimeRows] = await pool.query<RowDataPacket[]>(
    `SELECT COALESCE(AVG(response_time_ms), 0) as avg_time FROM api_call_logs ${whereClause}`,
    params
  );

  const [providerCountRows] = await pool.query<RowDataPacket[]>(
    `SELECT COUNT(DISTINCT provider_id) as cnt FROM api_call_logs ${whereClause}`,
    params
  );

  const [keyCountRows] = await pool.query<RowDataPacket[]>(
    `SELECT COUNT(DISTINCT api_key_id) as cnt FROM api_call_logs ${whereClause}`,
    params
  );

  const totalPages = Math.ceil(totalItems / pageSize);

  return {
    success: true,
    data: {
      logs,
      pagination: {
        page,
        pageSize,
        totalItems,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
      summary: {
        totalFailures: totalItems,
        uniqueProviders: (providerCountRows[0] as { cnt: number }).cnt,
        uniqueApiKeys: (keyCountRows[0] as { cnt: number }).cnt,
        errorTypeDistribution,
        avgResponseTime: Math.round((avgTimeRows[0] as { avg_time: number }).avg_time),
      },
    },
  };
}

export async function clearFailureLogs(beforeDate?: number): Promise<{ deletedCount: number }> {
  if (beforeDate) {
    const [result] = await pool.query<import('mysql2').ResultSetHeader>(
      'DELETE FROM api_call_logs WHERE is_success = 0 AND created_at < ?',
      [beforeDate]
    );
    return { deletedCount: result.affectedRows };
  } else {
    const [result] = await pool.query<import('mysql2').ResultSetHeader>(
      'DELETE FROM api_call_logs WHERE is_success = 0'
    );
    return { deletedCount: result.affectedRows };
  }
}
