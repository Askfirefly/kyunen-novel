import { createClient } from "./supabase";
import { Chapter, Manifest } from "./types";

export async function getManifest(): Promise<Manifest> {
  const supabase = await createClient();

  const { data: chapters, error } = await supabase
    .from("chapters")
    .select("*")
    .order("order", { ascending: true });

  if (error) {
    console.error("Failed to fetch chapters:", error);
    return { title: "久三年，异乡人的救赎", subtitle: "", totalChapters: 0, chapters: [] };
  }

  return {
    title: "久三年，异乡人的救赎",
    subtitle: "—— 北宇治吹奏部·另一个结局 ——",
    totalChapters: chapters.length,
    chapters: chapters as Chapter[],
  };
}

export async function getChapterBySlug(
  slug: string
): Promise<{ chapter: Chapter; content: string } | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("chapters")
    .select("*")
    .eq("slug", slug)
    .single();

  if (error || !data) return null;

  return { chapter: data as Chapter, content: data.content };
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
  const supabase = await createClient();

  const { error } = await supabase
    .from("chapters")
    .update({ content, updated_at: new Date().toISOString() })
    .eq("slug", slug);

  if (error) throw error;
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
  const supabase = await createClient();

  const { error } = await supabase
    .from("chapters")
    .insert({
      slug: chapter.slug,
      title: chapter.title,
      content: chapter.content,
      order: chapter.order,
      type: chapter.type,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

  if (error) throw error;
  return true;
}
