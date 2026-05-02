import { NextRequest, NextResponse } from 'next/server';
import { setPrimaryKey } from '@/lib/services/key-rotation';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const result = await setPrimaryKey(id);

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error('[POST /api/api-keys/[id]/set-primary] 错误:', error);
    if (error.status === 404) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
