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

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const [rows] = await pool.query<(CustomProviderRow & RowDataPacket)[]>(
      'SELECT * FROM custom_providers WHERE id = ? LIMIT 1',
      [id]
    );
    if (rows.length === 0) {
      return NextResponse.json(null);
    }
    return NextResponse.json(parseProvider(rows[0]));
  } catch (e: any) {
    console.error('GET /api/providers/[id] error:', e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const now = Date.now();

    const fields: string[] = [];
    const values: any[] = [];

    if (body.name !== undefined) { fields.push('name = ?'); values.push(body.name); }
    if (body.displayName !== undefined) { fields.push('display_name = ?'); values.push(body.displayName); }
    if (body.baseUrl !== undefined) { fields.push('base_url = ?'); values.push(body.baseUrl); }
    if (body.apiKey !== undefined) { fields.push('api_key = ?'); values.push(body.apiKey); }
    if (body.protocol !== undefined) { fields.push('protocol = ?'); values.push(body.protocol); }
    if (body.models !== undefined) { fields.push('models = ?'); values.push(JSON.stringify(body.models)); }
    if (body.enabled !== undefined) { fields.push('enabled = ?'); values.push(body.enabled ? 1 : 0); }
    if (body.useProxy !== undefined) { fields.push('use_proxy = ?'); values.push(body.useProxy ? 1 : 0); }
    if (body.proxyEnabled !== undefined) { fields.push('proxy_enabled = ?'); values.push(body.proxyEnabled ? 1 : 0); }

    fields.push('updated_at = ?');
    values.push(now);
    values.push(id);

    if (fields.length > 1) {
      await pool.query<ResultSetHeader>(
        `UPDATE custom_providers SET ${fields.join(', ')} WHERE id = ?`,
        values
      );
    }

    return NextResponse.json({ success: true });
  } catch (e: any) {
    console.error('PUT /api/providers/[id] error:', e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await pool.query<ResultSetHeader>('DELETE FROM custom_providers WHERE id = ?', [id]);
    await pool.query<ResultSetHeader>(
      "DELETE FROM proxy_configs WHERE config_type = 'provider' AND target_id = ?",
      [id]
    );
    return NextResponse.json({ success: true });
  } catch (e: any) {
    console.error('DELETE /api/providers/[id] error:', e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
