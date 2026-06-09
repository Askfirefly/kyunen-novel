import { notFound } from "next/navigation";
import Link from "next/link";
import { getChapterBySlug, getAdjacentChapters, getManifest } from "@/lib/chapters";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export async function generateStaticParams() {
  const manifest = getManifest();
  return manifest.chapters.map((ch) => ({ slug: ch.slug }));
}

/** Custom markdown renderer for center-aligned :::center blocks */
function MarkdownContent({ content }: { content: string }) {
  // Strip frontmatter
  const body = content.replace(/^---[\s\S]*?---\n*/, "");

  // Split on :::center blocks
  const parts = body.split(/(^:::(?:center)?\n[\s\S]*?\n:::$)/gm);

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
  const data = getChapterBySlug(slug);
  if (!data) notFound();

  const { prev, next } = getAdjacentChapters(slug);

  return (
    <div className="min-h-screen">
      {/* Top nav bar */}
      <nav className="sticky top-0 z-10 bg-[var(--background)]/80 backdrop-blur border-b border-[var(--border)]">
        <div className="max-w-3xl mx-auto px-4 h-12 flex items-center justify-between">
          <Link
            href="/"
            className="text-sm text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
          >
            目录
          </Link>
          <span className="text-sm font-bold truncate max-w-[60%]">
            {data.chapter.title}
          </span>
          <div className="w-12" /> {/* spacer for centering */}
        </div>
      </nav>

      {/* Content */}
      <article className="max-w-2xl mx-auto px-4 sm:px-8 py-8">
        <MarkdownContent content={data.content} />
      </article>

      {/* Chapter navigation */}
      <nav className="max-w-2xl mx-auto px-4 sm:px-8 pb-16 chapter-nav">
        <div className="flex justify-between items-start pt-8 border-t border-[var(--border)]">
          <div className="flex-1">
            {prev ? (
              <Link
                href={`/chapters/${prev.slug}`}
                className="group block"
              >
                <span className="text-xs text-[var(--muted)]">上一章</span>
                <p className="text-sm group-hover:text-[var(--foreground)] transition-colors mt-0.5">
                  {prev.title}
                </p>
              </Link>
            ) : (
              <Link href="/" className="text-sm text-[var(--muted)] hover:text-[var(--foreground)]">
                返回目录
              </Link>
            )}
          </div>
          <div className="flex-1 text-right">
            {next ? (
              <Link
                href={`/chapters/${next.slug}`}
                className="group block"
              >
                <span className="text-xs text-[var(--muted)]">下一章</span>
                <p className="text-sm group-hover:text-[var(--foreground)] transition-colors mt-0.5">
                  {next.title}
                </p>
              </Link>
            ) : (
              <Link href="/" className="text-sm text-[var(--muted)] hover:text-[var(--foreground)]">
                返回目录
              </Link>
            )}
          </div>
        </div>
      </nav>
    </div>
  );
}
