"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Chapter } from "@/lib/types";

const TYPE_LABELS: Record<string, string> = {
  prologue: "序章",
  chapter: "正文",
  epilogue: "终章",
  special: "特别篇",
};

function slugFromTitle(title: string, type: string): string {
  if (type === "prologue") return "xu-zhang";
  if (type === "epilogue") return "zhong-zhang";
  // Try to extract number from title for chapter/special slugs
  const nums = title.match(/\d+/g);
  const prefix = type === "special" ? "special" : "chapter";
  const num = nums ? nums[nums.length - 1] : String(Date.now()).slice(-2);
  return `${prefix}-${String(num).padStart(2, "0")}`;
}

export default function AdminPage() {
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [selected, setSelected] = useState<Chapter | null>(null);
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newType, setNewType] = useState("chapter");
  const [creating, setCreating] = useState(false);
  const router = useRouter();

  const loadChapters = useCallback(async () => {
    try {
      const r = await fetch("/api/chapters");
      const data = await r.json();
      setChapters(data.chapters || []);
    } catch {
      router.push("/admin/login");
    }
  }, [router]);

  useEffect(() => {
    loadChapters();
  }, [loadChapters]);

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
      // Update local state
      setChapters((prev) =>
        prev.map((c) => (c.slug === selected.slug ? { ...c, content } : c))
      );
    }
    setSaving(false);
  }

  async function createNew() {
    if (!newTitle.trim()) return;
    setCreating(true);

    const slug = slugFromTitle(newTitle.trim(), newType);
    const maxOrder = chapters.reduce((m, c) => Math.max(m, c.order), -1);

    const res = await fetch("/api/chapters", {
      method: "POST",
      body: JSON.stringify({
        slug,
        title: newTitle.trim(),
        content: "",
        order: maxOrder + 1,
        type: newType,
      }),
      headers: { "Content-Type": "application/json" },
    });

    if (res.ok) {
      setShowNew(false);
      setNewTitle("");
      await loadChapters();
    }
    setCreating(false);
  }

  // Keyboard shortcut: Ctrl+S to save
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.ctrlKey && e.key === "s") {
        e.preventDefault();
        save();
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  });

  return (
    <div className="min-h-screen bg-[var(--background)]">
      {/* Top bar */}
      <nav className="sticky top-0 z-10 border-b border-[var(--border)] bg-[var(--background)]/90 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 h-12 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="text-sm text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
            >
              返回网站
            </Link>
            <span className="text-sm font-bold">管理后台</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-[var(--muted)]">
              {selected?.title || "未选择"}
            </span>
            <button
              onClick={async () => {
                await fetch("/api/auth/logout", { method: "POST" });
                router.push("/admin/login");
              }}
              className="text-sm text-[var(--muted)] hover:text-red-500 transition-colors"
            >
              退出
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto flex h-[calc(100vh-3rem)]">
        {/* Sidebar */}
        <aside className="w-64 border-r border-[var(--border)] overflow-y-auto flex flex-col">
          <div className="p-3 border-b border-[var(--border)]">
            <button
              onClick={() => setShowNew(true)}
              className="w-full py-2 rounded-md text-sm font-medium border border-dashed border-[var(--border)] hover:border-[var(--foreground)] hover:text-[var(--foreground)] text-[var(--muted)] transition-colors"
            >
              ＋ 新建章节
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-0.5">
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
                <span className="text-xs opacity-60 mr-2">
                  {TYPE_LABELS[ch.type] || ch.type}
                </span>
                {ch.title}
              </button>
            ))}
          </div>
        </aside>

        {/* Editor */}
        <main className="flex-1 flex flex-col">
          {selected ? (
            <>
              <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between">
                <div>
                  <h2 className="font-bold text-sm">{selected.title}</h2>
                  <p className="text-xs text-[var(--muted)] mt-0.5">
                    slug: {selected.slug} · Ctrl+S 保存
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {saved && (
                    <span className="text-green-500 text-sm animate-pulse">
                      已保存
                    </span>
                  )}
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
              选择左边的一个章节开始编辑，或点击「＋ 新建章节」
            </div>
          )}
        </main>
      </div>

      {/* New Chapter Modal */}
      {showNew && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
          onClick={() => setShowNew(false)}
        >
          <div
            className="bg-[var(--background)] border border-[var(--border)] rounded-xl p-6 w-full max-w-sm shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-bold text-lg mb-4">新建章节</h3>

            <label className="block text-sm text-[var(--muted)] mb-1">
              标题
            </label>
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="如：第十二章　新的开始"
              className="w-full px-3 py-2 rounded-md border border-[var(--border)] bg-transparent text-[var(--foreground)] mb-3 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              autoFocus
              onKeyDown={(e) => e.key === "Enter" && createNew()}
            />

            <label className="block text-sm text-[var(--muted)] mb-1">
              类型
            </label>
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value)}
              className="w-full px-3 py-2 rounded-md border border-[var(--border)] bg-transparent text-[var(--foreground)] mb-4 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            >
              <option value="chapter">正文</option>
              <option value="prologue">序章</option>
              <option value="epilogue">终章</option>
              <option value="special">特别篇</option>
            </select>

            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowNew(false)}
                className="px-4 py-2 rounded-md text-sm text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
              >
                取消
              </button>
              <button
                onClick={createNew}
                disabled={creating || !newTitle.trim()}
                className="px-4 py-2 rounded-md bg-[var(--foreground)] text-[var(--background)] text-sm font-medium hover:opacity-80 disabled:opacity-40 transition-opacity"
              >
                {creating ? "创建中..." : "创建"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
