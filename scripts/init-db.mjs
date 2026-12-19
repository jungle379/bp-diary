import { createClient } from "@libsql/client";
import dotenv from "dotenv";
import { readFile } from "node:fs/promises";

const env = dotenv.config({ path: ".env.local" });
if (env.error) {
  throw env.error;
}

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;
if (!url || !authToken) {
  throw new Error("Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in .env.local.");
}

const schema = await readFile(new URL("../db/schema.sql", import.meta.url), "utf8");
const database = createClient({ url, authToken });
try {
  await database.executeMultiple(schema);
  console.log("Turso schema initialized.");
} finally {
  database.close();
}
