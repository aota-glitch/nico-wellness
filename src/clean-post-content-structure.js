#!/usr/bin/env node
import fs from "node:fs";
import { loadConfig } from "./config.js";
import { createRateLimiter } from "./http.js";
import { WordpressClient } from "./wordpress.js";

async function main() {
  loadDotEnv(".env");
  const args = parseArgs(process.argv.slice(2));
  const config = loadConfig(args.config || "config.yml");
  const wp = new WordpressClient(config, createRateLimiter(config.runtime?.wp_rate_limit_per_second || 2));
  const posts = (await fetchAllDraftPosts(wp)).filter((post) => Number(post.id) >= 16 && Number(post.id) <= 44);

  let changed = 0;
  for (const post of posts) {
    const content = post.content?.raw || "";
    const next = removeLeadingH1(content);
    if (next === content) continue;
    changed += 1;
    if (!args.dryRun) {
      await wp.requestJson(`/posts/${post.id}`, {
        method: "POST",
        body: JSON.stringify({ content: next })
      });
    }
    console.log(`${args.dryRun ? "DRY" : "OK"} post_id=${post.id} removed leading h1`);
  }

  console.log(`Done: ${changed} post(s) ${args.dryRun ? "would change" : "changed"}`);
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

function removeLeadingH1(content) {
  return content.replace(/^\s*<h1\b[^>]*>[\s\S]*?<\/h1>\s*/i, "");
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
