/**
 * POST /api/generate/trigger
 * Mac mini 上の webhook server(Cloudflare Tunnel 経由)に POST して
 * Claude Code による記事下書き生成 / JSON-LD 生成を起動する。
 * body: { action: 'draft' | 'jsonld', topic?: string, post_id?: number }
 */

interface Env {
    GEN_WEBHOOK_URL: string;
    GEN_WEBHOOK_SECRET: string;
}

export const onRequestPost: PagesFunction<Env> = async ({ env, request }) => {
    if (!env.GEN_WEBHOOK_URL || !env.GEN_WEBHOOK_SECRET) {
        return Response.json({ error: 'GEN_WEBHOOK_URL / GEN_WEBHOOK_SECRET が未設定' }, { status: 500 });
    }

    let body: any = {};
    try {
        body = await request.json();
    } catch {
        body = {};
    }

    const action = body.action === 'jsonld' ? 'jsonld' : 'draft';
    const payload: Record<string, unknown> = { action };
    if (action === 'draft') {
        if (!body.topic || typeof body.topic !== 'string') {
            return Response.json({ error: 'topic (string) required for draft' }, { status: 400 });
        }
        payload.topic = body.topic;
    } else {
        const postId = Number(body.post_id);
        if (!Number.isInteger(postId) || postId <= 0) {
            return Response.json({ error: 'post_id (int) required for jsonld' }, { status: 400 });
        }
        payload.post_id = postId;
    }

    try {
        const res = await fetch(env.GEN_WEBHOOK_URL, {
            method: 'POST',
            headers: {
                'X-Nico-Webhook-Secret': env.GEN_WEBHOOK_SECRET,
                'Content-Type': 'application/json',
                'User-Agent': 'nico-wellness-dashboard/0.1',
            },
            body: JSON.stringify(payload),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok && res.status !== 202 && res.status !== 409) {
            return Response.json({ error: `webhook error: ${res.status}`, body: data }, { status: 502 });
        }
        return Response.json(data, { status: res.status });
    } catch (e: any) {
        return Response.json({ error: `fetch failed: ${e.message}` }, { status: 502 });
    }
};
