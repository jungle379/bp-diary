import { NextResponse } from "next/server";
import { z } from "zod";
import { getDatabase } from "@/lib/db";
import { recordInputSchema } from "@/lib/record-schema";

function toRecord(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    recordDate: String(row.record_date),
    systolic: Number(row.systolic),
    diastolic: Number(row.diastolic),
    breakfast: String(row.breakfast ?? ""),
    lunch: String(row.lunch ?? ""),
    dinner: String(row.dinner ?? ""),
    legacyMeals: String(row.meals ?? ""),
    notes: String(row.notes),
  };
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) {
    return NextResponse.json({ error: "記録IDが正しくありません。" }, { status: 400 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "リクエスト形式が正しくありません。" }, { status: 400 });
  }

  const parsed = recordInputSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "入力内容を確認してください。" },
      { status: 400 }
    );
  }

  const record = parsed.data;
  const database = getDatabase();
  const result = await database.execute({
    sql: `UPDATE blood_pressure_records
          SET record_date = ?, systolic = ?, diastolic = ?, breakfast = ?, lunch = ?,
              dinner = ?, notes = ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?`,
    args: [
      record.recordDate,
      record.systolic,
      record.diastolic,
      record.breakfast,
      record.lunch,
      record.dinner,
      record.notes,
      id,
    ],
  });

  if (result.rowsAffected === 0) {
    return NextResponse.json({ error: "記録が見つかりません。" }, { status: 404 });
  }

  const savedResult = await database.execute({
    sql: `SELECT id, record_date, systolic, diastolic, breakfast, lunch, dinner, meals, notes
          FROM blood_pressure_records
          WHERE id = ?`,
    args: [id],
  });
  const savedRecord = savedResult.rows[0];
  if (!savedRecord) {
    throw new Error("Updated record could not be retrieved.");
  }

  return NextResponse.json(toRecord(savedRecord));
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) {
    return NextResponse.json({ error: "記録IDが正しくありません。" }, { status: 400 });
  }

  const result = await getDatabase().execute({
    sql: "DELETE FROM blood_pressure_records WHERE id = ?",
    args: [id],
  });

  if (result.rowsAffected === 0) {
    return NextResponse.json({ error: "記録が見つかりません。" }, { status: 404 });
  }

  return new NextResponse(null, { status: 204 });
}
