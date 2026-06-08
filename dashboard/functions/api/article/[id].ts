/**
 * GET /api/article/:id  → WP nico/v1/article/:id
 */
import { wpProxy, WpEnv } from '../../_wp';

export const onRequestGet: PagesFunction<WpEnv> = async ({ env, params }) => {
    const id = String(params.id).replace(/[^0-9]/g, '');
    if (!id) return Response.json({ error: 'invalid id' }, { status: 400 });
    return wpProxy(env, `/article/${id}`);
};
