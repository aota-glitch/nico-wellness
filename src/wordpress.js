import path from "node:path";
import fs from "node:fs/promises";
import { fetchBinary } from "./http.js";

export class WordpressClient {
  constructor(config, rateLimit) {
    this.endpoint = config.wordpress.endpoint.replace(/\/$/, "");
    this.username = readSecret(config.wordpress.username_env || "WP_USERNAME");
    this.password = readSecret(config.wordpress.application_password_env || "WP_APPLICATION_PASSWORD");
    this.rateLimit = rateLimit;
    this.userAgent = config.runtime?.user_agent;
    this.categoryCache = new Map();
  }

  async findExistingBySlug(slug, postType = "post") {
    const collection = postType === "page" ? "pages" : "posts";
    const data = await this.requestJson(`/${collection}?slug=${encodeURIComponent(slug)}&status=any`);
    return Array.isArray(data) ? data[0] : null;
  }

  async ensureCategory(name) {
    if (this.categoryCache.has(name)) return this.categoryCache.get(name);
    const found = await this.requestJson(`/categories?search=${encodeURIComponent(name)}&per_page=20`);
    const exact = Array.isArray(found) ? found.find((category) => category.name === name) : null;
    if (exact) {
      this.categoryCache.set(name, exact.id);
      return exact.id;
    }
    const created = await this.requestJson("/categories", {
      method: "POST",
      body: JSON.stringify({ name })
    });
    this.categoryCache.set(name, created.id);
    return created.id;
  }

  async uploadMedia(imageUrl, altText = "") {
    const { bytes, contentType } = await fetchBinary(imageUrl, { userAgent: this.userAgent });
    const filename = filenameFromUrl(imageUrl, contentType);
    const media = await this.requestJson("/media", {
      method: "POST",
      headers: {
        "content-type": contentType,
        "content-disposition": `attachment; filename="${filename}"`
      },
      body: bytes
    });

    if (altText && media?.id) {
      await this.requestJson(`/media/${media.id}`, {
        method: "POST",
        body: JSON.stringify({ alt_text: altText })
      });
    }

    return {
      id: media.id,
      sourceUrl: media.source_url
    };
  }

  async uploadMediaFile(filePath, { filename = path.basename(filePath), contentType = "image/jpeg", altText = "" } = {}) {
    const bytes = await fs.readFile(filePath);
    const media = await this.requestJson("/media", {
      method: "POST",
      headers: {
        "content-type": contentType,
        "content-disposition": `attachment; filename="${sanitizeFilename(filename)}"`
      },
      body: bytes
    });

    if (altText && media?.id) {
      await this.requestJson(`/media/${media.id}`, {
        method: "POST",
        body: JSON.stringify({
          alt_text: altText,
          title: altText
        })
      });
    }

    return {
      id: media.id,
      sourceUrl: media.source_url
    };
  }

  async findMediaBySourceFilename(imageUrl) {
    const filename = filenameFromUrl(imageUrl, "image/jpeg");
    const basename = path.basename(filename, path.extname(filename));
    const candidates = await this.requestJson(`/media?search=${encodeURIComponent(basename)}&per_page=100`);
    if (!Array.isArray(candidates)) return null;
    return candidates.find((media) => path.basename(new URL(media.source_url).pathname) === filename) || null;
  }

  async getOrUploadMedia(imageUrl, altText = "") {
    const existing = await this.findMediaBySourceFilename(imageUrl);
    if (existing) {
      return {
        id: existing.id,
        sourceUrl: existing.source_url
      };
    }
    return this.uploadMedia(imageUrl, altText);
  }

  async createPost(payload, postType = "post") {
    const collection = collectionForPostType(postType);
    return this.requestJson(`/${collection}`, {
      method: "POST",
      body: JSON.stringify(payload)
    });
  }

  async updatePost(id, payload, postType = "post") {
    const collection = collectionForPostType(postType);
    return this.requestJson(`/${collection}/${id}`, {
      method: "POST",
      body: JSON.stringify(payload)
    });
  }

  async requestJson(pathname, options = {}) {
    await this.rateLimit();
    const response = await fetch(`${this.endpoint}${pathname}`, {
      method: options.method || "GET",
      headers: {
        authorization: `Basic ${Buffer.from(`${this.username}:${this.password}`).toString("base64")}`,
        accept: "application/json",
        ...(options.body && !options.headers?.["content-type"] ? { "content-type": "application/json" } : {}),
        ...(options.headers || {})
      },
      body: options.body
    });

    const text = await response.text();
    if (!response.ok) {
      throw new Error(`WP ${options.method || "GET"} ${pathname} failed: ${response.status} ${text.slice(0, 300)}`);
    }
    return text ? JSON.parse(text) : null;
  }
}

function collectionForPostType(postType) {
  if (postType === "page") return "pages";
  if (postType === "post") return "posts";
  return postType;
}

function readSecret(envName) {
  const value = process.env[envName];
  if (!value) throw new Error(`Missing environment variable: ${envName}`);
  return stripWrappingQuotes(value.trim());
}

function stripWrappingQuotes(value) {
  if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) return value.slice(1, -1);
  if (value.length >= 2 && value.startsWith("'") && value.endsWith("'")) return value.slice(1, -1);
  return value;
}

function filenameFromUrl(imageUrl, contentType) {
  const url = new URL(imageUrl);
  const base = path.basename(url.pathname) || "image";
  if (base.includes(".")) return sanitizeFilename(base);
  const ext = extensionFromContentType(contentType);
  return sanitizeFilename(`${base}.${ext}`);
}

function extensionFromContentType(contentType) {
  if (contentType.includes("png")) return "png";
  if (contentType.includes("webp")) return "webp";
  if (contentType.includes("gif")) return "gif";
  return "jpg";
}

function sanitizeFilename(value) {
  return value.replace(/[^a-zA-Z0-9._-]/g, "-");
}
