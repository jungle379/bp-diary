CREATE TABLE IF NOT EXISTS blood_pressure_records (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  record_date TEXT NOT NULL,
  systolic INTEGER NOT NULL CHECK (systolic BETWEEN 50 AND 300),
  diastolic INTEGER NOT NULL CHECK (diastolic BETWEEN 30 AND 200),
  breakfast TEXT NOT NULL DEFAULT '',
  lunch TEXT NOT NULL DEFAULT '',
  dinner TEXT NOT NULL DEFAULT '',
  meals TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, record_date),
  CHECK (systolic > diastolic)
);

CREATE INDEX IF NOT EXISTS blood_pressure_records_user_date_idx
  ON blood_pressure_records (user_id, record_date DESC);
