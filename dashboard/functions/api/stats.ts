/**
 * GET /api/stats  → WP nico/v1/stats
 */
import { wpProxy, WpEnv } from '../_wp';

export const onRequestGet: PagesFunction<WpEnv> = async ({ env }) => {
    return wpProxy(env, '/stats');
};
