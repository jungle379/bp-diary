import { randomUUID } from "node:crypto";
import { getDatabase } from "@/lib/db";
import type { BloodPressureRecord } from "@/lib/record-types";
import type { RecordInput } from "@/lib/record-schema";

// レコードのデータベース行を BloodPressureRecord 型に変換する関数
function toRecord(row: Record<string, unknown>): BloodPressureRecord {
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

// レコードを取得する関数
async function getRecord(id: string): Promise<BloodPressureRecord> {
  const result = await getDatabase().execute({
    sql: `SELECT id, record_date, systolic, diastolic, breakfast, lunch, dinner, meals, notes
          FROM blood_pressure_records
          WHERE id = ?`,
    args: [id],
  });

  const row = result.rows[0];
  if (!row) {
    throw new Error("Record could not be retrieved.");
  }

  return toRecord(row);
}

// レコードの一覧を取得する関数
export async function listRecords(month?: string): Promise<BloodPressureRecord[]> {
  const result = month
    ? await getDatabase().execute({
        sql: `SELECT id, record_date, systolic, diastolic, breakfast, lunch, dinner, meals, notes
              FROM blood_pressure_records
              WHERE record_date >= ? AND record_date < ?
              ORDER BY record_date ASC`,
        args: [
          `${month}-01`,
          new Date(
            Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 1)
          )
            .toISOString()
            .slice(0, 10),
        ],
      })
    : await getDatabase().execute({
        sql: `SELECT id, record_date, systolic, diastolic, breakfast, lunch, dinner, meals, notes
              FROM blood_pressure_records
              ORDER BY record_date DESC
              LIMIT 90`,
        args: [],
      });

  return result.rows.map((row) => toRecord(row));
}

// レコードを保存する関数
export async function saveRecord(record: RecordInput): Promise<BloodPressureRecord> {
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

  return getRecord(recordId);
}

// レコードを更新する関数
export async function updateRecord(
  id: string,
  record: RecordInput
): Promise<BloodPressureRecord | null> {
  const result = await getDatabase().execute({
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

  return result.rowsAffected === 0 ? null : getRecord(id);
}

// レコードを削除する関数
export async function deleteRecord(id: string): Promise<boolean> {
  const result = await getDatabase().execute({
    sql: "DELETE FROM blood_pressure_records WHERE id = ?",
    args: [id],
  });

  return result.rowsAffected !== 0;
}
