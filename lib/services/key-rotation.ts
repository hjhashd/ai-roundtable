import pool from '@/lib/mysql';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { encryptData } from '@/lib/crypto';
import { generateKeyFingerprintAsync } from '@/lib/utils/key-fingerprint';
import { maskApiKey } from '@/lib/utils/key-masking';
import {
  ApiKey,
  ApiKeyInfo,
  KeySelectionResult,
  CoolDownAction,
  RecoveryReport,
  ApiKeyStatus
} from '@/types/api-key';
import { KEY_ROTATION_CONFIG } from '@/lib/config/key-rotation-config';

interface ApiKeyRow extends RowDataPacket {
  id: string;
  provider_id: string;
  provider_type: string;
  key_name: string;
  encrypted_key: string;
  key_fingerprint: string;
  mask_display: string;
  priority: number;
  weight: number;
  is_active: number;
  is_primary: number;
  status: string;
  failure_count: number;
  last_failure_at: number | null;
  cooldown_until: number | null;
  total_failures: number;
  total_successes: number;
  last_used_at: number | null;
  usage_count_today: number;
  usage_count_total: number;
  created_by: string | null;
  notes: string | null;
  expires_at: number | null;
  created_at: number;
  updated_at: number;
}

function rowToApiKey(row: ApiKeyRow): ApiKey {
  return {
    id: row.id,
    providerId: row.provider_id,
    providerType: row.provider_type as ApiKey['providerType'],
    keyName: row.key_name,
    encryptedKey: row.encrypted_key,
    keyFingerprint: row.key_fingerprint,
    maskDisplay: row.mask_display,
    priority: row.priority,
    weight: row.weight,
    isActive: row.is_active === 1,
    isPrimary: row.is_primary === 1,
    status: row.status as ApiKeyStatus,
    failureCount: row.failure_count,
    lastFailureAt: row.last_failure_at,
    cooldownUntil: row.cooldown_until,
    totalFailures: row.total_failures,
    totalSuccesses: row.total_successes,
    lastUsedAt: row.last_used_at,
    usageCountToday: row.usage_count_today,
    usageCountTotal: row.usage_count_total,
    createdBy: row.created_by,
    notes: row.notes,
    expiresAt: row.expires_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function rowToApiKeyInfo(row: ApiKeyRow): ApiKeyInfo {
  return {
    id: row.id,
    providerId: row.provider_id,
    keyName: row.key_name,
    encryptedKey: row.encrypted_key,
    maskDisplay: row.mask_display,
    priority: row.priority,
    weight: row.weight,
    isActive: row.is_active === 1,
    isPrimary: row.is_primary === 1,
    status: row.status as ApiKeyStatus,
    failureCount: row.failure_count,
    cooldownUntil: row.cooldown_until,
    totalSuccesses: row.total_successes,
    totalFailures: row.total_failures,
  };
}

const cache = new Map<string, { keys: ApiKeyInfo[]; timestamp: number }>();

function getEncryptionKey(): string {
  return process.env.ENCRYPTION_MASTER_KEY || 'ai-roundtable-default-master-key-2026';
}

function isKeyAvailable(key: ApiKeyInfo): boolean {
  const now = Date.now();
  if (!key.isActive) return false;
  if (key.status === 'cooled_down' && key.cooldownUntil && key.cooldownUntil > now) return false;
  if (key.status === 'disabled' || key.status === 'expired') return false;
  return true;
}

function isKeyHealthy(key: ApiKeyInfo): boolean {
  return key.status === 'healthy' && key.isActive;
}

async function getKeysForProvider(providerId: string): Promise<ApiKeyInfo[]> {
  const cached = cache.get(providerId);
  if (cached && (Date.now() - cached.timestamp) < KEY_ROTATION_CONFIG.cache.ttlMs) {
    return cached.keys;
  }

  const [rows] = await pool.query<(ApiKeyRow & RowDataPacket)[]>(
    'SELECT * FROM api_keys WHERE provider_id = ? ORDER BY priority ASC',
    [providerId]
  );

  const keys = rows.map(rowToApiKeyInfo);

  cache.set(providerId, { keys, timestamp: Date.now() });
  return keys;
}

function invalidateCache(providerId: string): void {
  cache.delete(providerId);
}

async function getKeyById(id: string): Promise<ApiKey | null> {
  const [rows] = await pool.query<(ApiKeyRow & RowDataPacket)[]>(
    'SELECT * FROM api_keys WHERE id = ? LIMIT 1',
    [id]
  );
  return rows.length > 0 ? rowToApiKey(rows[0]) : null;
}

async function updateKeyStats(
  apiKeyId: string,
  updates: Record<string, number | null>
): Promise<void> {
  const fields: string[] = [];
  const values: (number | null | string)[] = [];

  for (const [key, value] of Object.entries(updates)) {
    const snakeKey = key.replace(/([A-Z])/g, '_$1').toLowerCase();
    fields.push(`${snakeKey} = ?`);
    values.push(value);
  }
  fields.push('updated_at = ?');
  values.push(Date.now());
  values.push(apiKeyId);

  await pool.query(
    `UPDATE api_keys SET ${fields.join(', ')} WHERE id = ?`,
    values
  );
}

export async function selectBestKey(providerId: string): Promise<KeySelectionResult> {
  const allKeys = await getKeysForProvider(providerId);
  const now = Date.now();

  const availableKeys = allKeys.filter(isKeyAvailable);
  const healthyKeys = availableKeys.filter(isKeyHealthy);

  if (availableKeys.length === 0) {
    throw {
      name: 'NoAvailableKeyError',
      message: `供应商 ${providerId} 没有可用的API密钥`,
      providerId,
      totalKeys: allKeys.length,
    };
  }

  let selectedKey: ApiKeyInfo;
  let rotationReason: 'primary' | 'automatic_fallback' | 'manual' = 'automatic_fallback';

  const primaryKey = availableKeys.find(k => k.isPrimary && isKeyHealthy(k));
  if (primaryKey) {
    selectedKey = primaryKey;
    rotationReason = 'primary';
  } else {
    selectedKey = healthyKeys.length > 0 ? healthyKeys[0] : availableKeys[0];
  }

  const fallbackChain = availableKeys.filter(k => k.id !== selectedKey.id);

  return {
    selectedKey,
    fallbackChain,
    rotationReason,
  };
}

export async function handleSuccess(
  apiKeyId: string,
  responseTimeMs: number
): Promise<void> {
  const key = await getKeyById(apiKeyId);
  if (!key) return;

  await updateKeyStats(apiKeyId, {
    failureCount: 0,
    totalSuccesses: key.totalSuccesses + 1,
    lastUsedAt: Date.now(),
    usageCountToday: key.usageCountToday + 1,
    usageCountTotal: key.usageCountTotal + 1,
  });

  if (key.status === 'cooled_down') {
    await pool.query(
      "UPDATE api_keys SET status = 'healthy', cooldown_until = NULL, failure_count = 0, updated_at = ? WHERE id = ?",
      [Date.now(), apiKeyId]
    );
  }

  if (Math.random() < KEY_ROTATION_CONFIG.monitoring.successLogSampleRate) {
    await logApiCall(apiKeyId, key.providerId, key.keyName, responseTimeMs, true);
  }

  invalidateCache(key.providerId);
}

export async function handleFailure(
  apiKeyId: string,
  error: {
    errorCode?: string;
    errorMessage?: string;
    errorType?: string;
    responseStatus?: number;
    responseTimeMs?: number;
    requestModel?: string;
    requestUrl?: string;
    conversationId?: string;
  }
): Promise<CoolDownAction> {
  const key = await getKeyById(apiKeyId);
  if (!key) {
    return { action: 'counted', shouldRetry: false };
  }

  const config = KEY_ROTATION_CONFIG.cooldown;
  const newFailureCount = key.failureCount + 1;

  await updateKeyStats(apiKeyId, {
    failureCount: newFailureCount,
    totalFailures: key.totalFailures + 1,
    lastFailureAt: Date.now(),
    lastUsedAt: Date.now(),
  });

  await logApiCall(
    apiKeyId,
    key.providerId,
    error.requestModel || key.keyName,
    error.responseTimeMs || 0,
    false,
    error.errorCode,
    error.errorMessage,
    error.errorType,
    error.responseStatus,
    error.requestUrl,
    error.conversationId
  );

  if (newFailureCount >= config.threshold) {
    const excess = newFailureCount - config.threshold;
    const cooldownDuration = Math.min(
      config.baseCooldownMs * Math.pow(config.backoffFactor, excess),
      config.maxCooldownMs
    );
    const cooldownUntil = Date.now() + cooldownDuration;

    await pool.query(
      "UPDATE api_keys SET status = 'cooled_down', cooldown_until = ?, updated_at = ? WHERE id = ?",
      [cooldownUntil, Date.now(), apiKeyId]
    );

    invalidateCache(key.providerId);

    const nextKeys = await getKeysForProvider(key.providerId);
    const nextAvailable = nextKeys.find(k => k.id !== apiKeyId && isKeyAvailable(k));

    return {
      action: 'cooled_down',
      cooldownUntil,
      shouldRetry: true,
      nextKeyId: nextAvailable?.id ?? null,
    };
  }

  invalidateCache(key.providerId);
  return {
    action: 'counted',
    shouldRetry: newFailureCount < KEY_ROTATION_CONFIG.retry.maxRetries + 1,
    nextKeyId: null,
  };
}

export async function recoverCooledDownKeys(): Promise<RecoveryReport> {
  const now = Date.now();
  const [rows] = await pool.query<(ApiKeyRow & RowDataPacket)[]>(
    "SELECT * FROM api_keys WHERE status = 'cooled_down' AND cooldown_until <= ?",
    [now]
  );

  let recovered = 0;
  for (const row of rows) {
    await pool.query(
      "UPDATE api_keys SET status = 'healthy', cooldown_until = NULL, failure_count = 0, updated_at = ? WHERE id = ?",
      [Date.now(), row.id]
    );
    invalidateCache(row.provider_id);
    recovered++;
  }

  return { checked: rows.length, recovered, timestamp: now };
}

export async function getAllApiKeys(params?: {
  providerId?: string;
  status?: string;
  isActive?: boolean;
}): Promise<ApiKey[]> {
  let sql = 'SELECT * FROM api_keys WHERE 1=1';
  const values: (string | number)[] = [];

  if (params?.providerId) {
    sql += ' AND provider_id = ?';
    values.push(params.providerId);
  }
  if (params?.status) {
    sql += ' AND status = ?';
    values.push(params.status);
  }
  if (params?.isActive !== undefined) {
    sql += ' AND is_active = ?';
    values.push(params.isActive ? 1 : 0);
  }
  sql += ' ORDER BY provider_id, priority ASC';

  const [rows] = await pool.query<(ApiKeyRow & RowDataPacket)[]>(sql, values);
  return rows.map(rowToApiKey);
}

export async function createApiKey(params: {
  providerId: string;
  providerType: string;
  keyName: string;
  apiKey: string;
  priority?: number;
  weight?: number;
  notes?: string;
  expiresAt?: number;
}): Promise<{ id: string; fingerprint: string; maskDisplay: string }> {
  const encryptionKey = getEncryptionKey();
  const encryptedKey = await encryptData(params.apiKey, encryptionKey);
  const fingerprint = await generateKeyFingerprintAsync(params.apiKey);
  const maskDisplay = maskApiKey(params.apiKey);

  const [existing] = await pool.query<RowDataPacket[]>(
    'SELECT id FROM api_keys WHERE provider_id = ? AND key_fingerprint = ? LIMIT 1',
    [params.providerId, fingerprint]
  );
  if (existing.length > 0) {
    throw { name: 'DuplicateKeyError', message: '该API密钥已存在，无法重复添加', status: 409 };
  }

  const [existingName] = await pool.query<RowDataPacket[]>(
    'SELECT id FROM api_keys WHERE provider_id = ? AND key_name = ? LIMIT 1',
    [params.providerId, params.keyName]
  );
  if (existingName.length > 0) {
    throw { name: 'DuplicateNameError', message: `密钥名称 "${params.keyName}" 已存在`, status: 409 };
  }

  const [maxPriorityRows] = await pool.query<RowDataPacket[]>(
    'SELECT COALESCE(MAX(priority), 0) as max_priority FROM api_keys WHERE provider_id = ?',
    [params.providerId]
  );
  const nextPriority = params.priority ?? ((maxPriorityRows[0] as { max_priority: number }).max_priority + 1);

  const id = crypto.randomUUID();
  const now = Date.now();

  await pool.query(
    `INSERT INTO api_keys (id, provider_id, provider_type, key_name, encrypted_key, key_fingerprint, mask_display,
      priority, weight, is_active, is_primary, status, notes, expires_at, created_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, 'healthy', ?, ?, 'user', ?, ?)`,
    [id, params.providerId, params.providerType, params.keyName, encryptedKey, fingerprint, maskDisplay,
      nextPriority, params.weight ?? 100, params.notes ?? null, params.expiresAt ?? null, now, now]
  );

  invalidateCache(params.providerId);
  return { id, fingerprint, maskDisplay };
}

export async function updateApiKey(
  id: string,
  updates: {
    keyName?: string;
    priority?: number;
    weight?: number;
    isActive?: boolean;
    notes?: string;
    expiresAt?: number | null;
  }
): Promise<ApiKey> {
  const key = await getKeyById(id);
  if (!key) {
    throw { name: 'NotFoundError', message: '密钥不存在', status: 404 };
  }

  const fields: string[] = ['updated_at = ?'];
  const values: (string | number | null)[] = [Date.now()];

  if (updates.keyName !== undefined) {
    const [existingName] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM api_keys WHERE provider_id = ? AND key_name = ? AND id != ? LIMIT 1',
      [key.providerId, updates.keyName, id]
    );
    if (existingName.length > 0) {
      throw { name: 'DuplicateNameError', message: `密钥名称 "${updates.keyName}" 已存在`, status: 409 };
    }
    fields.push('key_name = ?');
    values.push(updates.keyName);
  }
  if (updates.priority !== undefined) { fields.push('priority = ?'); values.push(updates.priority); }
  if (updates.weight !== undefined) { fields.push('weight = ?'); values.push(updates.weight); }
  if (updates.isActive !== undefined) {
    fields.push('is_active = ?');
    values.push(updates.isActive ? 1 : 0);
    if (!updates.isActive) {
      fields.push("status = 'disabled'");
    }
  }
  if (updates.notes !== undefined) { fields.push('notes = ?'); values.push(updates.notes); }
  if (updates.expiresAt !== undefined) { fields.push('expires_at = ?'); values.push(updates.expiresAt); }

  values.push(id);
  await pool.query(`UPDATE api_keys SET ${fields.join(', ')} WHERE id = ?`, values);

  invalidateCache(key.providerId);
  const updated = await getKeyById(id);
  return updated!;
}

export async function deleteApiKey(id: string): Promise<void> {
  const key = await getKeyById(id);
  if (!key) {
    throw { name: 'NotFoundError', message: '密钥不存在', status: 404 };
  }
  await pool.query('DELETE FROM api_keys WHERE id = ?', [id]);
  invalidateCache(key.providerId);
}

export async function toggleApiKey(id: string): Promise<{ previousState: boolean; currentState: boolean }> {
  const key = await getKeyById(id);
  if (!key) {
    throw { name: 'NotFoundError', message: '密钥不存在', status: 404 };
  }
  const newState = !key.isActive;
  const newStatus = newState ? (key.status === 'disabled' ? 'healthy' : key.status) : 'disabled';

  await pool.query(
    'UPDATE api_keys SET is_active = ?, status = ?, updated_at = ? WHERE id = ?',
    [newState ? 1 : 0, newStatus, Date.now(), id]
  );

  invalidateCache(key.providerId);
  return { previousState: key.isActive, currentState: newState };
}

export async function setPrimaryKey(id: string): Promise<{
  newPrimaryKeyId: string;
  previousPrimaryKeyId: string | null;
  adjustedKeysCount: number;
}> {
  const key = await getKeyById(id);
  if (!key) {
    throw { name: 'NotFoundError', message: '密钥不存在', status: 404 };
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [previousPrimary] = await connection.query<(ApiKeyRow & RowDataPacket)[]>(
      'SELECT id FROM api_keys WHERE provider_id = ? AND is_primary = 1 LIMIT 1',
      [key.providerId]
    );
    const previousId = previousPrimary.length > 0 ? previousPrimary[0].id : null;

    await connection.query(
      'UPDATE api_keys SET is_primary = 0, updated_at = ? WHERE provider_id = ? AND is_primary = 1',
      [Date.now(), key.providerId]
    );

    await connection.query(
      'UPDATE api_keys SET is_primary = 1, priority = 1, status = IF(status = ?, ?, status), is_active = 1, updated_at = ? WHERE id = ?',
      ['disabled', 'healthy', Date.now(), id]
    );

    const [others] = await connection.query<(ApiKeyRow & RowDataPacket)[]>(
      'SELECT id, priority FROM api_keys WHERE provider_id = ? AND id != ? AND is_primary = 0 ORDER BY priority ASC',
      [key.providerId, id]
    );

    let nextPriority = 2;
    for (const other of others) {
      await connection.query(
        'UPDATE api_keys SET priority = ?, updated_at = ? WHERE id = ?',
        [nextPriority++, Date.now(), other.id]
      );
    }

    await connection.commit();
    invalidateCache(key.providerId);
    return {
      newPrimaryKeyId: id,
      previousPrimaryKeyId: previousId,
      adjustedKeysCount: others.length,
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function logApiCall(
  apiKeyId: string,
  providerId: string,
  requestModel: string,
  responseTimeMs: number,
  isSuccess: boolean,
  errorCode?: string,
  errorMessage?: string,
  errorType?: string,
  responseStatus?: number,
  requestUrl?: string,
  conversationId?: string,
): Promise<void> {
  const id = crypto.randomUUID();
  const now = Date.now();

  try {
    await pool.query(
      `INSERT INTO api_call_logs (id, api_key_id, provider_id, conversation_id, request_model, request_method,
        request_url, response_status, response_time_ms, error_code, error_message, error_type, is_success, created_at)
       VALUES (?, ?, ?, ?, ?, 'POST', ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, apiKeyId, providerId, conversationId ?? null, requestModel,
        requestUrl ?? '', responseStatus ?? null, responseTimeMs,
        errorCode ?? null, errorMessage ?? null, errorType ?? null,
        isSuccess ? 1 : 0, now]
    );
  } catch (err) {
    console.error('[KeyRotationService] 记录调用日志失败:', err);
  }
}
