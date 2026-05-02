import { NextResponse } from 'next/server';
import pool from '@/lib/mysql';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

interface ProviderConfigRow extends RowDataPacket {
  id: string;
  api_key: string;
  available_models: string;
  selected_models: string;
  active_models: string;
  updated_at: number;
}

function parseConfig(row: ProviderConfigRow) {
  return {
    id: row.id,
    apiKey: row.api_key,
    availableModels: typeof row.available_models === 'string'
      ? JSON.parse(row.available_models)
      : row.available_models,
    selectedModels: typeof row.selected_models === 'string'
      ? JSON.parse(row.selected_models)
      : row.selected_models,
    activeModels: typeof row.active_models === 'string'
      ? JSON.parse(row.active_models)
      : row.active_models,
    updatedAt: row.updated_at,
  };
}

export async function GET() {
  try {
    const [rows] = await pool.query<(ProviderConfigRow & RowDataPacket)[]>(
      'SELECT * FROM provider_configs'
    );
    return NextResponse.json(rows.map(parseConfig));
  } catch (e: any) {
    console.error('GET /api/provider-configs error:', e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    await pool.query<ResultSetHeader>(
      `INSERT INTO provider_configs
         (id, api_key, available_models, selected_models, active_models, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         api_key = VALUES(api_key),
         available_models = VALUES(available_models),
         selected_models = VALUES(selected_models),
         active_models = VALUES(active_models),
         updated_at = VALUES(updated_at)`,
      [
        body.id,
        body.apiKey || '',
        JSON.stringify(body.availableModels || []),
        JSON.stringify(body.selectedModels || []),
        JSON.stringify(body.activeModels || []),
        body.updatedAt || Date.now(),
      ]
    );
    return NextResponse.json({ success: true });
  } catch (e: any) {
    console.error('POST /api/provider-configs error:', e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
