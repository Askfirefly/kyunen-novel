import { NextRequest, NextResponse } from "next/server";
import { getManifest, updateChapterContent } from "@/lib/chapters";

export async function GET() {
  const manifest = await getManifest();
  return NextResponse.json(manifest);
}

export async function PUT(request: NextRequest) {
  const { slug, content } = await request.json();

  if (!slug || content === undefined) {
    return NextResponse.json({ error: "Missing slug or content" }, { status: 400 });
  }

  try {
    await updateChapterContent(slug, content);
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
