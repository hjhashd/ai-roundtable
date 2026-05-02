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

export async function GET(
  req: Request,
  { params }: { params: Promise<{ provider: string }> }
) {
  try {
    const { provider } = await params;
    const [rows] = await pool.query<(ProviderConfigRow & RowDataPacket)[]>(
      'SELECT * FROM provider_configs WHERE id = ?',
      [provider]
    );
    if (rows.length === 0) {
      return NextResponse.json(null);
    }
    return NextResponse.json(parseConfig(rows[0]));
  } catch (e: any) {
    console.error('GET /api/provider-configs/[provider] error:', e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ provider: string }> }
) {
  try {
    const { provider } = await params;
    await pool.query<ResultSetHeader>(
      'DELETE FROM provider_configs WHERE id = ?',
      [provider]
    );
    return NextResponse.json({ success: true });
  } catch (e: any) {
    console.error('DELETE /api/provider-configs/[provider] error:', e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
