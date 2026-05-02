import { NextRequest, NextResponse } from 'next/server';
import { getAllApiKeys, createApiKey } from '@/lib/services/key-rotation';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const providerId = searchParams.get('providerId') || undefined;
    const status = searchParams.get('status') || undefined;
    const isActiveParam = searchParams.get('isActive');

    const keys = await getAllApiKeys({
      providerId,
      status,
      isActive: isActiveParam !== null ? isActiveParam === 'true' : undefined,
    });

    const providers = new Set(keys.map(k => k.providerId));
    const listItems = keys.map(k => ({
      id: k.id,
      providerId: k.providerId,
      providerType: k.providerType,
      keyName: k.keyName,
      maskDisplay: k.maskDisplay,
      priority: k.priority,
      weight: k.weight,
      isActive: k.isActive,
      isPrimary: k.isPrimary,
      status: k.status,
      failureCount: k.failureCount,
      totalFailures: k.totalFailures,
      totalSuccesses: k.totalSuccesses,
      lastUsedAt: k.lastUsedAt,
      createdAt: k.createdAt,
      updatedAt: k.updatedAt,
    }));

    return NextResponse.json({
      success: true,
      data: listItems,
      meta: {
        total: keys.length,
        providersCount: providers.size,
        healthyKeys: keys.filter(k => k.status === 'healthy' && k.isActive).length,
        cooledDownKeys: keys.filter(k => k.status === 'cooled_down').length,
        disabledKeys: keys.filter(k => !k.isActive).length,
      },
    });
  } catch (error: any) {
    console.error('[GET /api/api-keys] 错误:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { providerId, providerType, keyName, apiKey, priority, weight, notes, expiresAt } = body;

    if (!providerId || !keyName || !apiKey) {
      return NextResponse.json(
        { error: '缺少必填字段: providerId, keyName, apiKey' },
        { status: 400 }
      );
    }

    const result = await createApiKey({
      providerId,
      providerType: providerType || 'predefined',
      keyName,
      apiKey,
      priority,
      weight,
      notes,
      expiresAt,
    });

    try {
      await fetch(`${request.nextUrl.origin}/api/audit-logs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          targetType: 'api_key',
          targetId: result.id,
          operator: 'user',
          result: 'success',
          message: `创建密钥: ${keyName}`,
        }),
      }).catch(() => {});
    } catch {}

    return NextResponse.json({
      success: true,
      data: { id: result.id, message: '密钥创建成功', warning: null },
      auditLogId: null,
    }, { status: 201 });
  } catch (error: any) {
    console.error('[POST /api/api-keys] 错误:', error);
    if (error.status === 409) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
