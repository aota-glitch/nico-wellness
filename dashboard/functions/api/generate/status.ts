/**
 * GET /api/generate/status
 * Mac mini 上の webhook server から生成ジョブの実行状態を取得。
 */

interface Env {
    GEN_WEBHOOK_URL: string;
    GEN_WEBHOOK_SECRET: string;
}

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
    if (!env.GEN_WEBHOOK_URL || !env.GEN_WEBHOOK_SECRET) {
        return Response.json({ error: 'GEN_WEBHOOK_URL / GEN_WEBHOOK_SECRET が未設定' }, { status: 500 });
    }

    const statusUrl = env.GEN_WEBHOOK_URL.replace(/\/generate$/, '/status');

    try {
        const res = await fetch(statusUrl, {
            headers: {
                'X-Nico-Webhook-Secret': env.GEN_WEBHOOK_SECRET,
                'Accept': 'application/json',
                'User-Agent': 'nico-wellness-dashboard/0.1',
            },
        });
        if (!res.ok) {
            return Response.json({ error: `webhook error: ${res.status}` }, { status: 502 });
        }
        const data = await res.json();
        return Response.json(data, { headers: { 'Cache-Control': 'no-store' } });
    } catch (e: any) {
        return Response.json({ error: `fetch failed: ${e.message}` }, { status: 502 });
    }
};
