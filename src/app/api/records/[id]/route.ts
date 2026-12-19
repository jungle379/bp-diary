import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDatabase } from "@/lib/db";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "ログインしてください。" }, { status: 401 });
  }

  const { id } = await params;
  if (!z.uuid().safeParse(id).success) {
    return NextResponse.json({ error: "記録IDが正しくありません。" }, { status: 400 });
  }

  const result = await getDatabase().execute({
    sql: "DELETE FROM blood_pressure_records WHERE id = ? AND user_id = ?",
    args: [id, userId],
  });

  if (result.rowsAffected === 0) {
    return NextResponse.json({ error: "記録が見つかりません。" }, { status: 404 });
  }

  return new NextResponse(null, { status: 204 });
}
