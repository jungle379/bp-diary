import { NextResponse } from "next/server";
import { recordInputSchema } from "@/lib/record-schema";
import { listRecords, saveRecord } from "@/lib/record-repository";

// レコードの一覧を取得する関数
export async function GET(request: Request) {
  const month = new URL(request.url).searchParams.get("month");
  if (month !== null) {
    const match = /^(\d{4})-(\d{2})$/.exec(month);
    const year = Number(match?.[1]);
    const monthNumber = Number(match?.[2]);
    if (!match || year < 1 || year > 9998 || monthNumber < 1 || monthNumber > 12) {
      return NextResponse.json({ error: "月の指定が正しくありません。" }, { status: 400 });
    }
  }

  return NextResponse.json(await listRecords(month ?? undefined));
}
// レコードを保存する関数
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

  return NextResponse.json(await saveRecord(parsed.data));
}
