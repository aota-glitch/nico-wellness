export async function fetchText(url, { userAgent, timeoutMs = 20000 } = {}) {
  const response = await fetchWithTimeout(url, {
    headers: {
      "user-agent": userAgent || "StudioWpMigrator/0.1",
      accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8"
    }
  }, timeoutMs);
  if (!response.ok) throw new Error(`GET ${url} failed: ${response.status} ${response.statusText}`);
  return response.text();
}

export async function fetchBinary(url, { userAgent, timeoutMs = 30000 } = {}) {
  const response = await fetchWithTimeout(url, {
    headers: {
      "user-agent": userAgent || "StudioWpMigrator/0.1",
      accept: "image/avif,image/webp,image/png,image/jpeg,image/*,*/*;q=0.8"
    }
  }, timeoutMs);
  if (!response.ok) throw new Error(`GET ${url} failed: ${response.status} ${response.statusText}`);
  const contentType = response.headers.get("content-type") || "application/octet-stream";
  const arrayBuffer = await response.arrayBuffer();
  return { bytes: Buffer.from(arrayBuffer), contentType };
}

async function fetchWithTimeout(url, options, timeoutMs) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

export function createRateLimiter(requestsPerSecond) {
  const intervalMs = Math.ceil(1000 / Math.max(1, requestsPerSecond || 1));
  let nextAt = 0;

  return async function limit() {
    const now = Date.now();
    const waitMs = Math.max(0, nextAt - now);
    nextAt = Math.max(now, nextAt) + intervalMs;
    if (waitMs > 0) await new Promise((resolve) => setTimeout(resolve, waitMs));
  };
}
