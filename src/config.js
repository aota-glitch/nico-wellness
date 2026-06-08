import fs from "node:fs";
import path from "node:path";

const intKeys = new Set(["default_author_id", "wp_rate_limit_per_second", "image_concurrency"]);
const listKeys = new Set(["pages", "categories"]);

export function loadConfig(configPath) {
  const absolutePath = path.resolve(configPath);
  const text = fs.readFileSync(absolutePath, "utf8");
  const config = parseSimpleYaml(text);
  validateConfig(config, absolutePath);
  return config;
}

export function parseSimpleYaml(text) {
  const root = {};
  const stack = [{ indent: -1, value: root }];
  const lines = text.split(/\r?\n/);

  for (const rawLine of lines) {
    const withoutComment = stripComment(rawLine);
    if (!withoutComment.trim()) continue;

    const indent = withoutComment.match(/^\s*/)[0].length;
    const line = withoutComment.trim();

    while (stack.length > 1 && indent <= stack.at(-1).indent) stack.pop();
    const parent = stack.at(-1).value;

    if (line.startsWith("- ")) {
      if (!Array.isArray(parent)) {
        throw new Error(`Invalid YAML list item: ${rawLine}`);
      }
      parent.push(parseScalar(line.slice(2)));
      continue;
    }

    const colon = line.indexOf(":");
    if (colon === -1) {
      throw new Error(`Invalid YAML line: ${rawLine}`);
    }

    const key = line.slice(0, colon).trim();
    const valueText = line.slice(colon + 1).trim();

    if (valueText === "") {
      const nextValue = listKeys.has(key) ? [] : {};
      parent[key] = nextValue;
      stack.push({ indent, value: nextValue });
      continue;
    }

    parent[key] = intKeys.has(key) ? Number.parseInt(valueText, 10) : parseScalar(valueText);
  }

  return root;
}

function stripComment(line) {
  let quoted = false;
  let quote = "";
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if ((ch === "\"" || ch === "'") && line[i - 1] !== "\\") {
      quoted = !quoted;
      quote = quoted ? ch : "";
      continue;
    }
    if (ch === "#" && !quoted && /\s/.test(line[i - 1] || " ")) {
      return line.slice(0, i);
    }
    if (quoted && ch === quote && line[i - 1] !== "\\") quoted = false;
  }
  return line;
}

function parseScalar(value) {
  if (value === "[]") return [];
  if (value === "{}") return {};
  if (value === "true") return true;
  if (value === "false") return false;
  if (/^-?\d+$/.test(value)) return Number.parseInt(value, 10);
  if ((value.startsWith("\"") && value.endsWith("\"")) || (value.startsWith("'") && value.endsWith("'"))) {
    return value.slice(1, -1);
  }
  return value;
}

function validateConfig(config, configPath) {
  const missing = [];
  if (!config.source?.base_url) missing.push("source.base_url");
  if (!config.wordpress?.endpoint) missing.push("wordpress.endpoint");
  if (!config.mapping?.categories?.length) missing.push("mapping.categories");
  if (missing.length) {
    throw new Error(`${configPath} is missing required keys: ${missing.join(", ")}`);
  }
}
