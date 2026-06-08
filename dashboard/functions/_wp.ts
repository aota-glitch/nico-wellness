/**
 * WP REST(nico/v1)へのプロキシ共通ヘルパ。
 * 各 API Function から呼ぶ。トークンは Cloudflare Secret `WP_DASHBOARD_TOKEN`。
 */

export interface WpEnv {
    WP_BASE_URL: string;
    WP_DASHBOARD_TOKEN: string;
}

const TOKEN_HEADER = 'X-Nico-Dashboard-Token';

export async function wpProxy(
    env: WpEnv,
    path: string,
    init?: { method?: string; body?: string }
): Promise<Response> {
    if (!env.WP_BASE_URL || !env.WP_DASHBOARD_TOKEN) {
        return Response.json({ error: 'WP_BASE_URL / WP_DASHBOARD_TOKEN が未設定' }, { status: 500 });
    }

    const url = `${env.WP_BASE_URL.replace(/\/$/, '')}/wp-json/nico/v1${path}`;
    const headers: Record<string, string> = {
        [TOKEN_HEADER]: env.WP_DASHBOARD_TOKEN,
        'Accept': 'application/json',
        'User-Agent': 'nico-wellness-dashboard/0.1',
    };
    if (init?.body) headers['Content-Type'] = 'application/json';

    try {
        const res = await fetch(url, {
            method: init?.method || 'GET',
            headers,
            body: init?.body,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            return Response.json({ error: `WP API error: ${res.status}`, body: data }, { status: 502 });
        }
        return Response.json(data, { headers: { 'Cache-Control': 'no-store' } });
    } catch (e: any) {
        return Response.json({ error: `fetch failed: ${e.message}` }, { status: 502 });
    }
}
