#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { loadConfig } from "./config.js";
import { inferCategory } from "./categorizer.js";
import { createOutputWriter } from "./logger.js";
import { createRateLimiter } from "./http.js";
import { WordpressClient } from "./wordpress.js";
import { applyUploadedImages, docIdFromUrl, fetchGoogleDoc } from "./google-docs.js";

async function main() {
  loadDotEnv(".env");
  const args = parseArgs(process.argv.slice(2));
  const config = loadConfig(args.config || "config.yml");
  const urls = fs.readFileSync(args.input || "google-docs.txt", "utf8")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const outputDir = path.resolve(config.runtime?.output_dir || "output");
  const writer = createOutputWriter(outputDir);
  const wordpress = args.dryRun ? null : new WordpressClient(config, createRateLimiter(config.runtime?.wp_rate_limit_per_second || 2));

  let success = 0;
  let warning = 0;
  let error = 0;

  console.log(`Found ${urls.length} Google Doc URL(s). dry-run=${args.dryRun ? "yes" : "no"}`);
  for (let i = 0; i < urls.length; i += 1) {
    const sourceUrl = urls[i];
    process.stdout.write(`[${i + 1}/${urls.length}] Processing ${docIdFromUrl(sourceUrl)} ... `);
    try {
      const result = await processDoc(sourceUrl, config, wordpress, args);
      writer.addResult(result);
      if (result.status === "WARN") warning += 1;
      else success += 1;
      console.log(`${result.status} (${result.message})`);
    } catch (err) {
      error += 1;
      const message = err instanceof Error ? err.message : String(err);
      writer.addError({ sourceUrl, message });
      writer.addResult({ sourceUrl, status: "ERROR", message });
      console.log(`ERROR (${message})`);
    } finally {
      writer.flush();
    }
  }

  console.log(`Done: ${success} success, ${warning} warning, ${error} error`);
}

async function processDoc(sourceUrl, config, wordpress, args) {
  const page = await fetchGoogleDoc(sourceUrl);
  const category = inferCategory(page, config.mapping.categories);
  const slug = page.expectedSlug || `doc-${docIdFromUrl(sourceUrl).toLowerCase()}`;

  if (args.dryRun) {
    return {
      sourceUrl,
      status: "OK",
      title: page.title,
      category,
      imageCount: page.images.length,
      message: "dry-run extracted"
    };
  }

  const existing = await wordpress.findExistingBySlug(slug, config.mapping.post_type);
  if (existing) {
    return {
      sourceUrl,
      status: "WARN",
      wpId: existing.id,
      wpLink: existing.link,
      category,
      message: `existing slug skipped: ${slug}`
    };
  }

  const uploadedImages = new Map();
  const imageWarnings = [];
  let featuredMedia = 0;

  for (const image of page.images) {
    try {
      const media = await wordpress.uploadMedia(image.src, image.alt || page.title);
      uploadedImages.set(image.src, media.sourceUrl);
      if (!featuredMedia) featuredMedia = media.id;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      imageWarnings.push(`${image.src}: ${message}`);
    }
  }

  const categoryId = await wordpress.ensureCategory(category);
  const created = await wordpress.createPost({
    title: page.title,
    content: applyUploadedImages(page, uploadedImages),
    excerpt: page.excerpt,
    status: config.mapping.default_status || "draft",
    author: config.mapping.default_author_id || 1,
    slug,
    categories: [categoryId],
    featured_media: featuredMedia || undefined,
    meta: {
      _migration_source_url: sourceUrl
    }
  }, config.mapping.post_type);

  return {
    sourceUrl,
    status: imageWarnings.length ? "WARN" : "OK",
    wpId: created.id,
    wpLink: created.link,
    category,
    message: imageWarnings.length ? `post_id: ${created.id}; image warnings: ${imageWarnings.length}` : `post_id: ${created.id}`
  };
}

function loadDotEnv(envPath) {
  if (!fs.existsSync(envPath)) return;
  const text = fs.readFileSync(envPath, "utf8");
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const separator = trimmed.indexOf("=");
    if (separator === -1) continue;
    const key = trimmed.slice(0, separator).trim();
    const value = trimmed.slice(separator + 1).trim().replace(/^["']|["']$/g, "");
    if (key && process.env[key] === undefined) process.env[key] = value;
  }
}

function parseArgs(argv) {
  const args = { dryRun: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--dry-run") args.dryRun = true;
    else if (arg === "--config") args.config = argv[++i];
    else if (arg === "--input") args.input = argv[++i];
    else if (arg === "--help" || arg === "-h") {
      console.log("Usage: node src/import-google-docs.js [--config config.yml] [--input google-docs.txt] [--dry-run]");
      process.exit(0);
    }
  }
  return args;
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
