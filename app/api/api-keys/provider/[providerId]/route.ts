import { NextRequest, NextResponse } from 'next/server';
import { getAllApiKeys } from '@/lib/services/key-rotation';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ providerId: string }> }
) {
  try {
    const { providerId } = await params;
    const keys = await getAllApiKeys({ providerId });

    return NextResponse.json(keys);
  } catch (error: any) {
    console.error('[GET /api/api-keys/provider/[providerId]] 错误:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
