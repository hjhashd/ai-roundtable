import { NextResponse } from 'next/server';
import { getAllProvidersHealthStatus } from '@/lib/services/health-monitor';

export async function GET() {
  try {
    const healthStatus = await getAllProvidersHealthStatus();
    return NextResponse.json({
      success: true,
      data: healthStatus,
    });
  } catch (error: any) {
    console.error('[GET /api/api-keys/health-status] 错误:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
