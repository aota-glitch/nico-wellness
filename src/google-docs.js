import path from "node:path";
import { cleanHtml, replaceImageUrls } from "./html.js";

export function docIdFromUrl(url) {
  return new URL(url).pathname.match(/\/document\/d\/([^/]+)/)?.[1] || "";
}

export function exportUrlFromDocUrl(url) {
  const id = docIdFromUrl(url);
  if (!id) throw new Error(`Invalid Google Docs URL: ${url}`);
  return `https://docs.google.com/document/d/${id}/export?format=html`;
}

export async function fetchGoogleDoc(url) {
  const exportUrl = exportUrlFromDocUrl(url);
  const response = await fetch(exportUrl, {
    headers: {
      "user-agent": "NicoWellnessMigrator/0.1",
      accept: "text/html,*/*;q=0.8"
    }
  });
  if (!response.ok) throw new Error(`Google Docs export failed: ${response.status} ${response.statusText}`);
  const html = await response.text();
  const filename = filenameFromDisposition(response.headers.get("content-disposition") || "");
  return parseGoogleDocHtml(html, url, filename);
}

export function parseGoogleDocHtml(html, sourceUrl, filename = "") {
  const rawBody = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i)?.[1] || html;
  const meta = extractSeoMeta(rawBody);
  const bodyWithoutMeta = removeSeoMetaParagraphs(rawBody);
  const contentHtml = normalizeGoogleHtml(cleanHtml(bodyWithoutMeta, sourceUrl));
  const title = meta.title || extractTitle(rawBody, filename, sourceUrl);
  const images = extractImages(contentHtml);

  return {
    sourceUrl,
    title,
    contentHtml,
    images,
    featuredImageUrl: images[0]?.src || "",
    excerpt: meta.description || firstText(contentHtml).slice(0, 120),
    expectedUrl: meta.expectedUrl,
    expectedSlug: slugFromExpectedUrl(meta.expectedUrl)
  };
}

export function applyUploadedImages(page, uploadedImages) {
  return replaceImageUrls(page.contentHtml, uploadedImages);
}

function extractTitle(rawBody, filename, sourceUrl) {
  const firstTextLine = firstText(rawBody);
  if (firstTextLine) return firstTextLine.slice(0, 120);
  if (filename) return filename.replace(/\.docx\.html$/i, "").replace(/\.html$/i, "");
  return docIdFromUrl(sourceUrl);
}

function extractSeoMeta(rawBody) {
  const meta = { title: "", description: "", expectedUrl: "" };
  for (const text of paragraphTexts(rawBody).slice(0, 12)) {
    if (text.includes("記事タイトル") && text.includes(":")) {
      meta.title = text.split(":").slice(1).join(":").trim();
    } else if (/^meta description\s*:/i.test(text)) {
      meta.description = text.split(":").slice(1).join(":").trim();
    } else if (text.startsWith("想定URL:")) {
      meta.expectedUrl = text.split(":").slice(1).join(":").trim();
    }
  }
  return meta;
}

function removeSeoMetaParagraphs(rawBody) {
  return rawBody.replace(/<p[^>]*>[\s\S]*?<\/p>/gi, (match) => {
    const text = firstText(match);
    if (!text) return "";
    if (text.startsWith("【SEO記事】")) return "";
    if (text.includes("記事タイトル") && text.includes(":")) return "";
    if (/^meta description\s*:/i.test(text)) return "";
    if (text.startsWith("想定URL:")) return "";
    if (text.startsWith("メインKW:")) return "";
    return match;
  });
}

function paragraphTexts(rawBody) {
  return [...rawBody.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)].map((match) => firstText(match[0]));
}

function normalizeGoogleHtml(html) {
  return decodeEntities(html)
    .replace(/<p>\s*<\/p>/gi, "")
    .replace(/<p><br><\/p>/gi, "")
    .replace(/<\/?(span)>/gi, "")
    .trim();
}

function firstText(html) {
  return decodeEntities(html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
}

function extractImages(html) {
  return [...html.matchAll(/<img\b[^>]*>/gi)].map((match) => {
    const src = match[0].match(/\ssrc=(["'])(.*?)\1/i)?.[2] || "";
    const alt = match[0].match(/\salt=(["'])(.*?)\1/i)?.[2] || "";
    return { src, alt };
  }).filter((image) => image.src);
}

function filenameFromDisposition(disposition) {
  const encoded = disposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
  if (encoded) return decodeURIComponent(encoded);
  const plain = disposition.match(/filename="([^"]+)"/i)?.[1] || "";
  return plain ? path.basename(plain) : "";
}

function decodeEntities(value) {
  return value
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number.parseInt(code, 10)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(Number.parseInt(code, 16)))
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;/g, "'");
}

function slugFromExpectedUrl(expectedUrl) {
  if (!expectedUrl) return "";
  try {
    const parts = new URL(expectedUrl).pathname.split("/").filter(Boolean);
    return parts.at(-1) || "";
  } catch {
    return "";
  }
}
