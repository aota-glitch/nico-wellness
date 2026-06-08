<?php
/**
 * nico-wellness Dashboard REST + 記事 JSON-LD メタボックス
 * -----------------------------------------------------------------------------
 * WPCode スニペット（PHP Snippet / Run Everywhere）として登録する。
 * doctorside-events の plugin/includes/class-rest-api.php と同型だが、
 * 「独自プラグインは作らず WPCode に1本足す」方針に合わせて関数ベースで実装。
 *
 * 提供するもの:
 *   1. 外部ダッシュボード(Cloudflare Pages)向け 読み書き REST 名前空間 `nico/v1`
 *      認証は `X-Nico-Dashboard-Token` ヘッダ（WP 管理画面で生成・確認）。
 *      ※ WordPress アプリケーションパスワードは使わない（doctorside と同じ）。
 *   2. 記事(post)編集画面の JSON-LD メタボックス（1記事ずつ手動 or LLM 生成値を保存）。
 *   3. 保存済み JSON-LD を wp_head で出力。
 *
 * エンドポイント:
 *   GET  /wp-json/nico/v1/stats
 *   GET  /wp-json/nico/v1/recent-articles
 *   GET  /wp-json/nico/v1/healthz
 *   GET  /wp-json/nico/v1/article/{id}
 *   POST /wp-json/nico/v1/article/{id}/jsonld   { "jsonld": "<JSON文字列>" }
 *
 * ⚠️ 既存 WPCode 02(nico_profile)の `nico_render_article_json_ld()` は本文内に
 *    インライン JSON-LD を出力している。本スニペットの wp_head 出力と二重になるため、
 *    custom JSON-LD を持つ記事では片方を抑止すること（下部「02 連携」コメント参照）。
 */

defined('ABSPATH') || exit;

const NICO_DASH_NAMESPACE   = 'nico/v1';
const NICO_DASH_TOKEN_OPT   = 'nico_dashboard_api_token';
const NICO_DASH_TOKEN_HEAD  = 'X-Nico-Dashboard-Token';
const NICO_JSONLD_META_KEY  = 'nico_article_jsonld';
const NICO_DASH_PAGE_SLUG   = 'nico-dashboard-token';

/* =============================================================================
 * 1. JSON-LD メタの登録（REST 経由・メタボックス両方からこのキーを読み書き）
 * ========================================================================== */
add_action('init', function () {
    register_post_meta('post', NICO_JSONLD_META_KEY, [
        'type'          => 'string',
        'single'        => true,
        'show_in_rest'  => true,
        'auth_callback' => function () {
            return current_user_can('edit_posts');
        },
        'sanitize_callback' => 'nico_dash_sanitize_jsonld',
    ]);
});

/**
 * JSON-LD 値のサニタイズ。妥当な JSON でなければ空文字に落とす（壊れた構造化データを出力しない）。
 * 空文字は「未設定 = 動的生成にフォールバック」を意味するので許可。
 */
function nico_dash_sanitize_jsonld($value): string
{
    $value = is_string($value) ? trim($value) : '';
    if ($value === '') {
        return '';
    }
    $decoded = json_decode($value, true);
    if ($decoded === null && json_last_error() !== JSON_ERROR_NONE) {
        // 不正 JSON は保存しない（既存値が消えるのを避けたいので、ここでは空を返す＝呼び出し側で検証する）
        return '';
    }
    // 正規化して保存（最小化・Unicode/スラッシュをエスケープしない）
    return wp_json_encode($decoded, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
}

/* =============================================================================
 * 2. wp_head で保存済み JSON-LD を出力
 * ========================================================================== */
add_action('wp_head', function () {
    if (!is_singular('post')) {
        return;
    }
    $post_id = get_queried_object_id();
    $jsonld  = (string) get_post_meta($post_id, NICO_JSONLD_META_KEY, true);
    if ($jsonld === '') {
        return; // 未設定 → 既存 02 の動的生成に任せる
    }
    echo '<script type="application/ld+json">' . $jsonld . '</script>' . "\n";
}, 5);

/* -----------------------------------------------------------------------------
 * 02 連携: custom JSON-LD を持つ記事があるかどうかを判定するヘルパ。
 * 既存 WPCode 02 の `nico_render_article_json_ld()` 冒頭に次の1行を足すと二重出力を防げる:
 *
 *     if ( function_exists('nico_dash_has_custom_jsonld') && nico_dash_has_custom_jsonld() ) return '';
 * -------------------------------------------------------------------------- */
function nico_dash_has_custom_jsonld(?int $post_id = null): bool
{
    $post_id = $post_id ?: get_queried_object_id();
    if (!$post_id) {
        return false;
    }
    return (string) get_post_meta($post_id, NICO_JSONLD_META_KEY, true) !== '';
}

/* =============================================================================
 * 3. REST 名前空間 nico/v1
 * ========================================================================== */
add_action('rest_api_init', function () {
    register_rest_route(NICO_DASH_NAMESPACE, '/stats', [
        'methods'             => 'GET',
        'callback'            => 'nico_dash_route_stats',
        'permission_callback' => 'nico_dash_check_token',
    ]);
    register_rest_route(NICO_DASH_NAMESPACE, '/recent-articles', [
        'methods'             => 'GET',
        'callback'            => 'nico_dash_route_recent_articles',
        'permission_callback' => 'nico_dash_check_token',
    ]);
    register_rest_route(NICO_DASH_NAMESPACE, '/healthz', [
        'methods'             => 'GET',
        'callback'            => 'nico_dash_route_healthz',
        'permission_callback' => 'nico_dash_check_token',
    ]);
    register_rest_route(NICO_DASH_NAMESPACE, '/article/(?P<id>\d+)', [
        'methods'             => 'GET',
        'callback'            => 'nico_dash_route_get_article',
        'permission_callback' => 'nico_dash_check_token',
    ]);
    register_rest_route(NICO_DASH_NAMESPACE, '/article/(?P<id>\d+)/jsonld', [
        'methods'             => 'POST',
        'callback'            => 'nico_dash_route_save_jsonld',
        'permission_callback' => 'nico_dash_check_token',
    ]);
});

function nico_dash_check_token(WP_REST_Request $request): bool
{
    $stored = (string) get_option(NICO_DASH_TOKEN_OPT, '');
    if ($stored === '') {
        return false;
    }
    $provided = $request->get_header(NICO_DASH_TOKEN_HEAD);
    if (!is_string($provided) || $provided === '') {
        $provided = $request->get_header(strtolower(NICO_DASH_TOKEN_HEAD));
    }
    if (!is_string($provided) || $provided === '') {
        return false;
    }
    return hash_equals($stored, $provided);
}

function nico_dash_route_stats(): WP_REST_Response
{
    $counts = wp_count_posts('post');

    // JSON-LD 設定済み件数（meta が空でない post）
    $with_jsonld = (new WP_Query([
        'post_type'      => 'post',
        'post_status'    => ['publish', 'draft', 'pending', 'future', 'private'],
        'posts_per_page' => -1,
        'fields'         => 'ids',
        'no_found_rows'  => true,
        'meta_query'     => [[
            'key'     => NICO_JSONLD_META_KEY,
            'value'   => '',
            'compare' => '!=',
        ]],
    ]))->found_posts;

    return new WP_REST_Response([
        'counts' => [
            'publish' => (int) ($counts->publish ?? 0),
            'draft'   => (int) ($counts->draft ?? 0),
            'pending' => (int) ($counts->pending ?? 0),
            'future'  => (int) ($counts->future ?? 0),
        ],
        'with_jsonld'  => (int) $with_jsonld,
        'generated_at' => current_time('c'),
    ]);
}

function nico_dash_route_recent_articles(): WP_REST_Response
{
    $query = new WP_Query([
        'post_type'      => 'post',
        'post_status'    => ['draft', 'pending', 'future', 'publish', 'private'],
        'posts_per_page' => 20,
        'orderby'        => 'modified',
        'order'          => 'DESC',
        'no_found_rows'  => true,
    ]);

    $items = [];
    foreach ($query->posts as $p) {
        if (!$p instanceof WP_Post) {
            continue;
        }
        $jsonld = (string) get_post_meta($p->ID, NICO_JSONLD_META_KEY, true);
        $items[] = [
            'id'          => (int) $p->ID,
            'title'       => get_the_title($p),
            'status'      => $p->post_status,
            'modified'    => mysql2date('c', $p->post_modified),
            'slug'        => $p->post_name,
            'permalink'   => (string) get_permalink($p),
            'edit_link'   => (string) get_edit_post_link($p->ID, 'raw'),
            'has_jsonld'  => $jsonld !== '',
            'categories'  => wp_get_post_categories($p->ID, ['fields' => 'names']),
        ];
    }
    return new WP_REST_Response(['items' => $items, 'generated_at' => current_time('c')]);
}

function nico_dash_route_healthz(): WP_REST_Response
{
    return new WP_REST_Response([
        'ok'           => true,
        'wp_version'   => get_bloginfo('version'),
        'generated_at' => current_time('c'),
    ]);
}

function nico_dash_route_get_article(WP_REST_Request $request): WP_REST_Response
{
    $id   = (int) $request['id'];
    $post = get_post($id);
    if (!$post instanceof WP_Post || $post->post_type !== 'post') {
        return new WP_REST_Response(['error' => 'article not found'], 404);
    }
    return new WP_REST_Response([
        'id'         => (int) $post->ID,
        'title'      => $post->post_title,
        'status'     => $post->post_status,
        'slug'       => $post->post_name,
        'permalink'  => (string) get_permalink($post),
        'edit_link'  => (string) get_edit_post_link($post->ID, 'raw'),
        'content'    => $post->post_content,
        'excerpt'    => $post->post_excerpt,
        'categories' => wp_get_post_categories($post->ID, ['fields' => 'names']),
        'jsonld'     => (string) get_post_meta($post->ID, NICO_JSONLD_META_KEY, true),
        'modified'   => mysql2date('c', $post->post_modified),
    ]);
}

/**
 * 記事の JSON-LD を保存（ダッシュボードからの直接挿入 / Mac mini 生成結果の書き込み）。
 * 不正な JSON は 400 で弾く（既存値は壊さない）。
 */
function nico_dash_route_save_jsonld(WP_REST_Request $request): WP_REST_Response
{
    $id   = (int) $request['id'];
    $post = get_post($id);
    if (!$post instanceof WP_Post || $post->post_type !== 'post') {
        return new WP_REST_Response(['error' => 'article not found'], 404);
    }

    $body   = $request->get_json_params();
    $jsonld = is_array($body) ? ($body['jsonld'] ?? null) : null;
    if (!is_string($jsonld)) {
        return new WP_REST_Response(['error' => '`jsonld` (string) required'], 400);
    }

    $jsonld = trim($jsonld);
    if ($jsonld !== '') {
        $decoded = json_decode($jsonld, true);
        if ($decoded === null && json_last_error() !== JSON_ERROR_NONE) {
            return new WP_REST_Response([
                'error'      => 'invalid JSON',
                'json_error' => json_last_error_msg(),
            ], 400);
        }
        $jsonld = wp_json_encode($decoded, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }

    update_post_meta($id, NICO_JSONLD_META_KEY, wp_slash($jsonld));

    return new WP_REST_Response([
        'id'           => $id,
        'saved'        => true,
        'is_empty'     => $jsonld === '',
        'bytes'        => strlen($jsonld),
        'generated_at' => current_time('c'),
    ]);
}

/* =============================================================================
 * 4. 記事編集画面の JSON-LD メタボックス
 * ========================================================================== */
add_action('add_meta_boxes', function () {
    add_meta_box(
        'nico-article-jsonld',
        'JSON-LD 構造化データ',
        'nico_dash_render_metabox',
        'post',
        'normal',
        'default'
    );
});

function nico_dash_render_metabox(WP_Post $post): void
{
    $jsonld = (string) get_post_meta($post->ID, NICO_JSONLD_META_KEY, true);
    wp_nonce_field('nico_dash_save_jsonld', 'nico_dash_jsonld_nonce');
    echo '<p class="description">この記事の <code>application/ld+json</code> を保存します。値があれば既存の動的生成より優先して <code>wp_head</code> に出力されます。空にすると従来の動的生成に戻ります。</p>';
    echo '<textarea name="' . esc_attr(NICO_JSONLD_META_KEY) . '" rows="14" style="width:100%;font-family:monospace;font-size:12px;" spellcheck="false" placeholder="{ &quot;@context&quot;: &quot;https://schema.org&quot;, &quot;@type&quot;: &quot;Article&quot;, ... }">'
        . esc_textarea($jsonld) . '</textarea>';
    echo '<p id="nico-jsonld-validate" class="description"></p>';
    // 簡易バリデーション（保存前にブラウザで JSON の妥当性を可視化）
    echo '<script>(function(){var ta=document.currentScript.previousElementSibling;var box=document.querySelector("textarea[name=\'' . esc_js(NICO_JSONLD_META_KEY) . '\']");var msg=document.getElementById("nico-jsonld-validate");if(!box||!msg)return;function chk(){var v=box.value.trim();if(!v){msg.textContent="(空: 動的生成にフォールバック)";msg.style.color="#666";return;}try{JSON.parse(v);msg.textContent="✓ JSON OK";msg.style.color="#155724";}catch(e){msg.textContent="✗ JSON エラー: "+e.message;msg.style.color="#c00";}}box.addEventListener("input",chk);chk();})();</script>';
}

add_action('save_post_post', function (int $post_id) {
    if (defined('DOING_AUTOSAVE') && DOING_AUTOSAVE) {
        return;
    }
    if (!isset($_POST['nico_dash_jsonld_nonce']) ||
        !wp_verify_nonce(sanitize_text_field(wp_unslash($_POST['nico_dash_jsonld_nonce'])), 'nico_dash_save_jsonld')) {
        return;
    }
    if (!current_user_can('edit_post', $post_id)) {
        return;
    }
    if (!array_key_exists(NICO_JSONLD_META_KEY, $_POST)) {
        return;
    }
    $raw = (string) wp_unslash($_POST[NICO_JSONLD_META_KEY]);
    // register_post_meta の sanitize_callback が JSON 検証・正規化を行う
    update_post_meta($post_id, NICO_JSONLD_META_KEY, $raw);
});

/* =============================================================================
 * 5. 管理画面: ダッシュボード API トークン
 * ========================================================================== */
add_action('admin_menu', function () {
    add_submenu_page(
        'edit.php', // 「投稿」メニュー配下
        'ダッシュボード API トークン',
        'ダッシュボード API',
        'manage_options',
        NICO_DASH_PAGE_SLUG,
        'nico_dash_render_settings_page'
    );
});

function nico_dash_render_settings_page(): void
{
    if (!current_user_can('manage_options')) {
        wp_die('権限がありません。');
    }

    $regenerated = false;
    if (isset($_POST['nico_dash_regen_token']) && check_admin_referer('nico_dash_token_regen')) {
        update_option(NICO_DASH_TOKEN_OPT, nico_dash_generate_token());
        $regenerated = true;
    }

    $token = (string) get_option(NICO_DASH_TOKEN_OPT, '');
    if ($token === '') {
        $token = nico_dash_generate_token();
        update_option(NICO_DASH_TOKEN_OPT, $token);
    }
    ?>
    <div class="wrap">
        <h1>nico-wellness Dashboard API トークン</h1>
        <?php if ($regenerated): ?>
            <div class="notice notice-success"><p>トークンを再生成しました。Cloudflare Pages の <code>WP_DASHBOARD_TOKEN</code> Secret を更新してください。</p></div>
        <?php endif; ?>
        <p>外部ダッシュボード(Cloudflare Pages)から WP REST API にアクセスするための認証トークンです。Cloudflare Pages の環境変数 <code>WP_DASHBOARD_TOKEN</code> に設定してください。</p>
        <table class="form-table">
            <tr>
                <th>現在のトークン</th>
                <td>
                    <input type="text" readonly value="<?php echo esc_attr($token); ?>" style="width:100%;font-family:monospace;" onclick="this.select();">
                    <p class="description">クリックで全選択 → コピー。</p>
                </td>
            </tr>
            <tr>
                <th>認証ヘッダ</th>
                <td><code><?php echo esc_html(NICO_DASH_TOKEN_HEAD); ?>: &lt;トークン&gt;</code></td>
            </tr>
            <tr>
                <th>エンドポイント</th>
                <td><ul style="margin:0;">
                    <li><code><?php echo esc_html(rest_url(NICO_DASH_NAMESPACE . '/healthz')); ?></code></li>
                    <li><code><?php echo esc_html(rest_url(NICO_DASH_NAMESPACE . '/stats')); ?></code></li>
                    <li><code><?php echo esc_html(rest_url(NICO_DASH_NAMESPACE . '/recent-articles')); ?></code></li>
                </ul></td>
            </tr>
        </table>
        <form method="post" style="margin-top:1.5rem;">
            <?php wp_nonce_field('nico_dash_token_regen'); ?>
            <button type="submit" name="nico_dash_regen_token" class="button button-secondary"
                onclick="return confirm('トークンを再生成しますか? Cloudflare Pages の Secret も更新が必要です。');">
                トークンを再生成
            </button>
        </form>
        <h2>動作テスト</h2>
        <pre style="background:#f0f0f0;padding:.8em;overflow-x:auto;">curl -i -H "<?php echo esc_html(NICO_DASH_TOKEN_HEAD); ?>: &lt;トークン&gt;" \
  <?php echo esc_html(rest_url(NICO_DASH_NAMESPACE . '/healthz')); ?></pre>
    </div>
    <?php
}

function nico_dash_generate_token(): string
{
    try {
        return bin2hex(random_bytes(32));
    } catch (\Exception $e) {
        return wp_generate_password(64, false, false);
    }
}
