#!/usr/bin/env node
import fs from "node:fs";
import { loadConfig } from "../src/config.js";
import { createRateLimiter } from "../src/http.js";
import { WordpressClient } from "../src/wordpress.js";

loadDotEnv(".env");

const config = loadConfig("config.yml");
const wp = new WordpressClient(config, createRateLimiter(config.runtime?.wp_rate_limit_per_second || 2));
const posts = await fetchAllPosts(wp);

console.log(`Found ${posts.length} post(s).`);

for (const post of posts) {
  const content = post.content?.raw || "";
  const numberedH2 = findNumberedH2(content);
  const reviewerChecks = findReviewerCheckText(content);
  const docComments = findGoogleDocCommentArtifacts(content);

  if (!numberedH2.length && !reviewerChecks.length && !docComments.length) continue;

  console.log(`\n# ${post.id} [${post.status}] ${decodeHtml(post.title?.raw || post.title?.rendered || "")}`);
  if (post.slug) console.log(`slug: ${post.slug}`);
  for (const item of numberedH2) console.log(`h2: ${item}`);
  for (const item of reviewerChecks) console.log(`review-check: ${item}`);
  for (const item of docComments) console.log(`doc-comment: ${item}`);
}

function findGoogleDocCommentArtifacts(content) {
  const results = [];
  const commentLinks = content.match(/<a\b[^>]*docs\.google\.com\/document\/d\/[^>]*#cmnt[^>]*>\[[a-z]\]<\/a>/gi) || [];
  if (commentLinks.length) results.push(`${commentLinks.length} inline comment marker(s) like [a]`);

  const commentBlocks = content.match(/<div>\s*<p><a\b[^>]*#cmnt_ref[\s\S]*?<\/div>/gi) || [];
  for (const block of commentBlocks) {
    const text = stripTags(block).trim().replace(/\s+/g, " ");
    results.push(text.slice(0, 180));
  }

  return results;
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

function findNumberedH2(content) {
  const results = [];
  const h2Regex = /<h2\b[^>]*>([\s\S]*?)<\/h2>/gi;
  let match;
  while ((match = h2Regex.exec(content))) {
    const text = stripTags(match[1]).trim();
    if (/^\d+\s*[.．、:：)]?\s*/.test(text)) results.push(text);
  }
  return results;
}

function findReviewerCheckText(content) {
  const results = [];
  const paragraphs = content.match(/<p\b[^>]*>[\s\S]*?<\/p>/gi) || [];
  for (const paragraph of paragraphs) {
    const text = stripTags(paragraph).trim();
    if (!text) continue;
    if (/(監修医|監修者|医師).{0,20}(チェック|確認|監修済|修正|指摘)|チェック.{0,20}(監修医|監修者|医師)/.test(text)) {
      results.push(text);
    }
  }
  return results;
}

function stripTags(value) {
  return decodeHtml(value.replace(/<[^>]+>/g, ""));
}

function decodeHtml(value) {
  return value
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'");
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
