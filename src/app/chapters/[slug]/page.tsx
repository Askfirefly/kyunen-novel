import { notFound } from "next/navigation";
import Link from "next/link";
import { getChapterBySlug, getAdjacentChapters } from "@/lib/chapters";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import ReadingProgress from "@/components/ReadingProgress";
import BackToTop from "@/components/BackToTop";

export const dynamic = "force-dynamic";

function MarkdownContent({ content }: { content: string }) {
  const parts = content.split(/(^:::(?:center)?\n[\s\S]*?\n:::$)/gm);

  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith(":::center")) {
          const inner = part.replace(/^:::center\n/, "").replace(/\n:::$/, "");
          return (
            <div key={i} className="center-block">
              {inner}
            </div>
          );
        }
        return (
          <div key={i} className="prose">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {part}
            </ReactMarkdown>
          </div>
        );
      })}
    </>
  );
}

export default async function ChapterPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getChapterBySlug(slug);
  if (!data) notFound();

  const { prev, next } = await getAdjacentChapters(slug);

  return (
    <div className="min-h-screen">
      <ReadingProgress />

      {/* Top nav bar */}
      <nav className="sticky top-0 z-10 bg-[var(--background)]/80 backdrop-blur-md border-b border-[var(--border)] no-print">
        <div className="max-w-3xl mx-auto px-4 h-12 flex items-center justify-between">
          <Link
            href="/"
            className="text-sm text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
          >
            ← 目录
          </Link>
          <span className="text-sm font-bold truncate max-w-[55%] text-center">
            {data.chapter.title}
          </span>
          <span className="text-xs text-[var(--muted)] hidden sm:block">
            {data.chapter.type === "prologue"
              ? "序章"
              : data.chapter.type === "epilogue"
              ? "终章"
              : data.chapter.type === "special"
              ? "特别篇"
              : ""}
          </span>
        </div>
      </nav>

      {/* Content */}
      <article className="max-w-2xl mx-auto px-4 sm:px-8 py-8 sm:py-12">
        <h1 className="text-2xl sm:text-3xl font-bold text-center mb-10 tracking-wider">
          {data.chapter.title}
        </h1>
        <MarkdownContent content={data.content} />
      </article>

      {/* Chapter navigation */}
      <nav className="max-w-2xl mx-auto px-4 sm:px-8 pb-16 chapter-nav no-print">
        <div className="flex justify-between items-start pt-8 border-t border-[var(--border)] gap-4">
          <div className="flex-1 min-w-0">
            {prev ? (
              <Link
                href={`/chapters/${prev.slug}`}
                className="group block"
              >
                <span className="text-xs text-[var(--muted)]">← 上一章</span>
                <p className="text-sm text-[var(--muted)] group-hover:text-[var(--foreground)] transition-colors mt-0.5 truncate">
                  {prev.title}
                </p>
              </Link>
            ) : (
              <Link
                href="/"
                className="text-sm text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
              >
                ← 返回目录
              </Link>
            )}
          </div>

          <span className="flex-shrink-0 text-xs text-[var(--muted)] pt-1 opacity-0 group-hover:opacity-100">
            |
          </span>

          <div className="flex-1 text-right min-w-0">
            {next ? (
              <Link
                href={`/chapters/${next.slug}`}
                className="group block"
              >
                <span className="text-xs text-[var(--muted)]">下一章 →</span>
                <p className="text-sm text-[var(--muted)] group-hover:text-[var(--foreground)] transition-colors mt-0.5 truncate">
                  {next.title}
                </p>
              </Link>
            ) : (
              <Link
                href="/"
                className="text-sm text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
              >
                返回目录 →
              </Link>
            )}
          </div>
        </div>
      </nav>

      <BackToTop />
    </div>
  );
}
