import { NextResponse } from 'next/server';
import { getActiveAlerts } from '@/lib/services/alert-manager';

export async function GET() {
  try {
    const alerts = await getActiveAlerts();
    return NextResponse.json({
      success: true,
      data: alerts,
    });
  } catch (error: any) {
    console.error('[GET /api/api-keys/alerts] 错误:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
