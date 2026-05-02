import { NextResponse } from 'next/server';
import pool from '@/lib/mysql';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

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

function parseConfig(row: ProxyConfigRow) {
  return {
    id: row.id,
    configType: row.config_type,
    targetId: row.target_id || undefined,
    enabled: row.enabled === 1,
    protocol: row.protocol,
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

export async function GET() {
  try {
    const [rows] = await pool.query<(ProxyConfigRow & RowDataPacket)[]>(
      'SELECT * FROM proxy_configs ORDER BY config_type, target_id'
    );
    return NextResponse.json(rows.map(parseConfig));
  } catch (e: any) {
    console.error('GET /api/proxy/config error:', e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { configType, targetId } = body;
    const now = Date.now();

    if (configType === 'global') {
      await pool.query<ResultSetHeader>(
        `INSERT INTO proxy_configs
           (config_type, enabled, protocol, host, port, username, password,
            status_connected, status_latency, status_last_check, status_error,
            created_at, updated_at)
         VALUES ('global', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           enabled = VALUES(enabled),
           protocol = VALUES(protocol),
           host = VALUES(host),
           port = VALUES(port),
           username = VALUES(username),
           password = VALUES(password),
           status_connected = VALUES(status_connected),
           status_latency = VALUES(status_latency),
           status_last_check = VALUES(status_last_check),
           status_error = VALUES(status_error),
           updated_at = VALUES(updated_at)`,
        [
          body.enabled ? 1 : 0,
          body.protocol || 'http',
          body.host || '127.0.0.1',
          body.port || 10808,
          body.username || null,
          body.password || null,
          body.statusConnected === undefined ? null : (body.statusConnected ? 1 : 0),
          body.statusLatency || null,
          body.statusLastCheck || null,
          body.statusError || null,
          now,
          now,
        ]
      );
    } else if (configType === 'provider' && targetId) {
      await pool.query<ResultSetHeader>(
        `INSERT INTO proxy_configs
           (config_type, target_id, enabled, protocol, host, port, username, password,
            use_global_override, status_connected, status_latency, status_last_check, status_error,
            created_at, updated_at)
         VALUES ('provider', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           enabled = VALUES(enabled),
           protocol = VALUES(protocol),
           host = VALUES(host),
           port = VALUES(port),
           username = VALUES(username),
           password = VALUES(password),
           use_global_override = VALUES(use_global_override),
           status_connected = VALUES(status_connected),
           status_latency = VALUES(status_latency),
           status_last_check = VALUES(status_last_check),
           status_error = VALUES(status_error),
           updated_at = VALUES(updated_at)`,
        [
          targetId,
          body.enabled ? 1 : 0,
          body.protocol || 'http',
          body.host || '127.0.0.1',
          body.port || 10808,
          body.username || null,
          body.password || null,
          body.useGlobalOverride ? 1 : 0,
          body.statusConnected === undefined ? null : (body.statusConnected ? 1 : 0),
          body.statusLatency || null,
          body.statusLastCheck || null,
          body.statusError || null,
          now,
          now,
        ]
      );
    } else {
      return NextResponse.json({ error: 'configType must be "global" or "provider" with targetId' }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (e: any) {
    console.error('POST /api/proxy/config error:', e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
