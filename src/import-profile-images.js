#!/usr/bin/env node
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { loadConfig } from "./config.js";
import { createRateLimiter } from "./http.js";
import { WordpressClient } from "./wordpress.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

const profileImages = [
  {
    slug: "doctor-okumura-takahiro",
    name: "奥村 高広",
    file: "assets/profile-photos/doctor-okumura-takahiro.jpg",
    driveFileId: "149AUs2OPQKxImlQrZUSCfKRq5ZDna2Yw"
  },
  {
    slug: "doctor-sato-taisei",
    name: "佐藤 大晟",
    file: "assets/profile-photos/doctor-sato-taisei.jpg",
    driveFileId: "1O7pTgEppr1ma05NdFZodYeWQpscHqqNP"
  },
  {
    slug: "doctor-okano-shuichiro",
    name: "岡野 修一郎",
    file: "assets/profile-photos/doctor-okano-shuichiro.jpg",
    driveFileId: "1ahFHpn7pZa0fDokAz7svGglJX4Yfdjdb"
  },
  {
    slug: "doctor-inoue-keisuke",
    name: "井上 敬介",
    file: "assets/profile-photos/doctor-inoue-keisuke.jpg",
    driveFileId: "1TcL_aJRSnKHJmjripkKakDgyC8RdNxgs"
  }
];

const profileIdFallback = {
  "doctor-okumura-takahiro": 82,
  "doctor-sato-taisei": 83,
  "doctor-okano-shuichiro": 84,
  "doctor-inoue-keisuke": 85
};

async function main() {
  loadDotEnv(".env");
  const args = parseArgs(process.argv.slice(2));
  const config = loadConfig(args.config || "config.yml");
  const wp = new WordpressClient(config, createRateLimiter(config.runtime?.wp_rate_limit_per_second || 2));

  await assertAuthenticated(wp);

  for (const item of profileImages) {
    const profile = await findProfile(wp, item.slug);
    if (!profile) {
      console.log(`SKIP ${item.slug}: profile not found`);
      continue;
    }

    const filePath = path.resolve(rootDir, item.file);
    const filename = path.basename(filePath);
    console.log(`${args.dryRun ? "DRY" : "UPLOAD"} ${item.name} (${item.slug}) from ${item.file}`);

    if (args.dryRun) {
      continue;
    }

    const media = await wp.uploadMediaFile(filePath, {
      filename,
      contentType: "image/jpeg",
      altText: `${item.name}のプロフィール写真`
    });

    await wp.updatePost(
      profile.id,
      { featured_media: media.id },
      "nico_profile"
    );

    console.log(`OK ${item.slug}: media_id=${media.id} profile_id=${profile.id}`);
  }
}

async function findProfile(wp, slug) {
  try {
    const results = await wp.requestJson(`/nico_profile?slug=${encodeURIComponent(slug)}&status=any&per_page=1&context=edit`);
    return Array.isArray(results) ? results[0] : null;
  } catch (error) {
    if (profileIdFallback[slug]) {
      return { id: profileIdFallback[slug] };
    }
    throw error;
  }
}

async function assertAuthenticated(wp) {
  try {
    await wp.requestJson("/users/me?context=edit");
  } catch (error) {
    if (/rest_not_logged_in|401/.test(error.message)) {
      throw new Error(
        "WordPress REST API authentication failed. Re-enable Application Passwords for the check-xserver HTTP site, then rerun this script."
      );
    }
    throw error;
  }
}

function parseArgs(argv) {
  const args = { dryRun: false };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--dry-run") args.dryRun = true;
    if (argv[i] === "--config") {
      args.config = argv[i + 1];
      i += 1;
    }
  }
  return args;
}

function loadDotEnv(file) {
  try {
    const content = fs.readFileSync(file, "utf8");
    for (const line of content.split(/\r?\n/)) {
      if (!line || line.trim().startsWith("#")) continue;
      const [key, ...rest] = line.split("=");
      if (!key || rest.length === 0) continue;
      process.env[key.trim()] ||= rest.join("=").trim();
    }
  } catch {
    // .env is optional because production runs may provide real environment variables.
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
