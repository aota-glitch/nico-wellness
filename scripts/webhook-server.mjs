#!/usr/bin/env node
/**
 * nico-wellness 記事生成: Mac mini 上で動く webhook 受付サーバ。
 * Cloudflare Tunnel(webhook.eggside.jp 等)経由で外部から POST を受け、
 * scripts/run-generate.sh を起動する。doctorside の webhook-server.mjs と同型。
 *
 * 起動: launchd `jp.nico-wellness.gen-webhook`(RunAtLoad + KeepAlive)推奨
 * ログ: logs/webhook-server.log
 *
 * エンドポイント:
 *   POST /nico/generate  - 生成起動(secret ヘッダ必須)
 *                          body: { action:'draft'|'jsonld', topic?, post_id? }
 *   GET  /nico/status    - 直近の実行状態
 *   GET  /healthz        - 死活監視(secret 不要)
 */

import http from 'node:http';
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');
const ENV_FILE = path.join(PROJECT_ROOT, '.env');
const STATE_FILE = path.join(PROJECT_ROOT, 'data', 'gen-state.json');
const GEN_SCRIPT = path.join(PROJECT_ROOT, 'scripts', 'run-generate.sh');

const PORT = Number(process.env.WEBHOOK_PORT || 9877);
const SECRET_HEADER = 'x-nico-webhook-secret';

async function loadEnv() {
    const env = {};
    try {
        const content = await fs.readFile(ENV_FILE, 'utf8');
        for (const line of content.split('\n')) {
            const trimmed = line.trim();
            if (!trimmed || trimmed.startsWith('#')) continue;
            const idx = trimmed.indexOf('=');
            if (idx < 0) continue;
            const key = trimmed.slice(0, idx).trim();
            let value = trimmed.slice(idx + 1).trim();
            if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
                value = value.slice(1, -1);
            }
            env[key] = value;
        }
    } catch (e) {
        if (e.code !== 'ENOENT') throw e;
    }
    return env;
}

async function readState() {
    try {
        return JSON.parse(await fs.readFile(STATE_FILE, 'utf8'));
    } catch {
        return { state: 'idle', last_started_at: null, last_completed_at: null, last_result: null };
    }
}

async function writeState(state) {
    await fs.mkdir(path.dirname(STATE_FILE), { recursive: true });
    await fs.writeFile(STATE_FILE, JSON.stringify(state, null, 2) + '\n');
}

function jstNow() {
    return new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Tokyo' }).replace(' ', 'T') + '+09:00';
}

function send(res, status, body) {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(body));
}

function isGenRunning() {
    return new Promise((resolve) => {
        const ps = spawn('pgrep', ['-f', 'run-generate.sh']);
        let out = '';
        ps.stdout.on('data', (d) => { out += d; });
        ps.on('close', () => {
            const pids = out.trim().split('\n').filter(Boolean).filter((p) => Number(p) !== process.pid);
            resolve(pids.length > 0);
        });
        ps.on('error', () => resolve(false));
    });
}

async function readBody(req) {
    return new Promise((resolve) => {
        let data = '';
        req.on('data', (c) => { data += c; });
        req.on('end', () => {
            try { resolve(JSON.parse(data || '{}')); } catch { resolve({}); }
        });
        req.on('error', () => resolve({}));
    });
}

async function startGen(action, topic, postId) {
    const child = spawn(GEN_SCRIPT, [], {
        detached: true,
        stdio: 'ignore',
        cwd: PROJECT_ROOT,
        env: {
            ...process.env,
            HOME: process.env.HOME || '/Users/asa',
            NICO_GEN_ACTION: action,
            NICO_GEN_TOPIC: topic || '',
            NICO_GEN_POST_ID: postId ? String(postId) : '',
        },
    });
    child.unref();

    const startedAt = jstNow();
    const state = await readState();
    state.state = 'running';
    state.current_pid = child.pid;
    state.current_started_at = startedAt;
    state.last_started_at = startedAt;
    state.last_action = action;
    await writeState(state);

    return { pid: child.pid, started_at: startedAt };
}

async function handleTrigger(req, res, env) {
    const expected = env.GEN_WEBHOOK_SECRET;
    if (!expected) return send(res, 500, { error: 'GEN_WEBHOOK_SECRET not configured on server' });
    if (req.headers[SECRET_HEADER] !== expected) return send(res, 401, { error: 'invalid or missing secret' });

    const body = await readBody(req);
    const action = body.action === 'jsonld' ? 'jsonld' : 'draft';
    if (action === 'draft' && (!body.topic || typeof body.topic !== 'string')) {
        return send(res, 400, { error: 'topic required for draft' });
    }
    if (action === 'jsonld' && !(Number(body.post_id) > 0)) {
        return send(res, 400, { error: 'post_id required for jsonld' });
    }

    if (await isGenRunning()) {
        const state = await readState();
        return send(res, 409, { status: 'already_running', current_pid: state.current_pid, started_at: state.current_started_at });
    }

    try {
        const { pid, started_at } = await startGen(action, body.topic, body.post_id);
        return send(res, 202, { status: 'started', action, pid, started_at });
    } catch (e) {
        return send(res, 500, { error: `failed to start: ${e.message}` });
    }
}

async function handleStatus(req, res, env) {
    const expected = env.GEN_WEBHOOK_SECRET;
    if (!expected) return send(res, 500, { error: 'GEN_WEBHOOK_SECRET not configured on server' });
    if (req.headers[SECRET_HEADER] !== expected) return send(res, 401, { error: 'invalid or missing secret' });

    const state = await readState();
    const running = await isGenRunning();
    if (!running && state.state === 'running') {
        state.state = 'idle';
        state.current_pid = null;
        state.current_started_at = null;
        state.last_completed_at = state.last_completed_at || jstNow();
        await writeState(state);
    }
    return send(res, 200, { ...state, actually_running: running });
}

async function main() {
    const env = await loadEnv();

    const server = http.createServer(async (req, res) => {
        try {
            const url = new URL(req.url, `http://localhost:${PORT}`);
            const route = `${req.method} ${url.pathname}`;
            if (route === 'GET /healthz') return send(res, 200, { ok: true, ts: jstNow() });
            if (route === 'POST /nico/generate') return await handleTrigger(req, res, env);
            if (route === 'GET /nico/status') return await handleStatus(req, res, env);
            return send(res, 404, { error: 'not found', path: url.pathname });
        } catch (e) {
            console.error(`[webhook] handler error: ${e.stack || e.message}`);
            return send(res, 500, { error: 'internal error' });
        }
    });

    server.listen(PORT, '127.0.0.1', () => {
        console.log(`[webhook] nico-gen listening on 127.0.0.1:${PORT} at ${jstNow()}`);
    });
}

main().catch((e) => {
    console.error('[webhook] fatal:', e.stack || e);
    process.exit(1);
});
