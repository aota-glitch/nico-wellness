#!/usr/bin/env node
import fs from "node:fs";
import fsp from "node:fs/promises";
import { loadConfig } from "../src/config.js";
import { createRateLimiter } from "../src/http.js";
import { WordpressClient } from "../src/wordpress.js";

loadDotEnv(".env");

const dryRun = process.argv.includes("--dry-run");
const excludeIds = new Set([18]);
const config = loadConfig("config.yml");
const wp = new WordpressClient(config, createRateLimiter(config.runtime?.wp_rate_limit_per_second || 2));
const posts = await fetchAllPosts(wp);
const targets = posts.filter((post) => post.status !== "publish" && !excludeIds.has(Number(post.id)));
const backup = targets.map((post) => ({
  id: post.id,
  slug: post.slug,
  status: post.status,
  title: post.title?.raw || post.title?.rendered || ""
}));

await fsp.mkdir("output", { recursive: true });

for (const post of targets) {
  if (!dryRun) {
    await wp.updatePost(post.id, { status: "publish" }, "post");
  }
  console.log(`${dryRun ? "DRY" : "OK"} publish post_id=${post.id} slug=${post.slug}`);
}

if (!dryRun && backup.length) {
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backupPath = `output/publish-status-backup-${stamp}.json`;
  await fsp.writeFile(backupPath, JSON.stringify(backup, null, 2));
  console.log(`Backup: ${backupPath}`);
}

console.log(`Done: ${targets.length} post(s) ${dryRun ? "would publish" : "published"}`);

async function fetchAllPosts(wp) {
  const all = [];
  for (let page = 1; page <= 20; page += 1) {
    const posts = await wp.requestJson(`/posts?status=any&context=edit&per_page=100&page=${page}`);
    all.push(...posts);
    if (posts.length < 100) break;
  }
  return all.sort((a, b) => Number(a.id) - Number(b.id));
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
