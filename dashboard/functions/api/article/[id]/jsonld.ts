/**
 * POST /api/article/:id/jsonld  → WP nico/v1/article/:id/jsonld
 * body: { jsonld: string }
 */
import { wpProxy, WpEnv } from '../../../_wp';

export const onRequestPost: PagesFunction<WpEnv> = async ({ env, params, request }) => {
    const id = String(params.id).replace(/[^0-9]/g, '');
    if (!id) return Response.json({ error: 'invalid id' }, { status: 400 });

    let body: any = {};
    try {
        body = await request.json();
    } catch {
        body = {};
    }

    return wpProxy(env, `/article/${id}/jsonld`, {
        method: 'POST',
        body: JSON.stringify({ jsonld: typeof body.jsonld === 'string' ? body.jsonld : '' }),
    });
};
