#!/usr/bin/env node
import fs from "node:fs";
import { loadConfig } from "./config.js";
import { createRateLimiter } from "./http.js";
import { WordpressClient } from "./wordpress.js";
import { chooseReviewer, editorialAuthor, reviewers } from "./profile-data.js";

const markerStart = "<!-- nico-profile-block:start -->";
const markerEnd = "<!-- nico-profile-block:end -->";
const profileEndpoint = "/nico_profile";

async function main() {
  loadDotEnv(".env");
  const args = parseArgs(process.argv.slice(2));
  const config = loadConfig(args.config || "config.yml");
  const wp = new WordpressClient(config, createRateLimiter(config.runtime?.wp_rate_limit_per_second || 2));

  const profileMap = await ensureProfiles(wp, args.dryRun);
  const posts = (await fetchAllDraftPosts(wp)).filter(shouldUpdatePost);

  console.log(`Found ${posts.length} draft post(s) to convert. dry-run=${args.dryRun ? "yes" : "no"}`);
  for (const post of posts) {
    const category = post._embedded?.["wp:term"]?.[0]?.[0]?.name || "";
    const title = decodeHtml(post.title?.raw || post.title?.rendered || "");
    const reviewer = chooseReviewer({ title, category });
    const content = post.content?.raw || "";
    const cleanContent = removeExistingProfileBlock(content);
    const shortcode = `[nico_article_profile author="${editorialAuthor.slug}" reviewer="${reviewer.slug}"]`;
    const nextContent = `${cleanContent.trim()}\n\n${shortcode}\n`;

    if (!args.dryRun) {
      await wp.requestJson(`/posts/${post.id}`, {
        method: "POST",
        body: JSON.stringify({ content: nextContent })
      });
    }

    console.log(`${args.dryRun ? "DRY" : "OK"} post_id=${post.id} reviewer=${reviewer.slug} title=${title}`);
  }

  console.log(`Profiles ready: ${Object.keys(profileMap).join(", ")}`);
}

async function ensureProfiles(wp, dryRun) {
  const profiles = [
    {
      slug: editorialAuthor.slug,
      title: editorialAuthor.name,
      content: `<p>${editorialAuthor.description}</p>`,
      meta: {
        nico_profile_kind: "author",
        nico_profile_name: editorialAuthor.name,
        nico_profile_role: "編集部",
        nico_profile_description: editorialAuthor.description,
        nico_profile_alumni: "",
        nico_profile_memberships: "",
        nico_profile_schema_type: "Organization"
      }
    },
    ...Object.values(reviewers).map((reviewer) => ({
      slug: reviewer.slug,
      title: reviewer.name,
      content: reviewerContent(reviewer),
      meta: {
        nico_profile_kind: "reviewer",
        nico_profile_name: reviewer.name,
        nico_profile_role: reviewer.role,
        nico_profile_description: reviewer.description,
        nico_profile_alumni: reviewer.alumni,
        nico_profile_memberships: reviewer.memberOf.join("\n"),
        nico_profile_schema_type: "Person"
      }
    }))
  ];

  const map = {};
  for (const profile of profiles) {
    const existing = await wp.requestJson(`${profileEndpoint}?slug=${encodeURIComponent(profile.slug)}&status=any&per_page=1&context=edit`);
    if (existing?.[0]) {
      map[profile.slug] = existing[0].id;
      if (!dryRun) {
        await wp.requestJson(`${profileEndpoint}/${existing[0].id}`, {
          method: "POST",
          body: JSON.stringify({
            title: profile.title,
            content: profile.content,
            slug: profile.slug,
            status: "draft",
            meta: profile.meta
          })
        });
      }
      continue;
    }

    if (dryRun) {
      map[profile.slug] = 0;
      continue;
    }

    const created = await wp.requestJson(profileEndpoint, {
      method: "POST",
      body: JSON.stringify({
        title: profile.title,
        content: profile.content,
        slug: profile.slug,
        status: "draft",
        meta: profile.meta
      })
    });
    map[profile.slug] = created.id;
  }
  return map;
}

async function fetchAllDraftPosts(wp) {
  const all = [];
  for (let page = 1; page <= 10; page += 1) {
    const posts = await wp.requestJson(`/posts?status=draft&context=edit&per_page=100&page=${page}&_embed=wp:term`);
    all.push(...posts);
    if (posts.length < 100) break;
  }
  return all;
}

function shouldUpdatePost(post) {
  const id = Number(post.id);
  return id >= 16 && id <= 44;
}

function reviewerContent(reviewer) {
  return `<p>${reviewer.description}</p>
<h2>担当領域</h2>
<p>${profileFocusText(reviewer.slug)}</p>
<h2>出身大学</h2>
<p>${reviewer.alumni}</p>
<h2>所属学会</h2>
<ul>${reviewer.memberOf.map((name) => `<li>${name}</li>`).join("")}</ul>`;
}

function profileFocusText(slug) {
  return {
    "doctor-okumura-takahiro": "ワイヤー矯正、歯列矯正、噛み合わせ、治療選択に関する情報監修。",
    "doctor-sato-taisei": "形成外科、美容外科、自然な美しさを重視した美容医療に関する情報監修。",
    "doctor-okano-shuichiro": "アライナー矯正、マウスピース矯正、成人矯正に関する情報監修。",
    "doctor-inoue-keisuke": "小児の予防的矯正（ORT矯正）、小児口腔発達、舌小帯ケア、母乳育児支援に関する情報監修。"
  }[slug] || "";
}

function removeExistingProfileBlock(content) {
  const withoutBlock = content.replace(new RegExp(`${escapeRegExp(markerStart)}[\\s\\S]*?${escapeRegExp(markerEnd)}`, "g"), "");
  return withoutBlock.replace(/\[nico_article_profile[^\]]*\]/g, "").trim();
}

function decodeHtml(value) {
  return value
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number.parseInt(code, 10)))
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, "\"")
    .replace(/&#039;/g, "'")
    .replace(/<[^>]+>/g, "");
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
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
