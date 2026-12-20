import { z } from "zod";
// レコードIDのバリデーションスキーマ
export const recordIdSchema = z.uuid();
// レコード入力のバリデーションスキーマ
export const recordInputSchema = z
  .object({
    recordDate: z.iso.date(),
    systolic: z.number().int().min(50).max(300),
    diastolic: z.number().int().min(30).max(200),
    breakfast: z.string().max(1000),
    lunch: z.string().max(1000),
    dinner: z.string().max(1000),
    notes: z.string().max(2000),
  })
  .refine((record) => record.systolic > record.diastolic, {
    message: "上の血圧は下の血圧より高い値を入力してください",
    path: ["diastolic"],
  });
// レコード入力の型定義
export type RecordInput = z.infer<typeof recordInputSchema>;
