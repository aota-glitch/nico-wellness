#!/usr/bin/env node
import fs from "node:fs";
import { loadConfig } from "./config.js";
import { createRateLimiter } from "./http.js";
import { WordpressClient } from "./wordpress.js";

const siteUrl = "https://nico-wellness.com";
const fallbackImages = {
  "お知らせ": "https://storage.googleapis.com/studio-design-asset-files/projects/6kq9kxeDWp/s-1600x800_v-fms_webp_4127a2f5-7aad-4a73-b79a-03e3fe8dc71e.png",
  "むし歯": "https://storage.stock.studio.design/optimized/l08dyI7o10Pd8Q3F0UJpz.webp",
  "歯列矯正": "https://storage.googleapis.com/studio-design-asset-files/projects/6kq9kxeDWp/s-2250x1500_v-frms_webp_1954d4ad-ad3e-435b-8f9c-ef9959933d05.png",
  "小児矯正": "https://storage.googleapis.com/studio-design-asset-files/projects/6kq9kxeDWp/s-360x180_webp_7cb3c031-8065-4e80-8cfc-c153360b5c64.png",
  "美容外科": "https://storage.googleapis.com/production-os-assets/assets/ee9480e8-4f3d-431a-b062-71b6fc8ebffc"
};
const heroImage = "https://storage.googleapis.com/studio-design-asset-files/projects/6kq9kxeDWp/s-2250x1500_v-frms_webp_1954d4ad-ad3e-435b-8f9c-ef9959933d05.png";
const categories = ["お知らせ", "むし歯", "歯列矯正", "小児矯正", "美容外科"];

async function main() {
  loadDotEnv(".env");
  const args = parseArgs(process.argv.slice(2));
  const config = loadConfig(args.config || "config.yml");
  const wp = new WordpressClient(config, createRateLimiter(config.runtime?.wp_rate_limit_per_second || 2));

  const posts = (await fetchAllDraftPosts(wp))
    .filter((post) => Number(post.id) >= 16 && Number(post.id) <= 44)
    .sort((a, b) => Number(a.id) - Number(b.id));

  const content = buildArticleIndex(posts);
  const existing = await wp.requestJson("/pages?slug=article&status=any&per_page=1&context=edit");
  const payload = {
    title: "記事一覧",
    slug: "article",
    status: "draft",
    content
  };

  if (args.dryRun) {
    console.log(`DRY article index: ${posts.length} post(s), existing_page=${existing?.[0]?.id || "none"}`);
    return;
  }

  const page = existing?.[0]
    ? await wp.requestJson(`/pages/${existing[0].id}`, { method: "POST", body: JSON.stringify(payload) })
    : await wp.requestJson("/pages", { method: "POST", body: JSON.stringify(payload) });

  console.log(`OK page_id=${page.id} slug=${page.slug} status=${page.status}`);
}

async function fetchAllDraftPosts(wp) {
  const all = [];
  for (let page = 1; page <= 10; page += 1) {
    const posts = await wp.requestJson(`/posts?status=draft&context=edit&per_page=100&page=${page}&_embed=wp:featuredmedia,wp:term`);
    all.push(...posts);
    if (posts.length < 100) break;
  }
  return all;
}

function buildArticleIndex(posts) {
  const cards = posts.map((post) => {
    const title = decodeHtml(post.title?.raw || post.title?.rendered || "");
    const category = post._embedded?.["wp:term"]?.[0]?.[0]?.name || "お知らせ";
    const image = post._embedded?.["wp:featuredmedia"]?.[0]?.source_url || fallbackImages[category] || fallbackImages["美容外科"];
    const excerpt = excerptFromContent(post.content?.raw || post.excerpt?.raw || "");
    const reviewer = reviewerFromContent(post.content?.raw || "");
    const href = `${siteUrl}/articles/${post.slug}/`;
    return `<article class="nico-article-card" data-category="${escapeAttr(category)}">
      <a class="nico-article-card__image" href="${href}" aria-label="${escapeAttr(title)}">
        <img src="${escapeAttr(image)}" alt="">
      </a>
      <div class="nico-article-card__body">
        <h2><a href="${href}">${escapeHtml(title)}</a></h2>
        <p>${escapeHtml(excerpt)}</p>
        <div class="nico-article-card__meta">
          <span class="nico-article-card__doctor">${escapeHtml(reviewer)}（Okumura Takahiro）</span>
        </div>
        <span class="nico-article-card__tag">${escapeHtml(category)}</span>
      </div>
    </article>`;
  }).join("\n");

  const filters = ["すべて", ...categories].map((category, index) => {
    const filter = index === 0 ? "all" : category;
    return `<button class="nico-article-filter${index === 0 ? " is-active" : ""}" type="button" data-filter="${escapeAttr(filter)}">${escapeHtml(category)}</button>`;
  }).join("\n");

  const blogJsonLd = {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: "nico wellness デンタルクリニック広尾 歯科コラム・お知らせ",
    url: `${siteUrl}/article/`,
    description: "広尾・恵比寿のnico wellness デンタルクリニック広尾のコラム・お知らせ一覧ページです。",
    publisher: {
      "@type": ["Dentist", "PlasticSurgery"],
      name: "nico wellness デンタルクリニック広尾",
      url: siteUrl
    }
  };

  return `<style>
.nico-article-index{--nico-mint:#9bc5c5;--nico-brown:#a68b73;--nico-ink:#332f2c;--nico-paper:#f7f6f4;--nico-muted:#6f6861;color:var(--nico-ink);font-family:"Noto Sans JP",system-ui,sans-serif}
.nico-article-hero{min-height:360px;background:linear-gradient(90deg,rgba(31,45,41,.58),rgba(31,45,41,.12)),url("${heroImage}") center/cover no-repeat;display:flex;align-items:center;margin:calc(var(--swl-pad_container,0px) * -1) calc(var(--swl-pad_container,0px) * -1) 68px;padding:88px max(28px,calc((100vw - 980px)/2))}
.nico-article-hero h1{color:#fff;font-family:"Noto Serif JP",serif;font-size:clamp(40px,5vw,68px);font-weight:400;letter-spacing:.06em;text-shadow:0 2px 16px rgba(0,0,0,.26);margin:0}
.nico-article-inner{max-width:980px;margin:0 auto}
.nico-article-filters{display:flex;flex-wrap:wrap;gap:12px;justify-content:center;margin:0 0 34px}
.nico-article-filter{border:0;border-radius:8px;background:#f3f3f3;color:#4d4741;padding:10px 17px;font-size:14px;line-height:1;cursor:pointer;transition:background .2s ease,color .2s ease}
.nico-article-filter.is-active{background:var(--nico-mint);color:#fff}
.nico-article-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:42px 36px}
.nico-article-card{display:flex;flex-direction:column;gap:15px}
.nico-article-card[hidden]{display:none}
.nico-article-card__image{display:block;aspect-ratio:1.92/1;overflow:hidden;border-radius:8px;background:#ece8e2}
.nico-article-card__image img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .35s ease}
.nico-article-card__image:hover img{transform:scale(1.035)}
.nico-article-card h2{font-size:20px;line-height:1.5;margin:0 0 10px;font-weight:700;letter-spacing:0}
.nico-article-card h2 a{color:inherit;text-decoration:none}
.nico-article-card p{font-size:14px;line-height:1.85;color:var(--nico-muted);margin:0 0 12px}
.nico-article-card__meta{font-size:13px;color:#6c6660;margin:0 0 10px}
.nico-article-card__doctor:before{content:"";display:inline-block;width:16px;height:16px;border-radius:50%;background:linear-gradient(135deg,var(--nico-mint),#496b6b);vertical-align:-3px;margin-right:8px}
.nico-article-card__tag{display:inline-flex;width:max-content;border-radius:7px;background:#f2f2f2;color:#514b46;font-size:12px;padding:6px 10px}
.nico-access{margin:104px auto 0;padding:0 0 44px}
.nico-access h2{text-align:center;font-family:"Noto Serif JP",serif;font-size:clamp(34px,4vw,50px);font-weight:400;margin:0 0 8px;letter-spacing:.08em}
.nico-access__sub{text-align:center;letter-spacing:.24em;font-size:13px;margin:0 0 28px;color:#6d6760}
.nico-access__grid{display:grid;grid-template-columns:1fr 1fr;gap:44px;align-items:start}
.nico-access table{width:100%;border-collapse:collapse;font-size:14px}
.nico-access th,.nico-access td{border-bottom:1px solid #ddd8d1;padding:12px 10px;text-align:center;font-weight:400}
.nico-access th:first-child,.nico-access td:first-child{text-align:left;color:#6a625b}
.nico-access__buttons{display:flex;gap:14px;margin:26px 0 18px}
.nico-access__button{flex:1;text-align:center;border-radius:999px;padding:14px 18px;color:#fff;text-decoration:none;font-weight:700;font-size:14px}
.nico-access__button--line{background:var(--nico-brown)}
.nico-access__button--web{background:var(--nico-mint)}
.nico-access__tel{text-align:center;font-size:32px;font-weight:700;color:#4c4640}
.nico-access__map{border-radius:8px;overflow:hidden;background:#eee;min-height:220px}
.nico-access__map iframe{width:100%;height:260px;border:0;display:block}
.nico-access__address{font-size:14px;line-height:1.9;color:#5e5852;margin-top:18px}
@media (max-width:760px){.nico-article-hero{min-height:230px;margin-bottom:38px;padding:56px 24px}.nico-article-grid,.nico-access__grid{grid-template-columns:1fr}.nico-article-card h2{font-size:18px}.nico-access__buttons{flex-direction:column}.nico-access__tel{font-size:26px}}
</style>
<div class="nico-article-index">
  <section class="nico-article-hero"><h1>記事一覧</h1></section>
  <div class="nico-article-inner">
    <nav class="nico-article-filters" aria-label="記事カテゴリ">
      ${filters}
    </nav>
    <div class="nico-article-grid">
      ${cards}
    </div>
    ${accessSection()}
  </div>
</div>
<script>
(() => {
  const buttons = document.querySelectorAll(".nico-article-filter");
  const cards = document.querySelectorAll(".nico-article-card");
  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter;
      buttons.forEach((item) => item.classList.toggle("is-active", item === button));
      cards.forEach((card) => {
        card.hidden = filter !== "all" && card.dataset.category !== filter;
      });
    });
  });
})();
</script>
<script type="application/ld+json">${JSON.stringify(blogJsonLd)}</script>`;
}

function accessSection() {
  return `<section class="nico-access" aria-label="診療時間・アクセス">
  <h2>診療時間・アクセス</h2>
  <p class="nico-access__sub">ACCESS</p>
  <div class="nico-access__grid">
    <div>
      <table>
        <thead><tr><th>診療時間</th><th>月</th><th>火</th><th>水</th><th>木</th><th>金</th><th>土</th><th>日</th></tr></thead>
        <tbody>
          <tr><td>9:00 - 13:00</td><td>●</td><td>●</td><td>●</td><td>×</td><td>●</td><td>●</td><td>×</td></tr>
          <tr><td>14:30 - 18:30</td><td>●</td><td>●</td><td>●</td><td>×</td><td>●</td><td>●</td><td>×</td></tr>
        </tbody>
      </table>
      <p>休診日｜木・日・祝日</p>
      <div class="nico-access__buttons">
        <a class="nico-access__button nico-access__button--line" href="https://line.me/" rel="noopener">LINEで医師に相談する</a>
        <a class="nico-access__button nico-access__button--web" href="${siteUrl}/contact/">WEBから予約する</a>
      </div>
      <div class="nico-access__tel">03-5422-8241</div>
    </div>
    <div>
      <div class="nico-access__map">
        <iframe loading="lazy" src="https://www.google.com/maps?q=%E6%9D%B1%E4%BA%AC%E9%83%BD%E6%B8%8B%E8%B0%B7%E5%8C%BA%E6%81%B5%E6%AF%94%E5%AF%BF2%E4%B8%81%E7%9B%AE36-13&output=embed"></iframe>
      </div>
      <p class="nico-access__address">〒150-0013<br>東京都渋谷区恵比寿2丁目36-13 広尾MTRビル 1F<br>JR山手線 恵比寿駅 徒歩12分<br>東京メトロ日比谷線 広尾駅 徒歩7分</p>
    </div>
  </div>
</section>`;
}

function excerptFromContent(content) {
  const withoutProfile = content.replace(/<!-- nico-profile-block:start -->[\s\S]*?<!-- nico-profile-block:end -->/g, "");
  return decodeHtml(withoutProfile.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()).slice(0, 96);
}

function reviewerFromContent(content) {
  const shortcodeSlug = content.match(/\[nico_article_profile[^\]]*reviewer="([^"]+)"/)?.[1];
  if (shortcodeSlug) return reviewerNameFromSlug(shortcodeSlug);
  return content.match(/監修者[\s\S]*?<strong><a [^>]+>(.*?)<\/a><\/strong>/)?.[1] || "奥村 高広";
}

function reviewerNameFromSlug(slug) {
  return {
    "doctor-okumura-takahiro": "奥村 高広",
    "doctor-sato-taisei": "佐藤 大晟",
    "doctor-okano-shuichiro": "岡野 修一郎",
    "doctor-inoue-keisuke": "井上 敬介"
  }[slug] || "奥村 高広";
}

function decodeHtml(value) {
  return value
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number.parseInt(code, 10)))
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, "\"")
    .replace(/&#039;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/<[^>]+>/g, "");
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escapeAttr(value) {
  return escapeHtml(value).replace(/'/g, "&#039;");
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
