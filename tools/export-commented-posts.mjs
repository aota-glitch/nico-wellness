#!/usr/bin/env node
import fs from "node:fs";
import fsp from "node:fs/promises";
import { loadConfig } from "../src/config.js";
import { createRateLimiter } from "../src/http.js";
import { WordpressClient } from "../src/wordpress.js";

loadDotEnv(".env");

const config = loadConfig("config.yml");
const wp = new WordpressClient(config, createRateLimiter(config.runtime?.wp_rate_limit_per_second || 2));
const posts = await fetchAllPosts(wp);
const targets = posts.filter((post) => hasCommentArtifacts(post.content?.raw || ""));

await fsp.mkdir("output/commented-posts", { recursive: true });

for (const post of targets) {
  const filename = `output/commented-posts/${post.id}-${post.slug}.html`;
  await fsp.writeFile(filename, post.content?.raw || "");
  console.log(`${post.id}\t${post.status}\t${post.slug}\t${filename}`);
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

function hasCommentArtifacts(content) {
  return /docs\.google\.com\/document\/d\/[^>]*#cmnt|#cmnt_ref|>\[[a-z]\]<\/a>/.test(content);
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
