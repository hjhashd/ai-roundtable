import { NextRequest, NextResponse } from 'next/server';
import { updateApiKey, deleteApiKey } from '@/lib/services/key-rotation';
import pool from '@/lib/mysql';
import { RowDataPacket } from 'mysql2';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const [rows] = await pool.query<(RowDataPacket & {
      id: string; provider_id: string; provider_type: string;
      key_name: string; encrypted_key: string; key_fingerprint: string;
      mask_display: string; priority: number; weight: number;
      is_active: number; is_primary: number; status: string;
      failure_count: number; last_failure_at: number | null;
      cooldown_until: number | null; total_failures: number;
      total_successes: number; last_used_at: number | null;
      usage_count_today: number; usage_count_total: number;
      created_by: string | null; notes: string | null;
      expires_at: number | null; created_at: number; updated_at: number;
    })[]>(
      'SELECT * FROM api_keys WHERE id = ? LIMIT 1',
      [id]
    );

    if (rows.length === 0) {
      return NextResponse.json({ error: '密钥不存在' }, { status: 404 });
    }

    const row = rows[0];
    return NextResponse.json({
      id: row.id,
      providerId: row.provider_id,
      providerType: row.provider_type,
      keyName: row.key_name,
      encryptedKey: row.encrypted_key,
      keyFingerprint: row.key_fingerprint,
      maskDisplay: row.mask_display,
      priority: row.priority,
      weight: row.weight,
      isActive: row.is_active === 1,
      isPrimary: row.is_primary === 1,
      status: row.status,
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
    });
  } catch (error: any) {
    console.error('[GET /api/api-keys/[id]] 错误:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const updated = await updateApiKey(id, body);

    return NextResponse.json({
      success: true,
      data: updated,
    });
  } catch (error: any) {
    console.error('[PUT /api/api-keys/[id]] 错误:', error);
    if (error.status === 404 || error.status === 409) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await deleteApiKey(id);

    return NextResponse.json({ success: true, message: '密钥已删除' });
  } catch (error: any) {
    console.error('[DELETE /api/api-keys/[id]] 错误:', error);
    if (error.status === 404) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
