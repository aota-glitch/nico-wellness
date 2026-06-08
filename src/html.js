const blockTags = new Set([
  "article",
  "aside",
  "blockquote",
  "div",
  "figure",
  "figcaption",
  "footer",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "header",
  "li",
  "main",
  "nav",
  "ol",
  "p",
  "section",
  "table",
  "tbody",
  "td",
  "th",
  "thead",
  "tr",
  "ul"
]);

const allowedAttrs = new Set(["href", "src", "alt", "title", "datetime", "colspan", "rowspan"]);

export function extractPage(html, sourceUrl) {
  const studioPage = extractStudioNuxtPage(html, sourceUrl);
  const mainHtml = studioPage?.body
    || firstTagContent(html, "main")
    || firstTagContent(html, "article")
    || bodyContent(html)
    || html;
  const cleaned = cleanHtml(mainHtml, sourceUrl);
  const images = extractImages(cleaned, sourceUrl);
  const ogImage = studioPage?.coverUrl || getMeta(html, "property", "og:image") || getMeta(html, "name", "twitter:image");
  const title = decodeEntities(
    studioPage?.title
    || firstTagText(html, "h1")
    || tagText(html, "title")
    || getMeta(html, "property", "og:title")
    || sourceUrl
  ).trim();

  return {
    sourceUrl,
    title,
    contentHtml: cleaned,
    excerpt: decodeEntities(studioPage?.description || getMeta(html, "name", "description") || getMeta(html, "property", "og:description") || ""),
    og: {
      title: getMeta(html, "property", "og:title"),
      description: getMeta(html, "property", "og:description"),
      image: ogImage ? absolutizeUrl(ogImage, sourceUrl) : ""
    },
    headings: extractHeadings(cleaned),
    images,
    featuredImageUrl: ogImage ? absolutizeUrl(ogImage, sourceUrl) : images[0]?.src || "",
    publishedAt: studioPage?.publishedAt || extractPublishedAt(html) || new Date().toISOString()
  };
}

export function extractStudioNuxtPage(html, sourceUrl) {
  const jsonText = html.match(/<script[^>]+id=["']__NUXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i)?.[1];
  if (!jsonText) return null;

  let payload;
  try {
    payload = JSON.parse(jsonText);
  } catch {
    return null;
  }

  const slug = new URL(sourceUrl).pathname.replace(/^\/+/, "").replace(/\/+$/, "");
  const dynamicKey = `dynamicData${slug}`;
  const dynamicContainer = payload.find((item) => item && typeof item === "object" && !Array.isArray(item) && Object.hasOwn(item, dynamicKey));
  const rawRef = dynamicContainer?.[dynamicKey];
  if (typeof rawRef !== "number") return null;

  const item = resolveNuxtRef(payload, rawRef);
  if (!item || typeof item !== "object" || !item.body) return null;

  const meta = item._meta && typeof item._meta === "object" ? item._meta : {};
  const coverUrl = extractCoverUrl(item.cover);
  return {
    body: item.body,
    title: item.title || "",
    description: meta.description || "",
    coverUrl,
    publishedAt: meta.publishedAt || meta.createdAt || ""
  };
}

function resolveNuxtRef(payload, value, seen = new Set(), depth = 0) {
  if (depth > 30) return value;
  if (typeof value === "number" && Number.isInteger(value) && value >= 0 && value < payload.length) {
    if (seen.has(value)) return null;
    seen.add(value);
    return resolveNuxtRef(payload, payload[value], seen, depth + 1);
  }
  if (Array.isArray(value)) {
    if ((value[0] === "Reactive" || value[0] === "ShallowReactive") && typeof value[1] === "number") {
      return resolveNuxtRef(payload, value[1], seen, depth + 1);
    }
    if (value[0] === "Set") return value.slice(1).map((item) => resolveNuxtRef(payload, item, seen, depth + 1));
    if (value[0] === "Map") return {};
    return value.map((item) => resolveNuxtRef(payload, item, seen, depth + 1));
  }
  if (value && typeof value === "object") {
    const output = {};
    for (const [key, nested] of Object.entries(value)) {
      output[key] = resolveNuxtRef(payload, nested, new Set(seen), depth + 1);
    }
    return output;
  }
  return value;
}

function extractCoverUrl(cover) {
  if (!cover) return "";
  if (typeof cover === "string") return cover;
  if (typeof cover !== "object") return "";
  return cover.url || cover.src || cover.originalUrl || cover.file || cover.image || "";
}

export function cleanHtml(html, sourceUrl) {
  let out = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "");

  out = out.replace(/<\/?([a-z0-9-]+)(\s[^>]*)?>/gi, (match, tag, attrText = "") => {
    const lower = tag.toLowerCase();
    if (match.startsWith("</")) return blockTags.has(lower) || ["a", "br", "em", "strong", "img", "span"].includes(lower) ? `</${lower}>` : "";
    if (!blockTags.has(lower) && !["a", "br", "em", "strong", "img", "span"].includes(lower)) return "";
    const attrs = cleanAttrs(attrText, sourceUrl);
    return `<${lower}${attrs}>`;
  });

  out = out
    .replace(/\sdata-[a-z0-9-]+=(["']).*?\1/gi, "")
    .replace(/\saria-[a-z0-9-]+=(["']).*?\1/gi, "")
    .replace(/\sclass=(["']).*?\1/gi, "")
    .replace(/\sstyle=(["']).*?\1/gi, "")
    .replace(/<span>([\s\S]*?)<\/span>/gi, "$1")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return out;
}

function cleanAttrs(attrText, sourceUrl) {
  const attrs = [];
  const pattern = /\s([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:=(["'])(.*?)\2|=([^\s"'>]+))?/g;
  for (const match of attrText.matchAll(pattern)) {
    const key = match[1].toLowerCase();
    if (!allowedAttrs.has(key)) continue;
    let value = match[3] ?? match[4] ?? "";
    if ((key === "href" || key === "src") && value) value = absolutizeUrl(value, sourceUrl);
    attrs.push(`${key}="${escapeAttr(decodeEntities(value))}"`);
  }
  return attrs.length ? ` ${attrs.join(" ")}` : "";
}

export function replaceImageUrls(contentHtml, replacements) {
  let output = contentHtml;
  for (const [oldUrl, newUrl] of replacements.entries()) {
    output = output.split(escapeRegExpReplacement(oldUrl)).join(newUrl);
  }
  return output;
}

function firstTagContent(html, tag) {
  const match = html.match(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i"));
  return match?.[1] || "";
}

function bodyContent(html) {
  return firstTagContent(html, "body");
}

function tagText(html, tag) {
  return stripTags(firstTagContent(html, tag));
}

function firstTagText(html, tag) {
  const match = html.match(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i"));
  return match ? stripTags(match[1]) : "";
}

function getMeta(html, attr, value) {
  const pattern = new RegExp(`<meta\\b(?=[^>]*\\s${attr}=["']${escapeRegExp(value)}["'])(?=[^>]*\\scontent=["']([^"']*)["'])[^>]*>`, "i");
  return decodeEntities(html.match(pattern)?.[1] || "");
}

function extractHeadings(html) {
  return [...html.matchAll(/<(h[23])\b[^>]*>([\s\S]*?)<\/\1>/gi)].map((match) => ({
    level: match[1].toLowerCase(),
    text: decodeEntities(stripTags(match[2])).trim()
  })).filter((item) => item.text);
}

function extractImages(html, sourceUrl) {
  return [...html.matchAll(/<img\b[^>]*>/gi)].map((match) => {
    const tag = match[0];
    const src = attr(tag, "src");
    return {
      src: src ? absolutizeUrl(src, sourceUrl) : "",
      alt: decodeEntities(attr(tag, "alt") || "")
    };
  }).filter((image) => image.src);
}

function extractPublishedAt(html) {
  const timeTag = html.match(/<time\b[^>]*>/i)?.[0] || "";
  return attr(timeTag, "datetime") || "";
}

function attr(tag, name) {
  return tag.match(new RegExp(`\\s${name}=(["'])(.*?)\\1`, "i"))?.[2] || "";
}

function stripTags(value) {
  return value.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

export function absolutizeUrl(value, baseUrl) {
  try {
    return new URL(value, baseUrl).toString();
  } catch {
    return value;
  }
}

function decodeEntities(value) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;/g, "'");
}

function escapeAttr(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function escapeRegExpReplacement(value) {
  return value;
}
