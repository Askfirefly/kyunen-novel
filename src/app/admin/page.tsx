"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Chapter } from "@/lib/types";

export default function AdminPage() {
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [selected, setSelected] = useState<Chapter | null>(null);
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const router = useRouter();

  useEffect(() => {
    fetch("/api/chapters")
      .then((r) => r.json())
      .then((data) => setChapters(data.chapters))
      .catch(() => router.push("/admin/login"));
  }, [router]);

  function selectChapter(ch: Chapter) {
    setSelected(ch);
    setContent(ch.content || "");
    setSaved(false);
  }

  async function save() {
    if (!selected) return;
    setSaving(true);
    setSaved(false);

    const res = await fetch("/api/chapters", {
      method: "PUT",
      body: JSON.stringify({ slug: selected.slug, content }),
      headers: { "Content-Type": "application/json" },
    });

    if (res.ok) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
    setSaving(false);
  }

  return (
    <div className="min-h-screen bg-[var(--background)]">
      {/* Top bar */}
      <nav className="sticky top-0 z-10 border-b border-[var(--border)] bg-[var(--background)]/90 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 h-12 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="text-sm text-[var(--muted)] hover:text-[var(--foreground)]">
              返回网站
            </Link>
            <span className="text-sm font-bold">管理后台</span>
          </div>
          <button
            onClick={async () => {
              await fetch("/api/auth/logout", { method: "POST" });
              router.push("/admin/login");
            }}
            className="text-sm text-[var(--muted)] hover:text-red-500"
          >
            退出
          </button>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto flex h-[calc(100vh-3rem)]">
        {/* Sidebar: chapter list */}
        <aside className="w-64 border-r border-[var(--border)] overflow-y-auto p-3 space-y-0.5">
          {chapters.map((ch) => (
            <button
              key={ch.slug}
              onClick={() => selectChapter(ch)}
              className={`block w-full text-left px-3 py-2 rounded-md text-sm transition-colors ${
                selected?.slug === ch.slug
                  ? "bg-[var(--foreground)] text-[var(--background)]"
                  : "hover:bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--foreground)]"
              }`}
            >
              {ch.title}
            </button>
          ))}
        </aside>

        {/* Editor */}
        <main className="flex-1 flex flex-col">
          {selected ? (
            <>
              <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between">
                <h2 className="font-bold">{selected.title}</h2>
                <div className="flex items-center gap-3">
                  {saved && <span className="text-green-500 text-sm">已保存</span>}
                  <button
                    onClick={save}
                    disabled={saving}
                    className="px-4 py-1.5 rounded-md bg-[var(--foreground)] text-[var(--background)] text-sm font-medium hover:opacity-80 disabled:opacity-50 transition-opacity"
                  >
                    {saving ? "保存中..." : "保存"}
                  </button>
                </div>
              </div>
              <textarea
                value={content}
                onChange={(e) => {
                  setContent(e.target.value);
                  setSaved(false);
                }}
                className="flex-1 w-full p-6 bg-transparent text-[var(--foreground)] resize-none focus:outline-none font-serif text-lg leading-relaxed"
                style={{ fontFamily: "var(--font-serif)" }}
                placeholder="在此编辑 markdown 内容..."
                spellCheck={false}
              />
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-[var(--muted)]">
              选择左边的一个章节开始编辑
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
