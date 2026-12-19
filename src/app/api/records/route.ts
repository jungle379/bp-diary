import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { recordInputSchema } from "@/lib/record-schema";
import { getDatabase } from "@/lib/db";

function toRecord(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    recordDate: String(row.record_date),
    systolic: Number(row.systolic),
    diastolic: Number(row.diastolic),
    meals: String(row.meals),
    notes: String(row.notes),
  };
}

export async function GET() {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "ログインしてください。" }, { status: 401 });
  }

  const result = await getDatabase().execute({
    sql: `SELECT id, record_date, systolic, diastolic, meals, notes
          FROM blood_pressure_records
          WHERE user_id = ?
          ORDER BY record_date DESC
          LIMIT 90`,
    args: [userId],
  });

  return NextResponse.json(result.rows.map((row) => toRecord(row)));
}

export async function POST(request: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "ログインしてください。" }, { status: 401 });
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
  await database.execute({
    sql: `INSERT INTO blood_pressure_records
            (id, user_id, record_date, systolic, diastolic, meals, notes)
          VALUES (?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT (user_id, record_date) DO UPDATE SET
            systolic = excluded.systolic,
            diastolic = excluded.diastolic,
            meals = excluded.meals,
            notes = excluded.notes,
            updated_at = CURRENT_TIMESTAMP`,
    args: [
      randomUUID(),
      userId,
      record.recordDate,
      record.systolic,
      record.diastolic,
      record.meals,
      record.notes,
    ],
  });

  const result = await database.execute({
    sql: `SELECT id, record_date, systolic, diastolic, meals, notes
          FROM blood_pressure_records
          WHERE user_id = ? AND record_date = ?`,
    args: [userId, record.recordDate],
  });

  const savedRecord = result.rows[0];
  if (!savedRecord) {
    throw new Error("Saved record could not be retrieved.");
  }

  return NextResponse.json(toRecord(savedRecord));
}
