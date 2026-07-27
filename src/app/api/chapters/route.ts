import { NextRequest, NextResponse } from "next/server";
import { getManifest, updateChapterContent, createChapter } from "@/lib/chapters";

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

export async function POST(request: NextRequest) {
  const { slug, title, content, order, type } = await request.json();

  if (!slug || !title || content === undefined || order === undefined || !type) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  try {
    await createChapter({ slug, title, content, order, type });
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
