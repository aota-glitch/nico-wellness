#!/usr/bin/env node
import fs from "node:fs";
import { loadConfig } from "./config.js";
import { createRateLimiter } from "./http.js";
import { WordpressClient } from "./wordpress.js";

async function main() {
  loadDotEnv(".env");
  const config = loadConfig("config.yml");
  const wp = new WordpressClient(config, createRateLimiter(config.runtime?.wp_rate_limit_per_second || 2));

  const profiles = await wp.requestJson("/nico_profile?status=any&per_page=20&context=edit");
  console.log(`Profiles: ${profiles.length}`);
  for (const profile of profiles) {
    console.log(`${profile.id}\t${profile.status}\t${profile.slug}\t${profile.meta?.nico_profile_name || profile.title?.raw || profile.title?.rendered}`);
  }

  const posts = await wp.requestJson("/posts?status=draft&context=edit&per_page=100");
  const targets = posts.filter((post) => Number(post.id) >= 16 && Number(post.id) <= 44);
  const withShortcode = targets.filter((post) => /\[nico_article_profile/.test(post.content?.raw || ""));
  const withOldBlock = targets.filter((post) => /nico-profile-block:start/.test(post.content?.raw || ""));

  console.log(`Target posts: ${targets.length}`);
  console.log(`With shortcode: ${withShortcode.length}`);
  console.log(`With old inline block: ${withOldBlock.length}`);

  const sample = await wp.requestJson("/posts/44?context=edit");
  const rendered = sample.content?.rendered || "";
  const hasNewProfile =
    /この記事の執筆者/.test(rendered) &&
    /この記事の監修者/.test(rendered) &&
    /nico-profile-card/.test(rendered);
  console.log(`Post 44 rendered profile: ${hasNewProfile}`);
  console.log(`Post 44 rendered JSON-LD: ${/application\/ld\+json/.test(sample.content?.rendered || "")}`);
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

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
