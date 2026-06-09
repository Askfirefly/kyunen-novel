import fs from "fs";
import path from "path";

/**
 * One-off script: migrate existing markdown chapters → Supabase.
 *
 * Usage:
 *   npx tsx scripts/migrate.ts
 *
 * Prerequisites:
 *   - NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local
 *   - chapters table created in Supabase
 */

const { createClient } = require("@supabase/supabase-js");

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;

// Load service_role key from temp file (or env var)
let SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const keyFile = path.join(__dirname, "..", ".migrate_key");
if (!SUPABASE_KEY && fs.existsSync(keyFile)) {
  SUPABASE_KEY = fs.readFileSync(keyFile, "utf-8").trim();
}
if (!SUPABASE_KEY) {
  SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
}

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error("Missing SUPABASE_URL or SUPABASE_KEY");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const CONTENT_DIR = path.join(__dirname, "..", "content", "chapters");
const MANIFEST_PATH = path.join(__dirname, "..", "content", "manifest.json");

async function migrate() {
  // Read manifest
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf-8"));

  console.log(`Found ${manifest.chapters.length} chapters in manifest`);

  for (const ch of manifest.chapters) {
    const filePath = path.join(CONTENT_DIR, ch.file);
    if (!fs.existsSync(filePath)) {
      console.warn(`  SKIP ${ch.file} — file not found`);
      continue;
    }

    const rawMd = fs.readFileSync(filePath, "utf-8");
    // Strip frontmatter
    const body = rawMd.replace(/^---[\s\S]*?---\n*/, "").trim();

    const { error } = await supabase.from("chapters").upsert(
      {
        slug: ch.slug,
        title: ch.title,
        content: body,
        type: ch.type,
        order: ch.order,
      },
      { onConflict: "slug" }
    );

    if (error) {
      console.error(`  ERROR ${ch.slug}: ${error.message}`);
    } else {
      console.log(`  OK    ${ch.slug} (${body.length} chars)`);
    }
  }

  console.log("\nMigration complete.");
}

migrate().catch(console.error);
