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
    breakfast: String(row.breakfast ?? ""),
    lunch: String(row.lunch ?? ""),
    dinner: String(row.dinner ?? ""),
    legacyMeals: String(row.meals ?? ""),
    notes: String(row.notes),
  };
}

export async function GET(request: Request) {
  const month = new URL(request.url).searchParams.get("month");
  if (month !== null) {
    const match = /^(\d{4})-(\d{2})$/.exec(month);
    const year = Number(match?.[1]);
    const monthNumber = Number(match?.[2]);
    if (!match || year < 1 || year > 9998 || monthNumber < 1 || monthNumber > 12) {
      return NextResponse.json({ error: "月の指定が正しくありません。" }, { status: 400 });
    }

    const startDate = `${month}-01`;
    const endDate = new Date(Date.UTC(year, monthNumber, 1)).toISOString().slice(0, 10);
    const result = await getDatabase().execute({
      sql: `SELECT id, record_date, systolic, diastolic, breakfast, lunch, dinner, meals, notes
            FROM blood_pressure_records
            WHERE record_date >= ? AND record_date < ?
            ORDER BY record_date ASC`,
      args: [startDate, endDate],
    });

    return NextResponse.json(result.rows.map((row) => toRecord(row)));
  }

  const result = await getDatabase().execute({
    sql: `SELECT id, record_date, systolic, diastolic, breakfast, lunch, dinner, meals, notes
          FROM blood_pressure_records
          ORDER BY record_date DESC
          LIMIT 90`,
    args: [],
  });

  return NextResponse.json(result.rows.map((row) => toRecord(row)));
}

export async function POST(request: Request) {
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
  const existingResult = await database.execute({
    sql: `SELECT id FROM blood_pressure_records
          WHERE record_date = ?
          ORDER BY updated_at DESC
          LIMIT 1`,
    args: [record.recordDate],
  });

  const existingId = existingResult.rows[0]?.id;
  const recordId = existingId ? String(existingId) : randomUUID();
  if (existingId) {
    await database.execute({
      sql: `UPDATE blood_pressure_records
            SET systolic = ?, diastolic = ?, breakfast = ?, lunch = ?, dinner = ?,
                meals = '', notes = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?`,
      args: [
        record.systolic,
        record.diastolic,
        record.breakfast,
        record.lunch,
        record.dinner,
        record.notes,
        recordId,
      ],
    });
  } else {
    await database.execute({
      sql: `INSERT INTO blood_pressure_records
              (id, user_id, record_date, systolic, diastolic, breakfast, lunch, dinner, meals, notes)
            VALUES (?, 'personal', ?, ?, ?, ?, ?, ?, '', ?)`,
      args: [
        recordId,
        record.recordDate,
        record.systolic,
        record.diastolic,
        record.breakfast,
        record.lunch,
        record.dinner,
        record.notes,
      ],
    });
  }

  const result = await database.execute({
    sql: `SELECT id, record_date, systolic, diastolic, breakfast, lunch, dinner, meals, notes
          FROM blood_pressure_records
          WHERE id = ?`,
    args: [recordId],
  });

  const savedRecord = result.rows[0];
  if (!savedRecord) {
    throw new Error("Saved record could not be retrieved.");
  }

  return NextResponse.json(toRecord(savedRecord));
}
