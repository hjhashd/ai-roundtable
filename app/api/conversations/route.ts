import { NextResponse } from 'next/server';
import pool from '@/lib/mysql';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

interface ConversationRow extends RowDataPacket {
  id: string;
  title: string;
  created_at: number;
  updated_at: number;
  selected_models: string;
  current_round: number;
  status: string;
}

function parseConversation(row: ConversationRow) {
  return {
    id: row.id,
    title: row.title,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    selectedModels: typeof row.selected_models === 'string'
      ? JSON.parse(row.selected_models)
      : row.selected_models,
    currentRound: row.current_round,
    status: row.status,
  };
}

export async function GET() {
  try {
    const [rows] = await pool.query<(ConversationRow & RowDataPacket)[]>(
      'SELECT * FROM conversations ORDER BY updated_at DESC'
    );
    return NextResponse.json(rows.map(parseConversation));
  } catch (e: any) {
    console.error('GET /api/conversations error:', e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    await pool.query<ResultSetHeader>(
      `INSERT INTO conversations (id, title, created_at, updated_at, selected_models, current_round, status)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         title = VALUES(title),
         updated_at = VALUES(updated_at),
         selected_models = VALUES(selected_models),
         current_round = VALUES(current_round),
         status = VALUES(status)`,
      [
        body.id,
        body.title,
        body.createdAt,
        body.updatedAt,
        JSON.stringify(body.selectedModels),
        body.currentRound,
        body.status,
      ]
    );
    return NextResponse.json({ success: true });
  } catch (e: any) {
    console.error('POST /api/conversations error:', e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
