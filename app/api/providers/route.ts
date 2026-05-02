import { NextResponse } from 'next/server';
import pool from '@/lib/mysql';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

interface CustomProviderRow extends RowDataPacket {
  id: string;
  name: string;
  display_name: string;
  base_url: string;
  api_key: string;
  protocol: string;
  models: string;
  enabled: number;
  use_proxy: number;
  proxy_enabled: number;
  created_at: number;
  updated_at: number;
}

function parseProvider(row: CustomProviderRow) {
  return {
    id: row.id,
    name: row.name,
    displayName: row.display_name,
    baseUrl: row.base_url,
    apiKey: row.api_key,
    protocol: row.protocol,
    models: typeof row.models === 'string' ? JSON.parse(row.models) : row.models,
    enabled: row.enabled === 1,
    useProxy: row.use_proxy === 1,
    proxyEnabled: row.proxy_enabled === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function GET() {
  try {
    const [rows] = await pool.query<(CustomProviderRow & RowDataPacket)[]>(
      'SELECT * FROM custom_providers ORDER BY created_at DESC'
    );
    return NextResponse.json(rows.map(parseProvider));
  } catch (e: any) {
    console.error('GET /api/providers error:', e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const now = Date.now();
    const id = body.id || `custom_${body.name}`;

    const [existing] = await pool.query<(CustomProviderRow & RowDataPacket)[]>(
      'SELECT id FROM custom_providers WHERE name = ? LIMIT 1',
      [body.name]
    );
    if (existing.length > 0) {
      return NextResponse.json({ error: 'Provider name already exists' }, { status: 409 });
    }

    await pool.query<ResultSetHeader>(
      `INSERT INTO custom_providers
         (id, name, display_name, base_url, api_key, protocol, models,
          enabled, use_proxy, proxy_enabled, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        body.name,
        body.displayName,
        body.baseUrl,
        body.apiKey,
        body.protocol || 'openai-compatible',
        JSON.stringify(body.models || []),
        body.enabled !== false ? 1 : 0,
        body.useProxy ? 1 : 0,
        body.proxyEnabled ? 1 : 0,
        now,
        now,
      ]
    );

    return NextResponse.json({ success: true, id });
  } catch (e: any) {
    console.error('POST /api/providers error:', e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
