import { NextResponse } from 'next/server';
import pool from '@/lib/mysql';
import { ResultSetHeader } from 'mysql2';

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    await pool.query<ResultSetHeader>(
      `UPDATE conversations SET
         title = ?, updated_at = ?, selected_models = ?,
         current_round = ?, status = ?
       WHERE id = ?`,
      [
        body.title,
        body.updatedAt,
        JSON.stringify(body.selectedModels),
        body.currentRound,
        body.status,
        id,
      ]
    );
    return NextResponse.json({ success: true });
  } catch (e: any) {
    console.error('PUT /api/conversations/[id] error:', e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await pool.query<ResultSetHeader>('DELETE FROM conversations WHERE id = ?', [id]);
    return NextResponse.json({ success: true });
  } catch (e: any) {
    console.error('DELETE /api/conversations/[id] error:', e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
