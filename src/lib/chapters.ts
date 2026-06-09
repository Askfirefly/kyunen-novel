import fs from "fs";
import path from "path";
import { Chapter, Manifest, AdjacentChapters } from "./types";

const contentDir = path.join(process.cwd(), "content");

export function getManifest(): Manifest {
  const raw = fs.readFileSync(
    path.join(contentDir, "manifest.json"),
    "utf-8"
  );
  return JSON.parse(raw);
}

export function getChapterBySlug(
  slug: string
): { chapter: Chapter; content: string } | null {
  const manifest = getManifest();
  const chapter = manifest.chapters.find((c) => c.slug === slug);
  if (!chapter) return null;

  const filePath = path.join(contentDir, "chapters", chapter.file);
  const raw = fs.readFileSync(filePath, "utf-8");
  return { chapter, content: raw };
}

export function getAdjacentChapters(slug: string): AdjacentChapters {
  const manifest = getManifest();
  const idx = manifest.chapters.findIndex((c) => c.slug === slug);
  return {
    prev: idx > 0 ? manifest.chapters[idx - 1] : null,
    next:
      idx < manifest.chapters.length - 1
        ? manifest.chapters[idx + 1]
        : null,
  };
}

/** Group chapters by type for the home page TOC */
export function getChapterGroups(): {
  label: string;
  chapters: Chapter[];
}[] {
  const manifest = getManifest();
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
