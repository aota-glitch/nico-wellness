import test from "node:test";
import assert from "node:assert/strict";
import { extractPage } from "../src/html.js";
import { inferCategory } from "../src/categorizer.js";

test("extractPage pulls title, main content, images, headings, and meta", () => {
  const page = extractPage(`
    <html>
      <head>
        <title>title tag</title>
        <meta name="description" content="説明です">
        <meta property="og:image" content="/og.jpg">
      </head>
      <body>
        <main class="studio"><h1>記事タイトル</h1><h2>見出し</h2><p style="x">本文</p><img src="/a.jpg" alt="画像"></main>
      </body>
    </html>
  `, "https://example.com/article/sample");

  assert.equal(page.title, "記事タイトル");
  assert.equal(page.excerpt, "説明です");
  assert.equal(page.images[0].src, "https://example.com/a.jpg");
  assert.equal(page.featuredImageUrl, "https://example.com/og.jpg");
  assert.deepEqual(page.headings, [{ level: "h2", text: "見出し" }]);
  assert.match(page.contentHtml, /<p>本文<\/p>/);
  assert.doesNotMatch(page.contentHtml, /class=|style=/);
});

test("inferCategory chooses from the five allowed categories", () => {
  const category = inferCategory({
    title: "小児矯正の開始時期",
    excerpt: "",
    headings: [],
    contentHtml: "成長期の子どもの矯正について"
  }, ["お知らせ", "むし歯", "歯列矯正", "小児矯正", "美容外科"]);

  assert.equal(category, "小児矯正");
});
