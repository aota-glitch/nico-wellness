#!/usr/bin/env node
import fs from "node:fs";
import { loadConfig } from "./config.js";
import { createRateLimiter } from "./http.js";
import { WordpressClient } from "./wordpress.js";
import { chooseReviewer, clinic, editorialAuthor, reviewers } from "./profile-data.js";

const markerStart = "<!-- nico-profile-block:start -->";
const markerEnd = "<!-- nico-profile-block:end -->";

async function main() {
  loadDotEnv(".env");
  const args = parseArgs(process.argv.slice(2));
  const config = loadConfig(args.config || "config.yml");
  const wp = new WordpressClient(config, createRateLimiter(config.runtime?.wp_rate_limit_per_second || 2));

  const profilePages = await ensureProfilePages(wp, args.dryRun);
  const posts = await fetchAllDraftPosts(wp);
  const targetPosts = posts.filter((post) => shouldUpdatePost(post));

  console.log(`Found ${targetPosts.length} draft post(s) to profile. dry-run=${args.dryRun ? "yes" : "no"}`);
  let updated = 0;
  for (const post of targetPosts) {
    const category = post._embedded?.["wp:term"]?.[0]?.[0]?.name || "";
    const title = decodeHtml(post.title?.raw || post.title?.rendered || "");
    const reviewer = chooseReviewer({ title, category });
    const content = post.content?.raw || post.content?.rendered || "";
    const nextContent = appendProfileBlock(removeExistingProfileBlock(content), {
      title,
      postUrl: expectedPublicPostUrl(post),
      authorUrl: profilePages.author.url,
      reviewerUrl: profilePages[reviewer.slug]?.url || `${clinic.url}/doctor/`,
      reviewer
    });

    if (!args.dryRun) {
      await wp.requestJson(`/posts/${post.id}`, {
        method: "POST",
        body: JSON.stringify({ content: nextContent })
      });
    }
    updated += 1;
    console.log(`${args.dryRun ? "DRY" : "OK"} post_id=${post.id} reviewer=${reviewer.name} title=${title}`);
  }

  console.log(`Done: ${updated} post(s) ${args.dryRun ? "checked" : "updated"}`);
}

async function ensureProfilePages(wp, dryRun) {
  const profiles = [
    { key: "author", slug: editorialAuthor.slug, title: editorialAuthor.name, content: authorPageContent() },
    ...Object.values(reviewers).map((reviewer) => ({
      key: reviewer.slug,
      slug: reviewer.slug,
      title: `${reviewer.name}｜監修者プロフィール`,
      content: reviewerPageContent(reviewer)
    }))
  ];
  const pages = {};
  for (const profile of profiles) {
    const existing = await wp.requestJson(`/pages?slug=${encodeURIComponent(profile.slug)}&status=any&per_page=1`);
    if (existing?.[0]) {
      pages[profile.key] = { id: existing[0].id, url: publicPageUrl(profile.slug) };
      if (!dryRun) {
        await wp.requestJson(`/pages/${existing[0].id}`, {
          method: "POST",
          body: JSON.stringify({ title: profile.title, content: profile.content, status: "draft", slug: profile.slug })
        });
      }
      continue;
    }
    if (dryRun) {
      pages[profile.key] = { id: 0, url: publicPageUrl(profile.slug) };
      continue;
    }
    const created = await wp.requestJson("/pages", {
      method: "POST",
      body: JSON.stringify({ title: profile.title, content: profile.content, status: "draft", slug: profile.slug })
    });
    pages[profile.key] = { id: created.id, url: publicPageUrl(profile.slug) };
  }
  return pages;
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
  return (id >= 16 && id <= 44) || post.meta?._migration_source_url;
}

function appendProfileBlock(content, { title, postUrl, authorUrl, reviewerUrl, reviewer }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: title,
    mainEntityOfPage: postUrl,
    author: {
      "@type": "Organization",
      name: editorialAuthor.name,
      url: authorUrl
    },
    reviewedBy: {
      "@type": "Person",
      name: reviewer.name,
      jobTitle: reviewer.role,
      url: reviewerUrl,
      alumniOf: {
        "@type": "CollegeOrUniversity",
        name: reviewer.alumni
      },
      affiliation: {
        "@type": ["Dentist", "PlasticSurgery"],
        name: clinic.name,
        url: clinic.url
      },
      memberOf: reviewer.memberOf.map((name) => ({ "@type": "Organization", name }))
    },
    publisher: {
      "@type": ["Dentist", "PlasticSurgery"],
      name: clinic.name,
      url: clinic.url
    }
  };

  return `${content.trim()}

${markerStart}
<section class="nico-article-profile" aria-label="記事の執筆者・監修者">
  <h2>この記事の執筆者・監修者</h2>
  <div class="nico-article-profile__item">
    <h3>執筆者</h3>
    <p><strong><a href="${authorUrl}">${editorialAuthor.name}</a></strong></p>
    <p>${editorialAuthor.description}</p>
  </div>
  <div class="nico-article-profile__item">
    <h3>監修者</h3>
    <p><strong><a href="${reviewerUrl}">${reviewer.name}</a></strong>（${reviewer.role}）</p>
    <p>${reviewer.description}</p>
    <p>出身大学: ${reviewer.alumni}</p>
    <p>所属学会: ${reviewer.memberOf.join("、")}</p>
  </div>
</section>
<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
${markerEnd}`;
}

function removeExistingProfileBlock(content) {
  const start = content.indexOf(markerStart);
  const end = content.indexOf(markerEnd);
  if (start === -1 || end === -1 || end < start) return content;
  return `${content.slice(0, start)}${content.slice(end + markerEnd.length)}`.trim();
}

function authorPageContent() {
  return `<h1>${editorialAuthor.name}</h1>
<p>${editorialAuthor.description}</p>
<p>医療・健康に関わる記事は、各分野を担当する医師または歯科医師が内容を確認したうえで公開します。</p>`;
}

function reviewerPageContent(reviewer) {
  return `<h1>${reviewer.name}</h1>
<p><strong>${reviewer.role}</strong></p>
<p>${reviewer.description}</p>
<h2>出身大学</h2>
<p>${reviewer.alumni}</p>
<h2>所属学会</h2>
<ul>${reviewer.memberOf.map((name) => `<li>${name}</li>`).join("")}</ul>`;
}

function expectedPublicPostUrl(post) {
  return `${clinic.url}/articles/${post.slug}/`;
}

function publicPageUrl(slug) {
  return `${clinic.url}/${slug}/`;
}

function decodeHtml(value) {
  return value
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number.parseInt(code, 10)))
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, "\"")
    .replace(/&#039;/g, "'")
    .replace(/<[^>]+>/g, "");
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
