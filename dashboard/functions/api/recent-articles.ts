/**
 * GET /api/recent-articles  → WP nico/v1/recent-articles
 */
import { wpProxy, WpEnv } from '../_wp';

export const onRequestGet: PagesFunction<WpEnv> = async ({ env }) => {
    return wpProxy(env, '/recent-articles');
};
