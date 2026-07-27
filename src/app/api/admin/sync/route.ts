import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function POST(request: NextRequest) {
  const authHeader = request.headers.get("x-admin-key");
  if (authHeader !== process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { chapters } = await request.json();
  if (!chapters || !Array.isArray(chapters)) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const db = getDb();
  const upsert = db.prepare(
    `INSERT INTO chapters (slug, title, content, "order", type, updated_at)
     VALUES (?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(slug) DO UPDATE SET
       title = excluded.title,
       content = excluded.content,
       "order" = excluded."order",
       type = excluded.type,
       updated_at = datetime('now')`
  );

  const results: { slug: string; status: string; error?: string }[] = [];

  const runAll = db.transaction(() => {
    for (const ch of chapters) {
      try {
        upsert.run(ch.slug, ch.title, ch.content, ch.order, ch.type);
        results.push({ slug: ch.slug, status: "ok" });
      } catch (e: any) {
        results.push({ slug: ch.slug, status: "error", error: e.message });
      }
    }
  });

  runAll();

  return NextResponse.json({ results });
}
