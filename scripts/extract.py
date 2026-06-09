"""Extract chapters from the novel .docx into markdown files + manifest.json."""
import re
import json
import os
import sys
from pathlib import Path

from docx import Document

# ── config ──────────────────────────────────────────────────────────────
DOCX_PATH = os.environ.get(
    "NOVEL_DOCX",
    r"C:\Users\Administrator\Desktop\本尊操刀版本.docx",
)
OUTPUT_DIR = Path(__file__).resolve().parent.parent / "content" / "chapters"
MANIFEST_PATH = Path(__file__).resolve().parent.parent / "content" / "manifest.json"

# ── chapter detection ───────────────────────────────────────────────────
CHAPTER_RE = re.compile(
    r"^第[一二三四五六七八九十百千\d]+章"  # 第X章
)
PROLOGUE_RE = re.compile(r"^序章")
EPILOGUE_RE = re.compile(r"^终章")
SPECIAL_RE = re.compile(r"^特别篇[一二三四五六七八九十]?")

# Sub-section inside special chapters: "一、xxx", "二、xxx" etc.
SUBSECTION_RE = re.compile(r"^[一二三四五六七八九十]+、")

SEPARATOR_RE = re.compile(r"^[＊*]+\s*[＊*]*$")


def is_heading(para):
    """A paragraph is a heading if it's entirely bold and short."""
    text = para.text.strip()
    if not text or len(text) > 50:
        return False
    text_runs = [r for r in para.runs if r.text.strip()]
    if not text_runs:
        return False
    return all(r.bold for r in text_runs)


def classify_heading(text):
    """Return (type, slug_prefix) for a heading, or None."""
    if PROLOGUE_RE.match(text):
        return "prologue", "xu-zhang"
    if EPILOGUE_RE.match(text):
        return "epilogue", "zhong-zhang"
    if SPECIAL_RE.match(text):
        num = _extract_num(text)
        return "special", f"special-{num:02d}"
    if CHAPTER_RE.match(text):
        num = _extract_num(text)
        return "chapter", f"chapter-{num:02d}"
    return None


def _extract_num(text):
    """Extract chapter/special number from heading text."""
    chinese_nums = {
        "一": 1, "二": 2, "三": 3, "四": 4, "五": 5,
        "六": 6, "七": 7, "八": 8, "九": 9, "十": 10,
        "十一": 11, "十二": 12, "十三": 13, "十四": 14, "十五": 15,
    }
    m = re.search(r"[一二三四五六七八九十]+", text)
    if m:
        return chinese_nums.get(m.group(), 0)
    # "特别篇" without a number is the first special
    if "特别篇" in text:
        return 1
    m = re.search(r"\d+", text)
    if m:
        return int(m.group())
    return 0


def format_para(para):
    """Convert a docx paragraph to markdown text."""
    if not para.runs:
        return ""

    is_centered = para.alignment == 1
    parts = []
    for r in para.runs:
        t = r.text
        if not t:
            continue
        if r.bold:
            t = f"**{t}**"
        parts.append(t)

    result = "".join(parts).rstrip()

    if is_centered and result:
        return f":::center\n{result}\n:::"

    return result


def slugify(text):
    """Create a URL-safe slug."""
    return re.sub(r"[^\w\-]", "", text.replace(" ", "-").replace("　", "")).lower()


# ── main extraction ─────────────────────────────────────────────────────
def extract():
    print(f"Reading: {DOCX_PATH}")
    doc = Document(DOCX_PATH)
    paragraphs = list(doc.paragraphs)

    # ── Phase 1: detect top-level chapter boundaries ─────────────────
    toplevel = []  # [(para_index, heading_text, type, slug_prefix)]

    for i, p in enumerate(paragraphs):
        text = p.text.strip()
        if not text:
            continue
        if is_heading(p):
            info = classify_heading(text)
            if info:
                toplevel.append((i, text, info[0], info[1]))

    print(f"Found {len(toplevel)} top-level chapters:")

    # ── Phase 2: build chapter list with content ranges ──────────────
    chapters = []
    for idx, (start_i, title, ctype, slug_prefix) in enumerate(toplevel):
        # Determine end index (start of next chapter, or end of doc)
        if idx + 1 < len(toplevel):
            end_i = toplevel[idx + 1][0]
        else:
            end_i = len(paragraphs)

        # Collect paragraphs for this chapter
        content_lines = []
        subsection_count = 0

        for pi in range(start_i, end_i):
            p = paragraphs[pi]
            text = p.text.strip()

            # Skip the heading itself (first paragraph)
            if pi == start_i:
                continue

            if not text:
                content_lines.append("")
                continue

            # Check for subsection markers within special chapters
            if ctype in ("special",) and is_heading(p) and SUBSECTION_RE.match(text):
                subsection_count += 1
                content_lines.append(f"### {text}")
                continue

            formatted = format_para(p)
            if formatted:
                content_lines.append(formatted)

        # Build frontmatter
        slug = slug_prefix
        order = idx  # 0-based, title page gets -1

        chapters.append({
            "title": title,
            "slug": slug,
            "order": order,
            "type": ctype,
            "file": f"{order:02d}-{slug}.md",
        })

        # Write markdown file
        _write_chapter_md(slug, title, content_lines)

        print(f"  [{order:02d}] {title}  →  {slug}  ({len(content_lines)} lines)")

    # ── Phase 3: handle title page (paragraphs before first chapter) ──
    if toplevel:
        first_chapter_start = toplevel[0][0]
        title_lines = []
        for pi in range(first_chapter_start):
            p = paragraphs[pi]
            text = p.text.strip()
            if not text:
                title_lines.append("")
                continue
            formatted = format_para(p)
            if formatted:
                title_lines.append(formatted)

        # Insert as chapter 0 (order = -1, won't be a separate chapter page)
        # We'll embed title info in manifest instead

    # ── Phase 4: write manifest ──────────────────────────────────────
    # Pull title from the first paragraph
    book_title = paragraphs[0].text.strip() if paragraphs else "无题"
    subtitle = paragraphs[1].text.strip() if len(paragraphs) > 1 else ""

    manifest = {
        "title": book_title,
        "subtitle": subtitle,
        "totalChapters": len(chapters),
        "chapters": chapters,
    }

    MANIFEST_PATH.parent.mkdir(parents=True, exist_ok=True)
    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)

    print(f"\nManifest → {MANIFEST_PATH}")
    print(f"Total: {len(chapters)} chapters")
    return manifest


def _write_chapter_md(slug, title, lines):
    """Write a single chapter as a markdown file."""
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    # Find the file name from the chapter data (or generate one)
    # Actually, let's write via the chapters list
    # This gets called with the right filename

    # Build markdown
    parts = [
        f"---",
        f'title: "{title}"',
        f'slug: "{slug}"',
        f"---",
        f"",
        f"# {title}",
        f"",
    ]
    parts.extend(lines)

    content = "\n".join(parts)

    # We need the file name - but it's set by the caller loop
    # This is a helper; the actual writing happens in extract()
    return content


def _write_chapter_file(filepath, slug, title, lines):
    """Actually write the chapter markdown to disk."""
    header = "\n".join([
        "---",
        f'title: "{title}"',
        f'slug: "{slug}"',
        "---",
        "",
        f"# {title}",
        "",
    ])
    # Separate content paragraphs with blank lines
    body_parts = []
    for line in lines:
        if line.strip():
            body_parts.append(line)
        else:
            body_parts.append("")
    body = "\n\n".join(p for p in body_parts if p) if body_parts else ""

    filepath.parent.mkdir(parents=True, exist_ok=True)
    with open(filepath, "w", encoding="utf-8") as f:
        f.write(header + body)


# ── run ──────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    import argparse

    ap = argparse.ArgumentParser(description="Extract novel .docx to markdown")
    ap.add_argument("--docx", default=DOCX_PATH, help="Path to .docx file")
    ap.add_argument("--out", default=str(OUTPUT_DIR), help="Output directory for markdown")
    args = ap.parse_args()

    DOCX_PATH = args.docx
    OUTPUT_DIR = Path(args.out)

    manifest = extract()

    # Write chapter files (second pass for file naming)
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    for ch in manifest["chapters"]:
        # Re-extract content for this chapter
        doc = Document(DOCX_PATH)
        paragraphs = list(doc.paragraphs)

        # Find chapter boundaries
        all_headings = []
        for i, p in enumerate(paragraphs):
            text = p.text.strip()
            if text and is_heading(p) and classify_heading(text):
                all_headings.append(i)

        # Find this chapter's start
        ch_idx = ch["order"]
        start_i = all_headings[ch_idx] if ch_idx < len(all_headings) else 0
        end_i = all_headings[ch_idx + 1] if ch_idx + 1 < len(all_headings) else len(paragraphs)

        # Collect content
        content_lines = []
        for pi in range(start_i, end_i):
            p = paragraphs[pi]
            text = p.text.strip()

            if pi == start_i:
                continue  # skip heading

            if not text:
                content_lines.append("")
                continue

            # Check for subsection markers
            if ch["type"] in ("special",) and is_heading(p) and SUBSECTION_RE.match(text):
                content_lines.append(f"### {text}")
                continue

            formatted = format_para(p)
            if formatted:
                content_lines.append(formatted)

        filepath = OUTPUT_DIR / ch["file"]
        _write_chapter_file(filepath, ch["slug"], ch["title"], content_lines)

    print(f"\nChapters written to {OUTPUT_DIR}")
    print("Done.")

    # Add extract script to npm scripts suggestion
    print("\n── Add to package.json scripts ──")
    print('  "extract": "python scripts/extract.py"')
