import { NextResponse } from "next/server";

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;

export async function POST(request: Request) {
  if (!supabaseUrl) {
    return NextResponse.json({ error: "SUPABASE_URL nao configurada." }, { status: 500 });
  }

  const formData = await request.formData();
  const file = formData.get("file");
  const limit = formData.get("limit")?.toString() ?? "50";

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Arquivo invalido." }, { status: 400 });
  }

  const payload = new FormData();
  payload.set("file", file);
  payload.set("limit", limit);

  const response = await fetch(`${supabaseUrl}/functions/v1/import-stj-excel`, {
    method: "POST",
    body: payload,
  });

  const body = await response.json();

  return NextResponse.json(body, { status: response.status });
}
