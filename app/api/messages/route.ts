import { NextResponse } from 'next/server';
import pool from '@/lib/mysql';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

interface MessageRow extends RowDataPacket {
  id: string;
  conversation_id: string;
  role: string;
  model_id: string | null;
  provider: string | null;
  content: string;
  thinking_content: string | null;  // 新增：思考内容字段
  round: number;
  created_at: number;
  is_streaming: number;
  usage: string | null;
  finish_reason: string | null;
  error: string | null;
}

function parseMessage(row: MessageRow) {
  return {
    id: row.id,
    conversationId: row.conversation_id,
    role: row.role,
    modelId: row.model_id || undefined,
    provider: row.provider || undefined,
    content: row.content,
    thinkingContent: row.thinking_content || undefined,  // 新增：返回思考内容
    round: row.round,
    createdAt: row.created_at,
    isStreaming: row.is_streaming === 1,
    usage: row.usage ? (typeof row.usage === 'string' ? JSON.parse(row.usage) : row.usage) : undefined,
    finishReason: row.finish_reason || undefined,
    error: row.error || undefined,
  };
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const conversationId = searchParams.get('conversationId');
    if (!conversationId) {
      return NextResponse.json({ error: 'conversationId is required' }, { status: 400 });
    }
    const [rows] = await pool.query<(MessageRow & RowDataPacket)[]>(
      'SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC',
      [conversationId]
    );
    return NextResponse.json(rows.map(parseMessage));
  } catch (e: any) {
    console.error('GET /api/messages error:', e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    await pool.query<ResultSetHeader>(
      `INSERT INTO messages
         (id, conversation_id, role, model_id, provider, content, thinking_content, round,
          created_at, is_streaming, \`usage\`, finish_reason, error)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         role = VALUES(role),
         model_id = VALUES(model_id),
         provider = VALUES(provider),
         content = VALUES(content),
         thinking_content = VALUES(thinking_content),  -- 新增：更新思考内容
         round = VALUES(round),
         is_streaming = VALUES(is_streaming),
         \`usage\` = VALUES(\`usage\`),
         finish_reason = VALUES(finish_reason),
         error = VALUES(error)`,
      [
        body.id,
        body.conversationId,
        body.role,
        body.modelId || null,
        body.provider || null,
        body.content,
        body.thinkingContent || null,  // 新增：保存思考内容
        body.round,
        body.createdAt,
        body.isStreaming ? 1 : 0,
        body.usage ? JSON.stringify(body.usage) : null,
        body.finishReason || null,
        body.error || null,
      ]
    );
    return NextResponse.json({ success: true });
  } catch (e: any) {
    console.error('POST /api/messages error:', e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const conversationId = searchParams.get('conversationId');
    if (!conversationId) {
      return NextResponse.json({ error: 'conversationId is required' }, { status: 400 });
    }
    await pool.query<ResultSetHeader>(
      'DELETE FROM messages WHERE conversation_id = ?',
      [conversationId]
    );
    return NextResponse.json({ success: true });
  } catch (e: any) {
    console.error('DELETE /api/messages error:', e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
