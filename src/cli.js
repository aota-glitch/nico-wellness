#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { loadConfig } from "./config.js";
import { discoverArticleUrls } from "./discovery.js";
import { fetchText, createRateLimiter } from "./http.js";
import { extractPage, replaceImageUrls } from "./html.js";
import { inferCategory } from "./categorizer.js";
import { createOutputWriter } from "./logger.js";
import { WordpressClient } from "./wordpress.js";

async function main() {
  loadDotEnv(".env");
  const args = parseArgs(process.argv.slice(2));
  const config = loadConfig(args.config || "config.yml");
  const outputDir = path.resolve(config.runtime?.output_dir || "output");
  const writer = createOutputWriter(outputDir);
  const rateLimit = createRateLimiter(config.runtime?.wp_rate_limit_per_second || 2);
  const wordpress = args.dryRun ? null : new WordpressClient(config, rateLimit);

  const urls = args.url ? [args.url] : await discoverArticleUrls(config);
  if (!urls.length) {
    throw new Error("No /article URLs found. Add source.pages to config.yml and retry.");
  }

  console.log(`Found ${urls.length} article URL(s). dry-run=${args.dryRun ? "yes" : "no"}`);

  let success = 0;
  let warning = 0;
  let error = 0;

  for (let i = 0; i < urls.length; i += 1) {
    const sourceUrl = urls[i];
    process.stdout.write(`[${i + 1}/${urls.length}] Processing ${new URL(sourceUrl).pathname} ... `);
    try {
      const result = await processPage(sourceUrl, config, wordpress, args);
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

async function processPage(sourceUrl, config, wordpress, args) {
  const html = await fetchText(sourceUrl, { userAgent: config.runtime?.user_agent });
  const page = extractPage(html, sourceUrl);
  const category = inferCategory(page, config.mapping.categories);
  const slug = slugFromUrl(sourceUrl);

  if (args.dryRun) {
    return {
      sourceUrl,
      status: "OK",
      title: page.title,
      category,
      imageCount: page.images.length,
      featuredImageUrl: page.featuredImageUrl,
      headings: page.headings,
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
  let featuredMedia = 0;
  const imageWarnings = [];

  if (config.mapping.image_handling === "download_upload") {
    for (const image of page.images) {
      try {
        const media = await wordpress.uploadMedia(image.src, image.alt);
        uploadedImages.set(image.src, media.sourceUrl);
        if (!featuredMedia && image.src === page.featuredImageUrl) featuredMedia = media.id;
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        imageWarnings.push(`${image.src}: ${message}`);
      }
    }

    if (!featuredMedia && page.featuredImageUrl) {
      try {
        const media = await wordpress.uploadMedia(page.featuredImageUrl, page.title);
        uploadedImages.set(page.featuredImageUrl, media.sourceUrl);
        featuredMedia = media.id;
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        imageWarnings.push(`${page.featuredImageUrl}: ${message}`);
      }
    }
  }

  const categoryId = await wordpress.ensureCategory(category);
  const content = replaceImageUrls(page.contentHtml, uploadedImages);
  const created = await wordpress.createPost({
    title: page.title,
    content,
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

function buildWarnResult(sourceUrl, category, message) {
  return { sourceUrl, status: "WARN", category, message };
}

function slugFromUrl(sourceUrl) {
  const url = new URL(sourceUrl);
  const parts = url.pathname.split("/").filter(Boolean);
  return parts.at(-1) || "article";
}

function parseArgs(argv) {
  const args = { dryRun: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--dry-run") args.dryRun = true;
    else if (arg === "--config") args.config = argv[++i];
    else if (arg === "--url") args.url = argv[++i];
    else if (arg === "--help" || arg === "-h") {
      console.log("Usage: npm run migrate -- [--config config.yml] [--dry-run] [--url https://example.com/article/foo]");
      process.exit(0);
    }
  }
  return args;
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
