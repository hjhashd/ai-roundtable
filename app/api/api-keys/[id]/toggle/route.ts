import { NextRequest, NextResponse } from 'next/server';
import { toggleApiKey } from '@/lib/services/key-rotation';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const result = await toggleApiKey(id);

    return NextResponse.json({
      success: true,
      data: {
        id,
        previousState: result.previousState,
        currentState: result.currentState,
        action: result.currentState ? 'enabled' : 'disabled',
      },
    });
  } catch (error: any) {
    console.error('[POST /api/api-keys/[id]/toggle] 错误:', error);
    if (error.status === 404) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
