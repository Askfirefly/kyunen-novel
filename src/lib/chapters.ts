import { getDb } from "./db";
import { Chapter, Manifest } from "./types";

export async function getManifest(): Promise<Manifest> {
  const db = getDb();
  const chapters = db
    .prepare("SELECT * FROM chapters ORDER BY \"order\" ASC")
    .all() as Chapter[];

  return {
    title: "久三年，异乡人的救赎",
    subtitle: "—— 北宇治吹奏部·另一个结局 ——",
    totalChapters: chapters.length,
    chapters,
  };
}

export async function getChapterBySlug(
  slug: string
): Promise<{ chapter: Chapter; content: string } | null> {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM chapters WHERE slug = ?")
    .get(slug) as Chapter | undefined;

  if (!row) return null;
  return { chapter: row, content: row.content || "" };
}

export async function getAdjacentChapters(slug: string) {
  const manifest = await getManifest();
  const idx = manifest.chapters.findIndex((c) => c.slug === slug);
  return {
    prev: idx > 0 ? manifest.chapters[idx - 1] : null,
    next:
      idx < manifest.chapters.length - 1
        ? manifest.chapters[idx + 1]
        : null,
  };
}

export async function getChapterGroups() {
  const manifest = await getManifest();
  return [
    {
      label: "正文",
      chapters: manifest.chapters.filter((c) =>
        ["prologue", "chapter", "epilogue"].includes(c.type)
      ),
    },
    {
      label: "特别篇",
      chapters: manifest.chapters.filter((c) => c.type === "special"),
    },
  ];
}

/** Update chapter content (admin only) */
export async function updateChapterContent(slug: string, content: string) {
  const db = getDb();
  db.prepare(
    "UPDATE chapters SET content = ?, updated_at = datetime('now') WHERE slug = ?"
  ).run(content, slug);
  return true;
}

/** Create a new chapter */
export async function createChapter(chapter: {
  slug: string;
  title: string;
  content: string;
  order: number;
  type: string;
}) {
  const db = getDb();
  db.prepare(
    `INSERT INTO chapters (slug, title, content, "order", type, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, datetime('now'), datetime('now'))`
  ).run(chapter.slug, chapter.title, chapter.content, chapter.order, chapter.type);
  return true;
}
