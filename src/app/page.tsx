import Link from "next/link";
import { getChapterGroups, getManifest } from "@/lib/chapters";

export const dynamic = "force-dynamic";

const TYPE_ICONS: Record<string, string> = {
  prologue: "序",
  chapter: "",
  epilogue: "终",
  special: "SP",
};

export default async function Home() {
  const manifest = await getManifest();
  const groups = await getChapterGroups();

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <header className="text-center px-4 pt-16 pb-8 sm:pt-24 sm:pb-12">
        <div className="hero-line mb-8" />
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-widest mb-4 leading-tight">
          {manifest.title}
        </h1>
        <p className="text-[var(--muted)] text-base sm:text-lg tracking-wide mb-8">
          {manifest.subtitle}
        </p>
        <p className="text-[var(--muted)] max-w-lg mx-auto leading-relaxed text-sm sm:text-base px-4">
          一个穿越者带着不属于这个世界的记忆走进北宇治吹奏部。
          他没有系统，没有金手指，只有一把吉他和一段不想再重演的青春。
        </p>
        <div className="hero-line mt-8" />
      </header>

      {/* Stats */}
      <div className="max-w-xs mx-auto px-4 pb-10">
        <div className="flex justify-center gap-8 text-center">
          <div>
            <div className="text-2xl font-bold text-[var(--accent)]">
              {manifest.totalChapters}
            </div>
            <div className="text-xs text-[var(--muted)] mt-1">章节</div>
          </div>
          <div className="w-px bg-[var(--border)]" />
          <div>
            <div className="text-2xl font-bold text-[var(--accent)]">
              {groups.reduce((s, g) => s + g.chapters.length, 0)}
            </div>
            <div className="text-xs text-[var(--muted)] mt-1">篇目</div>
          </div>
          <div className="w-px bg-[var(--border)]" />
          <div>
            <div className="text-2xl font-bold text-[var(--accent)]">
              完
            </div>
            <div className="text-xs text-[var(--muted)] mt-1">状态</div>
          </div>
        </div>
      </div>

      {/* Chapter list */}
      <main className="max-w-2xl mx-auto px-4 pb-24">
        {groups.map((group) => (
          <section key={group.label} className="mb-10">
            <h2 className="text-xs font-bold tracking-widest text-[var(--muted)] uppercase mb-5 px-1 flex items-center gap-3">
              <span className="block w-4 h-px bg-[var(--border)]" />
              {group.label}
              <span className="block flex-1 h-px bg-[var(--border)]" />
            </h2>
            <div className="space-y-1">
              {group.chapters.map((ch, i) => (
                <Link
                  key={ch.slug}
                  href={`/chapters/${ch.slug}`}
                  className="chapter-card block px-4 py-3.5 rounded-lg hover:bg-[var(--surface)] transition-all duration-200 group flex items-center gap-4"
                >
                  {/* Chapter number badge */}
                  <span className="flex-shrink-0 w-9 h-9 rounded-full bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center text-xs font-mono text-[var(--muted)] group-hover:border-[var(--accent)] group-hover:text-[var(--accent)] transition-colors">
                    {TYPE_ICONS[ch.type] || (ch.order < 9 ? `0${ch.order + 1}` : ch.order + 1)}
                  </span>

                  <span className="flex-1 text-[var(--muted)] group-hover:text-[var(--foreground)] transition-colors text-sm sm:text-base">
                    {ch.title}
                  </span>

                  {/* Arrow */}
                  <span className="flex-shrink-0 text-[var(--muted)] opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 text-xs">
                    →
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ))}

        {/* Footer */}
        <footer className="no-print">
          <div className="hero-line mb-8" />
          <p className="text-center text-sm text-[var(--muted)]">
            式波 · 北宇治吹奏部同人
          </p>
          <p className="text-center text-xs text-[var(--muted)] mt-2 opacity-50">
            Hibike! Euphonium Fan Fiction
          </p>
        </footer>
      </main>
    </div>
  );
}
