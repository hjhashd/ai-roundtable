import { NextRequest, NextResponse } from 'next/server';
import { getFailureLogs, clearFailureLogs } from '@/lib/services/health-monitor';
import { ErrorType } from '@/types/api-key';

const VALID_ERROR_TYPES: ErrorType[] = ['network', 'auth', 'rate_limit', 'server_error', 'timeout'];
const VALID_SORT_FIELDS = ['created_at', 'response_time_ms'];

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const pageSize = Math.min(Math.max(1, parseInt(searchParams.get('pageSize') || '20', 10)), 100);
    const providerId = searchParams.get('providerId') || undefined;
    const apiKeyId = searchParams.get('apiKeyId') || undefined;
    const errorTypeParam = searchParams.get('errorType') || undefined;
    const statusCode = searchParams.get('statusCode') ? parseInt(searchParams.get('statusCode')!, 10) : undefined;
    const startDate = searchParams.get('startDate') ? parseInt(searchParams.get('startDate')!, 10) : undefined;
    const endDate = searchParams.get('endDate') ? parseInt(searchParams.get('endDate')!, 10) : undefined;
    const sortBy = VALID_SORT_FIELDS.includes(searchParams.get('sortBy') || '') ? searchParams.get('sortBy')! : 'created_at';
    const sortOrder = searchParams.get('sortOrder') === 'asc' ? 'asc' : 'desc';

    const errorType = errorTypeParam && VALID_ERROR_TYPES.includes(errorTypeParam as ErrorType)
      ? (errorTypeParam as ErrorType)
      : undefined;

    const result = await getFailureLogs({
      page,
      pageSize,
      providerId,
      apiKeyId,
      errorType,
      statusCode,
      startDate,
      endDate,
      sortBy: sortBy as 'created_at' | 'response_time_ms',
      sortOrder,
    });

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('[GET /api/api-keys/failure-logs] 错误:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const beforeParam = searchParams.get('before');
    const beforeDate = beforeParam ? parseInt(beforeParam, 10) : undefined;

    const result = await clearFailureLogs(beforeDate);
    return NextResponse.json({ success: true, deletedCount: result.deletedCount });
  } catch (error: any) {
    console.error('[DELETE /api/api-keys/failure-logs] 错误:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
