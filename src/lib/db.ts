import { createClient } from "@libsql/client";

let client: ReturnType<typeof createClient> | undefined;
// データベースクライアントを取得する関数
export function getDatabase() {
  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;

  if (!url || !authToken) {
    throw new Error(
      "TURSO_DATABASE_URL and TURSO_AUTH_TOKEN must be configured before using the database."
    );
  }

  client ??= createClient({ url, authToken });
  return client;
}
