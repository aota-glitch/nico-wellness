#!/usr/bin/env node
import fs from "node:fs";
import fsp from "node:fs/promises";
import { loadConfig } from "../src/config.js";
import { createRateLimiter } from "../src/http.js";
import { WordpressClient } from "../src/wordpress.js";

loadDotEnv(".env");

const dryRun = process.argv.includes("--dry-run");
const config = loadConfig("config.yml");
const wp = new WordpressClient(config, createRateLimiter(config.runtime?.wp_rate_limit_per_second || 2));
const posts = await fetchAllPosts(wp);
const backup = [];
let changed = 0;

await fsp.mkdir("output", { recursive: true });

for (const post of posts) {
  const content = post.content?.raw || "";
  const next = cleanupCommentArtifacts(applyReviewerEdits(post.slug, content));
  if (next === content) continue;

  changed += 1;
  backup.push({
    id: post.id,
    slug: post.slug,
    status: post.status,
    title: post.title?.raw || post.title?.rendered || "",
    content
  });

  if (!dryRun) {
    await wp.updatePost(post.id, { content: next }, "post");
  }

  console.log(`${dryRun ? "DRY" : "OK"} post_id=${post.id} slug=${post.slug}`);
}

if (!dryRun && backup.length) {
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backupPath = `output/reviewer-comment-backup-${stamp}.json`;
  await fsp.writeFile(backupPath, JSON.stringify(backup, null, 2));
  console.log(`Backup: ${backupPath}`);
}

console.log(`Done: ${changed} post(s) ${dryRun ? "would change" : "changed"}`);

function applyReviewerEdits(slug, input) {
  let s = input;

  if (slug === "orthodontics-regret") {
    s = replaceAll(s, "イメージが難しい場合は、3Dシミュレーションなどを活用して治療後の歯並び・噛み合わせの予測を見せてもらい、自分の期待と一致しているかを確認できると良いでしょう。", "イメージが難しい場合は、治療後の歯並び・噛み合わせの予測を確認し、自分の期待と一致しているかを確認できると良いでしょう。");
  }

  if (slug === "orthodontics-cost") {
    s = replaceAll(s, "60〜130万円", "60〜100万円");
    s = replaceFirst(s, "1〜3年", "1年〜2年半");
    s = replaceAll(s, "外から見えにくい、技術要件が高い", "外から見えにくい、高度な技術が必要");
    s = replaceAll(s, "精密検査を含むカウンセリング", "簡易的な検査を含むカウンセリング");
    s = replaceAll(s, "3,000〜5万円程度", "1万円程度");
  }

  if (slug === "orthodontics-duration") {
    s = replaceFirst(s, "1〜3年", "1年〜2年半");
    s = replaceAll(s, "CT・セファロ分析", "CTやセファログラムなどのレントゲン検査");
  }

  if (slug === "orthodontics-price-comparison") {
    s = replaceFirst(s, "1〜3年", "1年〜2年半");
  }

  if (slug === "wire-orthodontics-cost") {
    s = replaceAll(s, "裏側矯正（フルリンガル）", "裏側矯正（フルリンガル）");
    s = replaceAll(s, "値段は130〜150万円", "値段は130〜150万円");
    s = replaceAll(s, "値段は130〜150万円で", "値段は130〜150万円で");
  }

  if (slug === "wire-orthodontics-duration") {
    s = replaceAll(s, "歯の動きが遅い人の特徴と、期間が長引くNGな行動", "期間をなるべく短くするためにできること");
    s = replaceAll(s, "患者さん側の行動で期間が長引くケース", "治療期間を短くするために患者さんができること");
    s = replaceAll(s, "口腔ケアが不十分でむし歯・歯周病が発生する 矯正中にむし歯や歯周病が進行すると、治療を中断して対応する必要があります。中断期間はそのまま矯正期間の延長に直結します。", "口腔内を清潔に保つ 矯正中にむし歯や歯周病が進行すると、治療を中断して対応する必要があります。毎日の歯磨きや定期的なメンテナンスで口腔内を清潔に保つことが、治療期間の延長を防ぐ重要なポイントです。");
    s = replaceAll(s, "予約の間隔が空きすぎる", "決められた日にきちんと来院する");
    s = replaceAll(s, "自己判断でゴムかけをサボる", "担当医の指示をきちんと守る");
  }

  if (slug === "wire-orthodontics-pain") {
    s = replaceAll(s, "ワイヤーの力で歯に圧力がかかると", "矯正装置により歯に力がかかると");
    s = replaceAll(s, "反対側に新しい骨が形成されます。", "反対に元々歯が生えていた場所には新しい骨が形成されます。");
    s = replaceAll(s, "歯の移動に伴って歯根が一時的に露出したり、", "");
    s = replaceAll(s, "歯にかかる力で歯髄（神経）が刺激されたりすることが原因です。", "歯にかかる力で歯髄（神経）が敏感になることが原因です。");
    s = replaceAll(s, "イブプロフェンやロキソプロフェン", "ロキソニンやボルタレン");
    s = replaceAll(s, "調整後の痛みが強いときは、", "どうしても痛みが我慢できない場合は、");
    s = replaceAll(s, "nicoでは装置装着時・調整時にワイヤーの端を丁寧に処理し、", "nicoでは装置装着時・調整時にワイヤーの端を丁寧に処理したり、ワイヤーの先端に樹脂のキャップを使用したりして、");
  }

  if (slug === "wire-orthodontics-appearance") {
    s = replaceAll(s, "変色しやすい", "目立ちにくいが、やや変色しやすい");
    s = replaceAll(s, "<p>セラミックブラケット</p>", "<p>ジルコニアブラケット</p>");
    s = replaceAll(s, "<p>＋5〜15万円</p>", "<p>＋10〜20万円</p>");
    s = replaceAll(s, "<p>変色しにくい、やや大きい</p>", "<p>変色しにくいが、欠けやすいことがある</p>");
    s = s.replace(/<tr>\s*<td[^>]*>\s*<p>ジルコニア\/サファイア[\s\S]*?<\/tr>/, "");
    s = replaceAll(s, "セラミックやジルコニア、サファイアなどの素材", "プラスチックやジルコニアなどの素材");
    s = replaceAll(s, "特にセラミックブラケット", "特にプラスチックブラケット");
    s = replaceAll(s, "ワイヤーが銀色のままだと「線」が見えてしまいます。", "ワイヤーが銀色のままだと、見た目が気になるという方がいらっしゃいます。");
    s = replaceAll(s, "定期的な交換が必要です。", "その点には注意が必要です。");
  }

  if (slug === "wire-orthodontics-flow") {
    s = replaceAll(s, "事前治療の内容", "矯正前の口腔内の状態");
    s = replaceAll(s, "硬い食べ物や粘着性のあるもの（キャラメル、餅など）はブラケットが外れる原因になります。", "硬い食べ物や粘着性のあるもの（キャラメル、餅など）はブラケットが外れる原因になることが多いので、矯正中は控えていただくと良いでしょう。");
  }

  if (slug === "wire-orthodontics-mechanism") {
    s = replaceAll(s, "人体の精巧な「骨の代謝システム」", "人体の「骨の代謝システム」");
    s = replaceAll(s, "ワイヤー矯正では対応可能です。", "ワイヤー矯正では対応可能なこともあります。");
    s = replaceAll(s, "「歯体移動」が求められます。", "「歯体移動（力をかけて動かす平行移動）」が求められます。");
    s = replaceAll(s, "治療計画の精緻化", "治療計画の最適化");
  }

  if (slug === "wire-orthodontics-nightguard") {
    s = replaceAll(s, "メタルブラケット（セラミックより脱落しにくい）", "脱離しにくい材質や形状のブラケット");
  }

  if (slug === "mouthpiece-orthodontics-tokyo") {
    s = replaceAll(s, "口腔内スキャナーやCTなどの精密検査を行っているか", "口腔内スキャナーやCTなどの精密検査を行う環境が整っているか");
  }

  if (slug === "mouthpiece-orthodontics-failure") {
    s = replaceAll(s, "歯の回転や垂直的な動きが必要な症例", "歯の回転や垂直的な問題が大きな症例（特に噛み合わせが深い症例）");
    s = replaceAll(s, "リファインメント（修正）を行えるかどうか", "状況に合わせた適切な対応を行えるかどうか");
  }

  return s;
}

function cleanupCommentArtifacts(input) {
  return input
    .replace(/<div>\s*<p><a\b[^>]*docs\.google\.com\/document\/d\/[^>]*#cmnt_ref[\s\S]*?<\/div>/gi, "")
    .replace(/<a\b[^>]*docs\.google\.com\/document\/d\/[^>]*#cmnt[^>]*>\[[a-z]\]<\/a>/gi, "")
    .replace(/<p>\s*<\/p>/g, "")
    .replace(/\n{3,}/g, "\n\n");
}

function replaceAll(value, find, replacement) {
  return value.split(find).join(replacement);
}

function replaceFirst(value, find, replacement) {
  return value.replace(find, replacement);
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
