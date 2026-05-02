import { NextRequest, NextResponse } from 'next/server';
import { acknowledgeAlert } from '@/lib/services/alert-manager';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await acknowledgeAlert(id);
    return NextResponse.json({ success: true, message: '告警已确认' });
  } catch (error: any) {
    console.error('[POST /api/api-keys/alerts/[id]/acknowledge] 错误:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
