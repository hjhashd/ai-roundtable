import pool from '@/lib/mysql';
import { RowDataPacket } from 'mysql2';
import { Alert, AlertType } from '@/types/api-key';
import { KEY_ROTATION_CONFIG } from '@/lib/config/key-rotation-config';

interface AlertRow extends RowDataPacket {
  id: string;
  type: string;
  severity: string;
  message: string;
  provider_id: string;
  triggered_at: number;
  acknowledged_at: number | null;
  metadata: string | null;
}

const alertLastTriggered: Map<string, number> = new Map();

const activeAlerts: Alert[] = [];

function rowToAlert(row: AlertRow): Alert {
  return {
    id: row.id,
    type: row.type as AlertType,
    severity: row.severity as Alert['severity'],
    message: row.message,
    providerId: row.provider_id,
    triggeredAt: row.triggered_at,
    acknowledgedAt: row.acknowledged_at,
    isAcknowledged: row.acknowledged_at !== null,
    metadata: row.metadata ? JSON.parse(row.metadata) : {},
  };
}

async function ensureAlertsTableExists(): Promise<void> {
  try {
    await pool.query("SELECT 1 FROM api_alerts LIMIT 1");
  } catch {
    await pool.query(
      `CREATE TABLE IF NOT EXISTS api_alerts (
        id VARCHAR(36) NOT NULL PRIMARY KEY,
        type VARCHAR(50) NOT NULL,
        severity VARCHAR(20) NOT NULL DEFAULT 'warning',
        message VARCHAR(500) NOT NULL,
        provider_id VARCHAR(50) NOT NULL,
        triggered_at BIGINT NOT NULL,
        acknowledged_at BIGINT DEFAULT NULL,
        metadata JSON DEFAULT NULL,
        INDEX idx_type (type),
        INDEX idx_provider_id (provider_id),
        INDEX idx_severity (severity),
        INDEX idx_triggered_at (triggered_at),
        INDEX idx_acknowledged_at (acknowledged_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
    );
  }
}

export async function getActiveAlerts(): Promise<Alert[]> {
  await ensureAlertsTableExists();
  const [rows] = await pool.query<AlertRow[]>(
    "SELECT * FROM api_alerts WHERE acknowledged_at IS NULL ORDER BY triggered_at DESC"
  );
  return rows.map(rowToAlert);
}

export async function acknowledgeAlert(alertId: string): Promise<void> {
  await ensureAlertsTableExists();
  await pool.query(
    'UPDATE api_alerts SET acknowledged_at = ? WHERE id = ?',
    [Date.now(), alertId]
  );

  const idx = activeAlerts.findIndex(a => a.id === alertId);
  if (idx !== -1) {
    activeAlerts[idx].isAcknowledged = true;
    activeAlerts[idx].acknowledgedAt = Date.now();
  }
}

export function getAlertKey(type: string, providerId: string): string {
  return `${type}:${providerId}`;
}

export function isAlertInCooldown(type: string, providerId: string): boolean {
  const key = getAlertKey(type, providerId);
  const lastTriggered = alertLastTriggered.get(key);
  if (!lastTriggered) return false;
  return (Date.now() - lastTriggered) < KEY_ROTATION_CONFIG.alerts.alertCooldownMs;
}

export async function createAlert(
  type: AlertType,
  providerId: string,
  severity: 'info' | 'warning' | 'critical',
  message: string,
  metadata: Record<string, unknown> = {}
): Promise<Alert | null> {
  if (isAlertInCooldown(type, providerId)) return null;

  const id = crypto.randomUUID();
  const now = Date.now();

  try {
    await pool.query(
      `INSERT INTO api_alerts (id, type, severity, message, provider_id, triggered_at, metadata)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, type, severity, message, providerId, now, JSON.stringify(metadata)]
    );
  } catch (err) {
    try {
      await ensureAlertsTableExists();
      await pool.query(
        `INSERT INTO api_alerts (id, type, severity, message, provider_id, triggered_at, metadata)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [id, type, severity, message, providerId, now, JSON.stringify(metadata)]
      );
    } catch (createErr) {
      console.error('[AlertManager] 创建告警失败:', createErr);
      return null;
    }
  }

  alertLastTriggered.set(getAlertKey(type, providerId), now);

  const alert: Alert = {
    id,
    type,
    severity,
    message,
    providerId,
    triggeredAt: now,
    acknowledgedAt: null,
    isAcknowledged: false,
    metadata,
  };

  activeAlerts.push(alert);
  return alert;
}

export async function checkAndTriggerAlerts(): Promise<void> {
  const config = KEY_ROTATION_CONFIG.alerts;
  if (!config.enabled) return;

  await ensureAlertsTableExists();

  const [keyRows] = await pool.query<(RowDataPacket & {
    id: string; provider_id: string; failure_count: number;
    is_active: number; status: string;
  })[]>(
    'SELECT id, provider_id, failure_count, is_active, status FROM api_keys'
  );

  const byProvider = new Map<string, { failureCount: number; activeKeys: number; healthyKeys: number }>();

  for (const row of keyRows) {
    if (!byProvider.has(row.provider_id)) {
      byProvider.set(row.provider_id, { failureCount: 0, activeKeys: 0, healthyKeys: 0 });
    }
    const p = byProvider.get(row.provider_id)!;
    p.failureCount = Math.max(p.failureCount, row.failure_count);
    if (row.is_active === 1) {
      p.activeKeys++;
      if (row.status === 'healthy') p.healthyKeys++;
    }
  }

  for (const [providerId, info] of byProvider) {
    if (info.failureCount >= config.consecutiveFailureThreshold) {
      await createAlert(
        'consecutive_failures',
        providerId,
        'warning',
        `供应商 ${providerId} 连续失败 ${info.failureCount} 次`,
        { failureCount: info.failureCount, threshold: config.consecutiveFailureThreshold }
      );
    }

    if (info.activeKeys > 0 && info.healthyKeys === 0) {
      await createAlert(
        'all_keys_down',
        providerId,
        'critical',
        `供应商 ${providerId} 所有密钥均不可用`,
        { activeKeys: info.activeKeys }
      );
    }
  }
}
