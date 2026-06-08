#!/usr/bin/env node
import fs from "node:fs";
import { loadConfig } from "./config.js";
import { discoverArticleUrls } from "./discovery.js";
import { fetchText, createRateLimiter } from "./http.js";
import { extractPage, replaceImageUrls } from "./html.js";
import { WordpressClient } from "./wordpress.js";

async function main() {
  loadDotEnv(".env");
  const args = parseArgs(process.argv.slice(2));
  const config = loadConfig(args.config || "config.yml");
  const wordpress = new WordpressClient(config, createRateLimiter(config.runtime?.wp_rate_limit_per_second || 2));

  const studioUrls = args.url ? [args.url] : await discoverArticleUrls(config);
  if (!studioUrls.length) throw new Error("No STUDIO article URLs found.");

  const studioPages = [];
  for (const sourceUrl of studioUrls) {
    const html = await fetchText(sourceUrl, { userAgent: config.runtime?.user_agent });
    const page = extractPage(html, sourceUrl);
    studioPages.push({
      sourceUrl,
      page,
      matchKey: titleKey(page.title)
    });
  }

  const wpPosts = args.postId
    ? [await wordpress.requestJson(`/posts/${args.postId}?context=edit`)]
    : await fetchAllDraftPosts(wordpress);

  let success = 0;
  let warning = 0;
  let skipped = 0;

  console.log(`Found ${studioPages.length} STUDIO article(s), ${wpPosts.length} WP draft post(s). dry-run=${args.dryRun ? "yes" : "no"}`);

  for (const post of wpPosts) {
    const match = findStudioMatch(post, studioPages);
    if (!match) {
      skipped += 1;
      console.log(`[skip] post ${post.id}: no STUDIO title match - ${plainTitle(post)}`);
      continue;
    }

    const images = collectImages(match.page);
    if (!images.length) {
      skipped += 1;
      console.log(`[skip] post ${post.id}: no STUDIO images - ${match.sourceUrl}`);
      continue;
    }

    if (args.dryRun) {
      success += 1;
      console.log(`[dry-run] post ${post.id}: ${images.length} image(s), featured=${images[0].src}`);
      continue;
    }

    const uploaded = new Map();
    const warnings = [];
    let featuredMedia = Number(post.featured_media || 0);

    for (const image of images) {
      try {
        const media = await wordpress.getOrUploadMedia(image.src, image.alt || plainTitle(post));
        uploaded.set(image.src, media.sourceUrl);
        if (!featuredMedia && image.src === images[0].src) featuredMedia = media.id;
      } catch (err) {
        warnings.push(`${image.src}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    const content = replaceImageUrls(post.content.raw || "", uploaded);
    const payload = {
      content,
      featured_media: featuredMedia || undefined,
      meta: {
        ...(post.meta || {}),
        _migration_studio_url: match.sourceUrl
      }
    };

    await wordpress.updatePost(post.id, payload, "post");

    if (warnings.length) {
      warning += 1;
      console.log(`[warn] post ${post.id}: uploaded=${uploaded.size}/${images.length}, warnings=${warnings.length}`);
    } else {
      success += 1;
      console.log(`[ok] post ${post.id}: uploaded/reused=${uploaded.size}, featured_media=${featuredMedia}`);
    }
  }

  console.log(`Done: ${success} success, ${warning} warning, ${skipped} skipped`);
}

async function fetchAllDraftPosts(wordpress) {
  const posts = [];
  for (let page = 1; page <= 10; page += 1) {
    const batch = await wordpress.requestJson(`/posts?status=draft&context=edit&per_page=100&page=${page}`);
    posts.push(...batch);
    if (batch.length < 100) break;
  }
  return posts;
}

function findStudioMatch(post, studioPages) {
  const key = titleKey(plainTitle(post));
  return studioPages.find((candidate) => candidate.matchKey === key)
    || studioPages.find((candidate) => candidate.matchKey.includes(key) || key.includes(candidate.matchKey));
}

function collectImages(page) {
  const seen = new Set();
  const images = [];
  for (const image of [
    page.featuredImageUrl ? { src: page.featuredImageUrl, alt: page.title } : null,
    ...page.images
  ].filter(Boolean)) {
    if (!isRemoteImage(image.src) || seen.has(image.src)) continue;
    seen.add(image.src);
    images.push(image);
  }
  return images;
}

function isRemoteImage(src) {
  try {
    const url = new URL(src);
    return ["http:", "https:"].includes(url.protocol) && !url.hostname.includes("nico-wellness-com.check-xserver.jp");
  } catch {
    return false;
  }
}

function plainTitle(post) {
  return post.title?.raw || stripTags(post.title?.rendered || "");
}

function titleKey(value) {
  return stripTags(value)
    .replace(/｜.*$/, "")
    .replace(/\|.*$/, "")
    .replace(/\s+/g, "")
    .replace(/[「」『』【】\[\]（）()・、。,.!！?？:：〜~\-—–]/g, "")
    .toLowerCase();
}

function stripTags(value) {
  return String(value || "").replace(/<[^>]+>/g, "").trim();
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
    else if (arg === "--url") args.url = argv[++i];
    else if (arg === "--post-id") args.postId = Number(argv[++i]);
    else if (arg === "--help" || arg === "-h") {
      console.log("Usage: node src/import-studio-images.js [--config config.yml] [--dry-run] [--url https://nico-wellness.com/article/foo] [--post-id 24]");
      process.exit(0);
    }
  }
  return args;
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
