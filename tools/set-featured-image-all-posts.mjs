#!/usr/bin/env node
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { loadConfig } from "../src/config.js";
import { createRateLimiter } from "../src/http.js";
import { WordpressClient } from "../src/wordpress.js";

const imageUrl = process.argv.find((arg) => arg.startsWith("http://") || arg.startsWith("https://"));
const dryRun = process.argv.includes("--dry-run");

if (!imageUrl) {
  console.error("Usage: set-featured-image-all-posts.mjs <image-url> [--dry-run]");
  process.exit(1);
}

loadDotEnv(".env");

const config = loadConfig("config.yml");
const wp = new WordpressClient(config, createRateLimiter(config.runtime?.wp_rate_limit_per_second || 2));
const media = await findMediaByUrl(wp, imageUrl);

if (!media?.id) {
  throw new Error(`Media not found for URL: ${imageUrl}`);
}

const posts = await fetchAllPosts(wp);
const targets = posts.filter((post) => Number(post.featured_media || 0) !== Number(media.id));
const backup = targets.map((post) => ({
  id: post.id,
  slug: post.slug,
  status: post.status,
  title: post.title?.raw || post.title?.rendered || "",
  featured_media: post.featured_media || 0
}));

console.log(`Media: ${media.id} ${media.source_url}`);
console.log(`${dryRun ? "DRY" : "UPDATE"} ${targets.length}/${posts.length} post(s)`);

for (const post of targets) {
  if (!dryRun) {
    await wp.updatePost(post.id, { featured_media: media.id }, "post");
  }
  console.log(`${dryRun ? "DRY" : "OK"} post_id=${post.id} slug=${post.slug} from=${post.featured_media || 0} to=${media.id}`);
}

if (!dryRun && backup.length) {
  await fsp.mkdir("output", { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backupPath = `output/featured-image-backup-${stamp}.json`;
  await fsp.writeFile(backupPath, JSON.stringify({ media, posts: backup }, null, 2));
  console.log(`Backup: ${backupPath}`);
}

async function findMediaByUrl(wp, url) {
  const target = normalizeSourceUrl(url);
  const filename = path.basename(new URL(url).pathname);
  const basename = path.basename(filename, path.extname(filename));
  const candidates = await wp.requestJson(`/media?search=${encodeURIComponent(basename)}&per_page=100`);
  const exact = Array.isArray(candidates)
    ? candidates.find((item) => normalizeSourceUrl(item.source_url) === target)
    : null;
  if (exact) return exact;

  const byFile = Array.isArray(candidates)
    ? candidates.find((item) => path.basename(new URL(item.source_url).pathname) === filename)
    : null;
  return byFile || null;
}

async function fetchAllPosts(wp) {
  const all = [];
  for (let page = 1; page <= 20; page += 1) {
    const posts = await wp.requestJson(`/posts?status=any&context=edit&per_page=100&page=${page}`);
    all.push(...posts);
    if (posts.length < 100) break;
  }
  return all.sort((a, b) => Number(a.id) - Number(b.id));
}

function normalizeSourceUrl(value) {
  return String(value).replace(/^https?:\/\//, "").replace(/\/$/, "");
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
