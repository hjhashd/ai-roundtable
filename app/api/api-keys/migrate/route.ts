import { NextResponse } from 'next/server';
import pool from '@/lib/mysql';
import { RowDataPacket } from 'mysql2';
import { encryptData } from '@/lib/crypto';
import { generateKeyFingerprintAsync } from '@/lib/utils/key-fingerprint';
import { maskApiKey } from '@/lib/utils/key-masking';

interface ProviderConfigRow extends RowDataPacket {
  id: string;
  api_key: string;
}

export async function POST() {
  try {
    try { await pool.query('ALTER TABLE api_keys MODIFY COLUMN mask_display VARCHAR(64) NOT NULL'); } catch {}

    const [existingKeys] = await pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) as cnt FROM api_keys'
    );
    const existingCount = (existingKeys[0] as { cnt: number }).cnt;

    if (existingCount > 0) {
      return NextResponse.json({
        success: true,
        message: `api_keys 表已有 ${existingCount} 条记录，跳过迁移`,
        migrated: 0,
      });
    }

    const [rows] = await pool.query<ProviderConfigRow[]>(
      "SELECT id, api_key FROM provider_configs WHERE api_key IS NOT NULL AND api_key != ''"
    );

    if (rows.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'provider_configs 中没有可迁移的密钥',
        migrated: 0,
      });
    }

    const encryptionKey = process.env.ENCRYPTION_MASTER_KEY || 'ai-roundtable-default-master-key-2026';
    const results: { providerId: string; keyName: string; maskDisplay: string }[] = [];

    for (const row of rows) {
      const apiKey = row.api_key;
      const fingerprint = await generateKeyFingerprintAsync(apiKey);
      const maskDisplay = maskApiKey(apiKey);
      const encryptedKey = await encryptData(apiKey, encryptionKey);

      const id = crypto.randomUUID();
      const now = Date.now();

      await pool.query(
        `INSERT INTO api_keys (id, provider_id, provider_type, key_name, encrypted_key, key_fingerprint, mask_display,
          priority, weight, is_active, is_primary, status, created_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1, 100, 1, 1, 'healthy', 'migration', ?, ?)`,
        [id, row.id, 'predefined', 'primary-key', encryptedKey, fingerprint, maskDisplay, now, now]
      );

      results.push({ providerId: row.id, keyName: 'primary-key', maskDisplay });
    }

    return NextResponse.json({
      success: true,
      message: `成功迁移 ${results.length} 个供应商的密钥到多密钥系统`,
      migrated: results.length,
      details: results,
    });
  } catch (error: any) {
    console.error('[POST /api/api-keys/migrate] 迁移失败:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function GET() {
  try {
    const [rows] = await pool.query<ProviderConfigRow[]>(
      "SELECT id, api_key FROM provider_configs WHERE api_key IS NOT NULL AND api_key != ''"
    );

    const [existingKeys] = await pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) as cnt FROM api_keys'
    );
    const existingCount = (existingKeys[0] as { cnt: number }).cnt;

    return NextResponse.json({
      needsMigration: rows.length > 0 && existingCount === 0,
      sourceCount: rows.length,
      targetCount: existingCount,
      providers: rows.map(r => ({ id: r.id, hasKey: !!r.api_key })),
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
