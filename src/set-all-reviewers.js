#!/usr/bin/env node
import fs from "node:fs";
import { loadConfig } from "./config.js";
import { createRateLimiter } from "./http.js";
import { WordpressClient } from "./wordpress.js";

const reviewerSlug = "doctor-okumura-takahiro";
const authorSlug = "nico-editorial-team";

async function main() {
  loadDotEnv(".env");
  const args = parseArgs(process.argv.slice(2));
  const config = loadConfig(args.config || "config.yml");
  const wp = new WordpressClient(config, createRateLimiter(config.runtime?.wp_rate_limit_per_second || 2));
  const posts = (await fetchAllDraftPosts(wp)).filter((post) => Number(post.id) >= 16 && Number(post.id) <= 44);

  console.log(`Found ${posts.length} post(s). reviewer=${reviewerSlug} dry-run=${args.dryRun ? "yes" : "no"}`);
  for (const post of posts) {
    const content = post.content?.raw || "";
    const nextContent = ensureProfileShortcode(content);
    if (!args.dryRun) {
      await wp.requestJson(`/posts/${post.id}`, {
        method: "POST",
        body: JSON.stringify({ content: nextContent })
      });
    }
    console.log(`${args.dryRun ? "DRY" : "OK"} post_id=${post.id}`);
  }
}

async function fetchAllDraftPosts(wp) {
  const all = [];
  for (let page = 1; page <= 10; page += 1) {
    const posts = await wp.requestJson(`/posts?status=draft&context=edit&per_page=100&page=${page}`);
    all.push(...posts);
    if (posts.length < 100) break;
  }
  return all;
}

function ensureProfileShortcode(content) {
  const shortcode = `[nico_article_profile author="${authorSlug}" reviewer="${reviewerSlug}"]`;
  if (/\[nico_article_profile[^\]]*\]/.test(content)) {
    return content.replace(/\[nico_article_profile[^\]]*\]/g, shortcode);
  }
  return `${content.trim()}\n\n${shortcode}\n`;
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
  }
  return args;
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
