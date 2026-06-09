import Link from "next/link";
import { getChapterGroups, getManifest } from "@/lib/chapters";

export const dynamic = "force-dynamic";

export default async function Home() {
  const manifest = await getManifest();
  const groups = await getChapterGroups();

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <header className="text-center px-4 pt-20 pb-12">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-wider mb-4">
          {manifest.title}
        </h1>
        <p className="text-[var(--muted)] text-lg mb-8">{manifest.subtitle}</p>
        <p className="text-[var(--muted)] max-w-md mx-auto leading-relaxed text-sm">
          一个穿越者带着不属于这个世界的记忆走进北宇治吹奏部。
          <br />
          他没有系统，没有金手指，只有一把吉他和一段不想再重演的青春。
        </p>
      </header>

      {/* Chapter list */}
      <main className="max-w-xl mx-auto px-4 pb-24">
        {groups.map((group) => (
          <section key={group.label} className="mb-12">
            <h2 className="text-sm font-bold tracking-widest text-[var(--muted)] uppercase mb-4 px-2">
              {group.label}
            </h2>
            <nav className="space-y-0.5">
              {group.chapters.map((ch) => (
                <Link
                  key={ch.slug}
                  href={`/chapters/${ch.slug}`}
                  className="block px-3 py-2.5 rounded-md hover:bg-[var(--surface)] transition-colors group"
                >
                  <span className="group-hover:text-[var(--foreground)] transition-colors">
                    {ch.title}
                  </span>
                </Link>
              ))}
            </nav>
          </section>
        ))}

        {/* Footer */}
        <footer className="text-center text-sm text-[var(--muted)] mt-16 pt-8 border-t border-[var(--border)]">
          <p>式波 · 北宇治吹奏部同人</p>
        </footer>
      </main>
    </div>
  );
}
