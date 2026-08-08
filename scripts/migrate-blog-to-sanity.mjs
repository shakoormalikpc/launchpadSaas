/**
 * One-off migration: import the hardcoded blog posts from `src/data/blog.ts`
 * into the Sanity Content Lake so the CMS-backed blog (`/blog-cms`) renders the
 * same content that currently lives at `/blog`.
 *
 * What it does, per post:
 *   • Uploads the hero image (and any inline images) from `public/images/...`
 *     as Sanity image assets (Sanity dedupes by content hash, so re-runs don't
 *     pile up duplicate assets).
 *   • Converts the `BlogBlock[]` body into Portable Text:
 *       heading   → block (style "h2")
 *       paragraph → block (style "normal"), with URLs turned into link marks
 *       image     → image block (uploaded asset + alt)
 *       video     → custom `youtube` block ({ videoId, title, label })
 *   • Writes a `post` document with a deterministic `_id` (`blog-<slug>`) via
 *     createOrReplace, so the migration is idempotent.
 *
 * The `post` document shape matches the read queries in `src/lib/sanity.ts`:
 *   title, slug.current, publishedAt, excerpt, mainImage, body.
 *
 * Requires a Sanity token with write (Editor) access — reads are public but
 * asset uploads and document writes are not. Create one at
 * https://www.sanity.io/manage → project → API → Tokens (Editor).
 *
 * Run (never commit the token):
 *   SANITY_API_TOKEN="sk..." node scripts/migrate-blog-to-sanity.mjs
 *
 * Optional:
 *   DRY_RUN=1   Parse + transform + report, but write nothing to Sanity.
 *
 * Project id / dataset are read from `.env` (VITE_SANITY_PROJECT_ID /
 * VITE_SANITY_DATASET), or their own env vars if set.
 */

import { createClient } from "@sanity/client";
import { build } from "esbuild";
import { createReadStream } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import os from "node:os";
import { writeFile, unlink } from "node:fs/promises";
import { randomUUID } from "node:crypto";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

/**
 * Minimal `.env` reader (no dependency on dotenv). Later files override earlier
 * ones; existing `process.env` values always win.
 *
 * @param {string[]} files - Env file paths to read, in increasing priority.
 * @returns {Promise<void>} Resolves once values are merged into process.env.
 */
async function loadEnv(files) {
  for (const file of files) {
    let text;
    try {
      text = await readFile(file, "utf8");
    } catch {
      continue; // File may not exist — that's fine.
    }
    for (const rawLine of text.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const eq = line.indexOf("=");
      if (eq === -1) continue;
      const key = line.slice(0, eq).trim();
      let value = line.slice(eq + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (process.env[key] === undefined) process.env[key] = value;
    }
  }
}

/**
 * Bundles and imports `src/data/blog.ts` (resolving the `@` alias) so this
 * plain-Node script can read the authored posts without a TS toolchain.
 *
 * @returns {Promise<{ BLOG_POSTS: any[] }>} The blog data module exports.
 */
async function loadBlogData() {
  const result = await build({
    entryPoints: [path.join(ROOT, "src/data/blog.ts")],
    bundle: true,
    format: "esm",
    platform: "node",
    write: false,
    logLevel: "silent",
    alias: { "@": path.join(ROOT, "src") },
  });
  const code = result.outputFiles[0].text;
  const tmp = path.join(os.tmpdir(), `blog-data-${randomUUID()}.mjs`);
  await writeFile(tmp, code, "utf8");
  try {
    return await import(pathToFileURL(tmp).href);
  } finally {
    await unlink(tmp).catch(() => {});
  }
}

/** Short random key for Portable Text array members. */
const key = () => randomUUID().replace(/-/g, "").slice(0, 12);

/**
 * Splits a paragraph string into Portable Text spans, converting URLs (both
 * `https?://…` and the bare `www.LaunchPadFinancialLiteracy.com` token) into
 * link marks — mirroring the auto-linkify behavior of the hardcoded blog.
 *
 * @param {string} text - The paragraph text.
 * @returns {{ children: any[], markDefs: any[] }} Spans and their link defs.
 */
function textToSpans(text) {
  const pattern = /(https?:\/\/[^\s)]+|www\.LaunchPadFinancialLiteracy\.com)/gi;
  const children = [];
  const markDefs = [];
  let last = 0;
  let match;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) {
      children.push({ _type: "span", _key: key(), text: text.slice(last, match.index), marks: [] });
    }
    const raw = match[0];
    const href = raw.startsWith("http") ? raw : `https://${raw}`;
    const markKey = key();
    markDefs.push({ _type: "link", _key: markKey, href });
    children.push({ _type: "span", _key: key(), text: raw, marks: [markKey] });
    last = match.index + raw.length;
  }
  if (last < text.length) {
    children.push({ _type: "span", _key: key(), text: text.slice(last), marks: [] });
  }
  if (children.length === 0) {
    children.push({ _type: "span", _key: key(), text: "", marks: [] });
  }
  return { children, markDefs };
}

/**
 * Uploads a `public/`-relative image (e.g. "/images/foo.webp") to Sanity and
 * returns an image field referencing the asset.
 *
 * @param {import('@sanity/client').SanityClient} client - Sanity write client.
 * @param {string} src - Root-relative image path from the post data.
 * @param {string} alt - Alt text to store on the image field.
 * @param {Map<string,string>} cache - src → assetId cache for the run.
 * @returns {Promise<object|null>} A Sanity image field, or null if not found.
 */
async function uploadImage(client, src, alt, cache) {
  const abs = path.join(ROOT, "public", src.replace(/^\//, ""));
  let assetId = cache.get(src);
  if (!assetId) {
    const filename = path.basename(abs);
    const asset = await client.assets.upload("image", createReadStream(abs), { filename });
    assetId = asset._id;
    cache.set(src, assetId);
  }
  return {
    _type: "image",
    asset: { _type: "reference", _ref: assetId },
    alt: alt ?? "",
  };
}

/**
 * Converts a post's `BlogBlock[]` content into a Portable Text body array,
 * uploading images as it goes.
 *
 * @param {import('@sanity/client').SanityClient} client - Sanity write client.
 * @param {any[]} content - The post's content blocks.
 * @param {Map<string,string>} cache - Shared image-upload cache.
 * @param {boolean} dryRun - When true, skip uploads and emit placeholder refs.
 * @returns {Promise<any[]>} The Portable Text body.
 */
async function contentToPortableText(client, content, cache, dryRun) {
  const body = [];
  for (const block of content) {
    if (block.type === "heading") {
      const { children, markDefs } = textToSpans(block.text);
      body.push({ _type: "block", _key: key(), style: "h2", markDefs, children });
    } else if (block.type === "paragraph") {
      const { children, markDefs } = textToSpans(block.text);
      body.push({ _type: "block", _key: key(), style: "normal", markDefs, children });
    } else if (block.type === "image") {
      if (dryRun) {
        body.push({ _type: "image", _key: key(), asset: { _type: "reference", _ref: `image-DRYRUN` }, alt: block.alt });
      } else {
        const img = await uploadImage(client, block.src, block.alt, cache);
        body.push({ ...img, _key: key() });
      }
    } else if (block.type === "video") {
      body.push({
        _type: "youtube",
        _key: key(),
        videoId: block.youTubeId,
        title: block.title,
        ...(block.label ? { label: block.label } : {}),
      });
    }
  }
  return body;
}

/**
 * Entry point: loads config + data and migrates every post into Sanity.
 *
 * @returns {Promise<void>}
 */
async function main() {
  await loadEnv([path.join(ROOT, ".env"), path.join(ROOT, ".env.local")]);

  const projectId = process.env.SANITY_PROJECT_ID || process.env.VITE_SANITY_PROJECT_ID;
  const dataset = process.env.SANITY_DATASET || process.env.VITE_SANITY_DATASET || "production";
  const token = process.env.SANITY_API_TOKEN || process.env.SANITY_WRITE_TOKEN;
  const dryRun = process.env.DRY_RUN === "1" || process.env.DRY_RUN === "true";

  if (!projectId) {
    console.error("✖ Missing VITE_SANITY_PROJECT_ID (or SANITY_PROJECT_ID).");
    process.exit(1);
  }
  if (!token && !dryRun) {
    console.error(
      "✖ Missing SANITY_API_TOKEN. Create an Editor token at\n" +
        "  https://www.sanity.io/manage → project → API → Tokens, then run:\n" +
        '  SANITY_API_TOKEN="sk..." node scripts/migrate-blog-to-sanity.mjs\n' +
        "  (or DRY_RUN=1 to preview without writing).",
    );
    process.exit(1);
  }

  const client = createClient({
    projectId,
    dataset,
    apiVersion: "2026-08-08",
    token,
    useCdn: false,
  });

  const { BLOG_POSTS } = await loadBlogData();
  console.log(
    `${dryRun ? "[DRY RUN] " : ""}Migrating ${BLOG_POSTS.length} post(s) → project ${projectId}/${dataset}\n`,
  );

  const cache = new Map();
  for (const post of BLOG_POSTS) {
    const _id = `blog-${post.slug}`;
    const mainImage = dryRun
      ? { _type: "image", asset: { _type: "reference", _ref: "image-DRYRUN" }, alt: post.heroImageAlt }
      : await uploadImage(client, post.heroImage, post.heroImageAlt, cache);
    const body = await contentToPortableText(client, post.content, cache, dryRun);

    const doc = {
      _id,
      _type: "post",
      title: post.metaTitle,
      slug: { _type: "slug", current: post.slug },
      publishedAt: new Date(`${post.datePublished}T12:00:00Z`).toISOString(),
      excerpt: post.excerpt,
      mainImage,
      body,
    };

    if (dryRun) {
      console.log(`  • ${post.slug} — ${body.length} blocks (not written)`);
    } else {
      await client.createOrReplace(doc);
      console.log(`  ✓ ${_id} — ${body.length} blocks, hero + inline images uploaded`);
    }
  }

  console.log(`\n${dryRun ? "[DRY RUN] done — no writes made." : "Done. Content is live in Sanity."}`);
}

main().catch((err) => {
  console.error("\n✖ Migration failed:", err?.message || err);
  process.exit(1);
});
