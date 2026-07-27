"""Extract chapters from novel .docx → JSON for Supabase sync."""
import re
import json
import os
import sys
import argparse
from pathlib import Path
from docx import Document

DOCX_PATH = os.environ.get("NOVEL_DOCX", r"C:\Users\Administrator\Desktop\本尊操刀版本.docx")
OUTPUT_JSON = Path(__file__).resolve().parent.parent / "sync-data.json"

CHAPTER_RE = re.compile(r"^第[一二三四五六七八九十百千\d]+章")
PROLOGUE_RE = re.compile(r"^序章")
EPILOGUE_RE = re.compile(r"^终章")
SPECIAL_RE = re.compile(r"^特别篇[一二三四五六七八九十]?")

CHINESE_NUMS = {
    "一": 1, "二": 2, "三": 3, "四": 4, "五": 5,
    "六": 6, "七": 7, "八": 8, "九": 9, "十": 10,
    "十一": 11, "十二": 12, "十三": 13, "十四": 14, "十五": 15,
    "十六": 16, "十七": 17, "十八": 18, "十九": 19, "二十": 20,
    "二十一": 21, "二十二": 22, "二十三": 23, "二十四": 24, "二十五": 25,
    "二十六": 26, "二十七": 27, "二十八": 28, "二十九": 29, "三十": 30,
    "三十一": 31, "三十二": 32, "三十三": 33, "三十四": 34, "三十五": 35,
    "三十六": 36, "三十七": 37, "三十八": 38, "三十九": 39, "四十": 40,
}


def is_heading(para):
    text = para.text.strip()
    if not text or len(text) > 50:
        return False
    runs = [r for r in para.runs if r.text.strip()]
    return all(r.bold for r in runs) if runs else False


def classify_heading(text):
    if PROLOGUE_RE.match(text):
        return "prologue", "xu-zhang"
    if EPILOGUE_RE.match(text):
        return "epilogue", "zhong-zhang"
    if SPECIAL_RE.match(text):
        return "special", f"special-{_extract_num(text):02d}"
    if CHAPTER_RE.match(text):
        return "chapter", f"chapter-{_extract_num(text):02d}"
    return None


def _extract_num(text):
    m = re.search(r"[一二三四五六七八九十]+", text)
    if m:
        return CHINESE_NUMS.get(m.group(), 0)
    if "特别篇" in text:
        return 1
    m = re.search(r"\d+", text)
    return int(m.group()) if m else 0


def format_para(para):
    if not para.runs:
        return ""
    parts = []
    for r in para.runs:
        if not r.text:
            continue
        t = r.text
        if r.bold:
            t = f"**{t}**"
        parts.append(t)
    result = "".join(parts).rstrip()
    if para.alignment == 1 and result:
        return f":::center\n{result}\n:::"
    return result


def extract(docx_path: str) -> dict:
    print(f"Reading: {docx_path}")
    doc = Document(docx_path)
    paragraphs = list(doc.paragraphs)

    toplevel = []
    for i, p in enumerate(paragraphs):
        text = p.text.strip()
        if text and is_heading(p):
            info = classify_heading(text)
            if info:
                toplevel.append((i, text, info[0], info[1]))

    book_title = paragraphs[0].text.strip() if paragraphs else "无题"
    subtitle = paragraphs[1].text.strip() if len(paragraphs) > 1 else ""

    chapters = []
    for idx, (start_i, title, ctype, slug) in enumerate(toplevel):
        end_i = toplevel[idx + 1][0] if idx + 1 < len(toplevel) else len(paragraphs)

        lines = []
        for pi in range(start_i + 1, end_i):
            p = paragraphs[pi]
            text = p.text.strip()
            if not text:
                lines.append("")
                continue
            formatted = format_para(p)
            if formatted:
                lines.append(formatted)

        content = "\n\n".join(lines)
        content = re.sub(r"\n{4,}", "\n\n\n", content)

        chapters.append({
            "title": title,
            "slug": slug,
            "order": idx,
            "type": ctype,
            "content": content,
        })
        print(f"  [{idx:02d}] {title}  →  {slug}  ({len(content)} chars)")

    manifest = {
        "title": book_title,
        "subtitle": subtitle,
        "totalChapters": len(chapters),
        "chapters": chapters,
    }
    print(f"\nTotal: {len(chapters)} chapters")
    return manifest


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description="Extract novel .docx to JSON")
    ap.add_argument("--docx", default=DOCX_PATH, help="Path to .docx")
    ap.add_argument("--out", default=str(OUTPUT_JSON), help="Output JSON path")
    args = ap.parse_args()

    manifest = extract(args.docx)

    out_path = Path(args.out)
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
    print(f"Written → {out_path}")
