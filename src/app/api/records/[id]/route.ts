import { NextResponse } from "next/server";
import { recordIdSchema, recordInputSchema } from "@/lib/record-schema";
import { deleteRecord, updateRecord } from "@/lib/record-repository";

// レコードを更新する関数
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!recordIdSchema.safeParse(id).success) {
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

  const record = await updateRecord(id, parsed.data);
  if (!record) {
    return NextResponse.json({ error: "記録が見つかりません。" }, { status: 404 });
  }

  return NextResponse.json(record);
}

// レコードを削除する関数
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!recordIdSchema.safeParse(id).success) {
    return NextResponse.json({ error: "記録IDが正しくありません。" }, { status: 400 });
  }

  if (!(await deleteRecord(id))) {
    return NextResponse.json({ error: "記録が見つかりません。" }, { status: 404 });
  }

  return new NextResponse(null, { status: 204 });
}
