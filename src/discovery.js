import { fetchText } from "./http.js";
import { absolutizeUrl } from "./html.js";

export async function discoverArticleUrls(config) {
  const baseUrl = config.source.base_url;
  const configuredPages = config.source.pages || [];
  if (configuredPages.length) {
    return unique(configuredPages.map((page) => absolutizeUrl(page, baseUrl))).filter((url) => isArticleUrl(url, config));
  }

  const candidates = [];
  const userAgent = config.runtime?.user_agent;
  for (const path of ["/sitemap.xml", "/sitemap_index.xml", "/post-sitemap.xml", "/page-sitemap.xml"]) {
    try {
      const sitemapUrl = absolutizeUrl(path, baseUrl);
      candidates.push(...await discoverFromSitemap(sitemapUrl, config, new Set()));
    } catch {
      // Sitemap variants are optional.
    }
  }

  try {
    const articleRoot = absolutizeUrl(config.source.article_root || "/article", baseUrl);
    const html = await fetchText(articleRoot, { userAgent });
    candidates.push(...extractAnchorHrefs(html, articleRoot));
  } catch {
    // The caller will report an empty discovery result.
  }

  return unique(candidates.map((url) => normalizeUrl(url)).filter((url) => isArticleUrl(url, config)));
}

async function discoverFromSitemap(sitemapUrl, config, seen) {
  if (seen.has(sitemapUrl) || seen.size > 20) return [];
  seen.add(sitemapUrl);

  const text = await fetchText(sitemapUrl, { userAgent: config.runtime?.user_agent });
  const locs = extractUrls(text);
  const articleUrls = [];

  for (const loc of locs) {
    if (loc.endsWith(".xml") || loc.includes("/sitemap")) {
      articleUrls.push(...await discoverFromSitemap(loc, config, seen));
    } else {
      articleUrls.push(loc);
    }
  }

  return articleUrls;
}

export function extractUrls(text) {
  return [...text.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)].map((match) => match[1].trim());
}

export function extractAnchorHrefs(html, baseUrl) {
  return [...html.matchAll(/<a\b[^>]*\shref=(["'])(.*?)\1/gi)]
    .map((match) => absolutizeUrl(match[2], baseUrl));
}

function isArticleUrl(value, config) {
  const articleRoot = config.source.article_root || "/article";
  try {
    const url = new URL(value);
    const base = new URL(config.source.base_url);
    const normalizedRoot = normalizePath(articleRoot);
    const normalizedPath = normalizePath(url.pathname);
    return url.hostname === base.hostname
      && normalizedPath.startsWith(normalizedRoot)
      && normalizedPath !== normalizedRoot
      && !normalizedPath.startsWith(`${normalizedRoot}tags/`);
  } catch {
    return false;
  }
}

function normalizeUrl(value) {
  const url = new URL(value);
  url.hash = "";
  return url.toString();
}

function normalizePath(path) {
  return path.endsWith("/") ? path : `${path}/`;
}

function unique(values) {
  return [...new Set(values)];
}
