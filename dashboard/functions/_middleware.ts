/**
 * Cloudflare Pages middleware:
 * 全ルート(静的ファイル + API)に Basic 認証ゲートをかける。
 * BASIC_AUTH_USER / BASIC_AUTH_PASS は Cloudflare Pages の Secrets で設定。
 */

interface Env {
    BASIC_AUTH_USER: string;
    BASIC_AUTH_PASS: string;
}

export const onRequest: PagesFunction<Env> = async (context) => {
    const { request, env, next } = context;

    if (!env.BASIC_AUTH_USER || !env.BASIC_AUTH_PASS) {
        return new Response(
            'Server misconfigured: BASIC_AUTH_USER / BASIC_AUTH_PASS が未設定',
            { status: 500 }
        );
    }

    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.toLowerCase().startsWith('basic ')) {
        return unauthorized();
    }

    let user: string;
    let pass: string;
    try {
        const decoded = atob(authHeader.slice(6));
        const idx = decoded.indexOf(':');
        if (idx < 0) return unauthorized();
        user = decoded.slice(0, idx);
        pass = decoded.slice(idx + 1);
    } catch {
        return unauthorized();
    }

    if (!safeEqual(user, env.BASIC_AUTH_USER) || !safeEqual(pass, env.BASIC_AUTH_PASS)) {
        return unauthorized();
    }

    return next();
};

function unauthorized(): Response {
    return new Response('Unauthorized', {
        status: 401,
        headers: {
            'WWW-Authenticate': 'Basic realm="nico-wellness Dashboard", charset="UTF-8"',
            'Cache-Control': 'no-store',
        },
    });
}

function safeEqual(a: string, b: string): boolean {
    if (a.length !== b.length) return false;
    let result = 0;
    for (let i = 0; i < a.length; i++) {
        result |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }
    return result === 0;
}
