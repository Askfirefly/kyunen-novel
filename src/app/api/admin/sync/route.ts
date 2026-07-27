import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase";

export async function POST(request: NextRequest) {
  const authHeader = request.headers.get("x-admin-key");
  if (authHeader !== process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { chapters } = await request.json();
  if (!chapters || !Array.isArray(chapters)) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const supabase = await createClient();

  const results: { slug: string; status: string; error?: string }[] = [];

  for (const ch of chapters) {
    const { error } = await supabase.from("chapters").upsert(
      {
        slug: ch.slug,
        title: ch.title,
        content: ch.content,
        order: ch.order,
        type: ch.type,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "slug" }
    );

    results.push({
      slug: ch.slug,
      status: error ? "error" : "ok",
      error: error?.message,
    });
  }

  return NextResponse.json({ results });
}
