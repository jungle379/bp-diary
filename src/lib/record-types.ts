// レコードの型定義
export type BloodPressureRecord = {
  id: string;
  recordDate: string;
  systolic: number;
  diastolic: number;
  breakfast: string;
  lunch: string;
  dinner: string;
  legacyMeals: string;
  notes: string;
};
