# nico wellness Site Handoff

作成日: 2026-06-09  
対象ドメイン: `nico-wellness.com`  
対象リポジトリ: `/Users/asa/Documents/Codex/2026-05-27/1-ai-1-studio-wordpress-xserver`

## 目的

Phase 1 では、既存のメインサイトを STUDIO のまま維持し、記事エリアだけ WordPress で公開する。

最優先の要件:

1. `https://nico-wellness.com/` は STUDIO のまま維持する。
2. `/clinic`、`/doctor` など `/article/` 以外の通常ページも STUDIO のまま維持する。
3. `https://nico-wellness.com/article/` は WordPress の記事一覧にする。
4. `https://nico-wellness.com/article/.../` は WordPress の記事詳細にする。
5. SEO上、記事公開URLはサブドメインではなく、メインドメイン配下 `/article/` に統一する。
6. Google Workspace のメール設定は維持する。
7. WordPress管理画面、REST API、プレビューは編集作業に必要なので、STUDIOを壊さずWordPressへ届くようにする。

重要: `/article/` と `/articles/` を混同しない。現実装は単数の `/article/`。

## 全体構成

- ドメイン: `nico-wellness.com`
- DNS: Cloudflare
- メインサイト: STUDIO
- 記事・WordPress: Xserver
- WordPress内部到達用サブドメイン: `wp.nico-wellness.com`
- WordPress公開URL: `https://nico-wellness.com/article/...`
- Worker名: `nico-article-proxy`

Cloudflare Worker がリクエストを振り分ける。

- `/`、`/clinic`、`/doctor` など通常ページ: STUDIO
- `/article/`、記事詳細、カテゴリ、WP管理系、WPアセット、REST API、プレビュー: WordPress / Xserver

## もともとの工程 1-23

1. WordPress移行方針を決める。
   - 公開URLは `nico-wellness.com/article/...`。
   - `wp.nico-wellness.com` は origin / 管理用の補助に留める。
   - SEO上、記事をサブドメイン公開しない。

2. Xserver側に `nico-wellness.com` を追加する。
   - Xserver上に本番ドメイン用の領域を作る。
   - 既存STUDIOにはまだ影響させない。

3. Xserver側で動作確認用 check-domain を使える状態にする。
   - 過去に `nico-wellness-com.check-xserver.jp` を暫定確認用として使っていた。

4. WordPressを Xserver の `public_html` 直下にインストールする。
   - 本番ドメインのドキュメントルートに WordPress を置く。

5. SWELLを有効化・ライセンス認証する。
   - 記事サイト側テーマとして SWELL を使用する。

6. パーマリンクを `/article/%postname%/` に設定する。
   - 記事詳細URLを `https://nico-wellness.com/article/slug/` にする。

7. プラグインを導入する。
   - Advanced Custom Fields
   - SEO SIMPLE PACK
   - WPCode / Insert Headers and Footers
   - Xserver TypeSquare Webfonts
   - Akismet など

8. テーマカスタマイズを行う。
   - 記事リンクで使うヘッダー・フッターは調整済み。
   - メインサイト側の本格的なWordPress化は Phase 1 では未着手。

9. Cloudflareに既存DNS全件を移植する。
   - `A @` は STUDIO IP を維持し、Proxied にする。
   - `A wp` は Xserver IP に向け、DNS only にする。
   - MX / SPF / DKIM などメール関連をコピーする。

9.5. `wp-config.php` から check-domain 固定の `WP_HOME` / `WP_SITEURL` を外す、または本番ドメイン用に調整する。
   - Phase 1 公開時点では `https://nico-wellness.com` を正にする。
   - Cloudflare経由HTTPSをWordPressが認識できるようにする。

10. Squarespace / Google Domains 側でネームサーバーを Cloudflare に変更する。
    - Google Workspace 管理の警告が出るが、CloudflareにMX/SPF/DKIMが正しく移植されていればメールは維持できる。

11. Cloudflare Origin Certificate を発行して Xserver に導入する。
    - Xserver無料SSLがすぐ使えない場合の origin HTTPS 対策。
    - Workerが `wp.nico-wellness.com` のHTTP originへ回している間は必須ではないが、長期構成ではHTTPS originが望ましい。

12. Cloudflare Origin Rules または Worker を設定する。
    - `/article/*` とWordPress関連パスだけ Xserver / WordPress に向ける。
    - それ以外は STUDIO のまま。
    - 現在は Origin Rules ではなく Cloudflare Worker で実装している。

13. Cloudflare SSL/TLS モードを Full (strict) にする。
    - Origin Certificate 導入後の長期安定構成。
    - origin HTTP を使う構成では Full (strict) の最終形とは異なる。

14. 動作確認を行う。
    - `/` は STUDIO。
    - `/article/` は WordPress。
    - `/article/slug/` は WordPress。
    - `/wp-content/...` の CSS/JS は WordPress。
    - `/wp-json/...` は WordPress REST API。
    - WPログイン、WP管理画面、プレビューが動く。
    - メール送受信DNSは維持。

15. Google Search Console 登録・サイトマップ送信。
    - WordPress記事公開後に実施。

16. 記事公開開始。
    - 公開後、SEO作業を開始する。
    - メインサイトは別途 WordPress 上に下書きで構築中。

17. Phase 3 で Worker / Origin Rules の `/article/` 特別扱いを削除する。
    - メインサイトも WordPress へ切り替える段階。

18. Phase 3 で `A @` を STUDIO IP から Xserver IP へ変更する。

19. Phase 3 で WordPress固定ページを一斉公開する。

20. Phase 3 で STUDIO を解約する。

21. Phase 3 で XserverサーバーパネルのDNS設定に全レコードを登録する。
    - A / MX / SPF / DKIM など。

22. Phase 3 で Squarespaceのネームサーバーを Cloudflare から Xserver NS へ変更する。

23. Phase 3 で Xserver無料独自SSLを発行し、Cloudflare Origin Certificate を削除する。
    - その後 Cloudflare からドメイン削除。

## 現在の進捗

完了または概ね完了:

- Xserverに `nico-wellness.com` は追加済み。
- Xserver上のWordPressは稼働済み。
- SWELLは有効。
- Cloudflare zone は有効化済み。
- Squarespace / Google Domains 側のネームサーバーは Cloudflare に変更済み。
- Cloudflare DNS に STUDIO / WordPress / Google Workspace 関連レコードを設定済み。
- Cloudflare Worker `nico-article-proxy` を作成済み。
- `/article/` と記事詳細が WordPress HTML を返すことを確認済み。
- `/wp-content/...` のCSS/JSがWordPress側から返ることを確認済み。
- トップ `/` はSTUDIOのHTMLを返すことを確認済み。
- MX / SPF / DKIM / DMARC は Cloudflare DNS 上で維持している。
- WordPressログインは一度Cookie問題を直してログイン可能になった。
- 全記事の公開と主要修正は実施済み。

未完了または要確認:

- `nico-wellness.com/*` をWorkerルートに追加した後の最終動作確認。
- WordPress固定ページプレビューURLがWorker経由でWPに届くか。
- WPCode `ヘッダー/フッター` スニペットのスコープ整理。
- 空白固定ページプレビューで、STUDIOが出ているのか、WP側で余計なコードが出ているのかの切り分け。
- Cloudflare Origin Certificate / Xserver無料SSL / Full strict の長期構成整理。
- Google Search Console / サイトマップ送信。
- Phase 3 のメインサイト完全WP化。

## Cloudflare DNS

主要レコードの考え方:

```text
A @    -> STUDIO側IP / Proxied
CNAME www -> nico-wellness.com / Proxied
A wp   -> Xserver IP / DNS only
MX     -> Google Workspace系 / DNS only
TXT SPF / DKIM / DMARC -> Google Workspace系を維持
```

過去確認時点の代表値:

```text
A nico-wellness.com -> 34.111.141.225 / Proxied
A wp.nico-wellness.com -> 85.131.221.59 / DNS only
CNAME www -> nico-wellness.com / Proxied
MX nico-wellness.com -> smtp.google.com / DNS only
```

注意:

- メールは Google Workspace。DNS変更時に MX / SPF / DKIM / DMARC を壊さない。
- `wp.nico-wellness.com` はSEO公開用ではなく、Workerの `resolveOverride` / origin 到達用。

## Cloudflare Worker

Worker名:

```text
nico-article-proxy
```

現在の役割:

- `/article/` 配下を WordPress へ送る。
- `/wp-admin/`、`/wp-login.php`、`/wp-content/`、`/wp-includes/`、`/wp-json/`、`/xmlrpc.php` を WordPress へ送る。
- WordPressプレビューURLを WordPress へ送る。
- 通常ページはSTUDIOへ素通しする。
- WordPressから返るHTML/CSS/JS/JSON/XML内のURLを `https://nico-wellness.com` に書き換える。

Workerルート:

```text
nico-wellness.com/*
```

この全体ルートが必要な理由:

WordPress固定ページプレビューURLは `/article/` 配下ではなく、以下のように `/` にクエリが付いた形になることがある。

```text
https://nico-wellness.com/?page_id=9&preview=true
```

Workerルートが `/article*` などだけだと、このURLはWorkerに届かず、STUDIOへ流れる。  
`nico-wellness.com/*` で全リクエストを一度Workerに通し、Worker内で `/article/` とWP関連とプレビューだけWordPressへ流す。

重要: `nico-wellness.com/*` を入れても、Workerコードが保守的なら全ページをWPにするわけではない。

期待される振り分け:

```text
https://nico-wellness.com/                         -> STUDIO
https://nico-wellness.com/clinic                   -> STUDIO
https://nico-wellness.com/doctor                   -> STUDIO
https://nico-wellness.com/article/                 -> WordPress
https://nico-wellness.com/article/example/         -> WordPress
https://nico-wellness.com/wp-admin/                -> WordPress
https://nico-wellness.com/wp-login.php             -> WordPress
https://nico-wellness.com/wp-json/wp/v2            -> WordPress REST API
https://nico-wellness.com/?page_id=9&preview=true  -> WordPress preview
```

Workerコードの現行方針:

```js
const ORIGIN_RESOLVE_HOST = 'wp.nico-wellness.com';
const PUBLIC_HOST = 'nico-wellness.com';
const PUBLIC_ORIGIN = `https://${PUBLIC_HOST}`;

const WP_PROXY_PATHS = [
  '/article',
  '/wp-content/',
  '/wp-includes/',
  '/wp-json/',
  '/wp-admin/',
  '/wp-login.php',
  '/xmlrpc.php',
];
```

`shouldProxy(url)` は以下をWordPressへ流す:

- `/article`
- `/article/` 配下
- `preview=true`
- `preview_id`
- `preview_nonce`
- `WP_PROXY_PATHS` に一致するパス

`shouldProxy(url)` に一致しない場合は `fetch(request)` でSTUDIOへ素通し。

注意:

- Workerで `Set-Cookie` を雑に書き換えない。複数の `Set-Cookie` が1本につぶれるとWordPressログインが壊れる。
- 過去に `rewriteSetCookie()` を入れてCookie問題が出た。最終的にこれを外してログイン可能になった。
- `content-security-policy`、`content-security-policy-report-only`、`x-frame-options` はWordPressレスポンス側で削除している。
- `Location` ヘッダーと本文中URLは `rewriteUrl()` / `rewriteText()` で本番ドメインへ書き換える。

## WordPress wp-config.php

本番運用思想:

```php
if ( isset( $_SERVER['HTTP_X_FORWARDED_PROTO'] ) && $_SERVER['HTTP_X_FORWARDED_PROTO'] === 'https' ) {
	$_SERVER['HTTPS'] = 'on';
}

define('WP_HOME','https://nico-wellness.com');
define('WP_SITEURL','https://nico-wellness.com');
define( 'FORCE_SSL_ADMIN', true );
define( 'WP_ENVIRONMENT_TYPE', 'production' );
```

注意:

- DB名、DBユーザー、DBパスワード、認証キー、saltなどの秘密情報は引き継ぎ資料に書かない。
- `check-xserver.jp` 固定の `WP_HOME` / `WP_SITEURL` が残っていると本番URLやCookie、REST、プレビューが不安定になる。
- `HTTP_X_FORWARDED_PROTO=https` を受けて `$_SERVER['HTTPS']='on'` にすることで、Cloudflare経由HTTPSをWordPressに認識させる。

## WordPress REST API / 認証情報の探し方

この移行ツールは WordPress REST API を使う。  
認証情報の値そのものは資料に書かない。どこを見るか、どう渡すかだけを明記する。

REST API設定はリポジトリ内の以下を見る。

```text
config.yml
config.example.yml
src/wordpress.js
README.md
```

設定キー:

```yaml
wordpress:
  endpoint: "http://nico-wellness-com.check-xserver.jp/wp-json/wp/v2"
  username_env: "WP_USERNAME"
  application_password_env: "WP_APPLICATION_PASSWORD"
```

現状の `config.yml` / `config.example.yml` は古い check-domain endpoint を指している可能性がある。  
本番確認では以下も見る。

```text
https://nico-wellness.com/wp-json/wp/v2
```

認証情報は環境変数で渡す。

```bash
export WP_USERNAME="WordPressユーザー名"
export WP_APPLICATION_PASSWORD="WordPressアプリケーションパスワード"
```

RESTクライアント実装は `src/wordpress.js`。  
Basic認証で以下を送っている。

```js
authorization: `Basic ${Buffer.from(`${this.username}:${this.password}`).toString("base64")}`
```

REST API確認時の注意:

- `/wp-json/` がWorkerでWordPressへ流れている必要がある。
- WordPress側でアプリケーションパスワードが有効である必要がある。
- Xserverやセキュリティ設定でREST API制限が入っていると認証に失敗する可能性がある。
- 401の場合はユーザー名・アプリケーションパスワード・REST制限を確認する。
- 403の場合はXserverセキュリティ、Cloudflare、Worker、WordPressプラグインの制限を切り分ける。
- 認証情報の実値は、ユーザー本人または安全な秘密情報管理場所から取得する。会話ログや引き継ぎMarkdownには書かない。

REST関連のコード:

```text
src/wordpress.js
src/cli.js
src/import-google-docs.js
src/import-studio-images.js
src/build-article-index.js
tools/fix-article-h2-numbering.mjs
tools/remove-plain-toc.mjs
tools/apply-reviewer-comments.mjs
tools/publish-article-posts.mjs
tools/set-featured-image-all-posts.mjs
```

## WordPressテーマ・プラグイン

テーマ:

```text
SWELL
```

主なプラグイン:

- WPCode / Insert Headers and Footers
- SEO SIMPLE PACK
- Advanced Custom Fields
- Xserver TypeSquare Webfonts
- Akismet

WPCodeで記事一覧・記事詳細・カテゴリ・ヘッダー/フッターなどを制御している。

## WPCodeスニペット

ローカル控え:

```text
wpcode-snippets/01-nico-article-detail-style.php
wpcode-snippets/02-nico-profile-shortcodes.php
wpcode-snippets/03-nico-cta-shortcode.php
wpcode-snippets/04-nico-access-shortcode.php
wpcode-snippets/05-nico-article-index-style.php
nico-category-archive-style.php
```

### 記事一覧

対象: `/article/` 固定ページ  
ローカル控え: `wpcode-snippets/05-nico-article-index-style.php`

条件:

```php
if ( ! is_page( 'article' ) ) {
	return;
}
```

このスニペットは `/article/` 以外には出ない想定。

### 記事詳細

対象: 投稿詳細と `nico_profile`  
ローカル控え: `wpcode-snippets/01-nico-article-detail-style.php`

条件:

```php
if ( ! is_singular( array( 'post', 'nico_profile' ) ) ) {
	return;
}
```

注意:

- 空白の「投稿」プレビューは `single-post` なので、このスニペットが出るのは現状仕様。
- 空白の「固定ページ」プレビューにこのスニペットが出るなら、別の原因を疑う。

### カテゴリアーカイブ

対象: カテゴリーアーカイブ  
ローカル控え: `nico-category-archive-style.php`

条件:

```php
if ( ! is_category() ) {
	return;
}
```

対象例:

```text
https://nico-wellness.com/article/category/news/
```

### プロフィール / 監修者ショートコード

ローカル控え: `wpcode-snippets/02-nico-profile-shortcodes.php`

内容:

- `nico_profile` カスタム投稿タイプ
- 監修者・執筆者プロフィールカード
- 記事JSON-LD
- ACF連携

### CTA / アクセス

ローカル控え:

```text
wpcode-snippets/03-nico-cta-shortcode.php
wpcode-snippets/04-nico-access-shortcode.php
```

ショートコードとして呼び出された場所にだけ表示される想定。

### ヘッダー / フッター

注意すべきスニペット。  
WPCode管理画面では `ヘッダー/フッター` という名前で存在していた。過去の公開HTMLでは以下のようなCSSが出ていた。

```html
<style class="wpcode-css-snippet">
```

この中で以下のようなグローバルセレクタが使われていた。

```css
.l-header,
.l-header.is-fixed,
.l-header[data-spfix="1"],
.l-header[data-pcfix="1"] {
  ...
}
```

このCSSは `#body_wrap.page-id-76` や `#body_wrap.single-post` などでスコープされていない。  
そのため、WP側で表示される空白固定ページやプレビューにもSWELLヘッダー・フッター上書きが効く可能性がある。

要確認:

- `ヘッダー/フッター` スニペット全文
- Code Type が CSS Snippet か PHP Snippet か
- Location が Site Wide Header か Run Everywhere か
- 条件分岐があるか
- `/article/` 関連だけに限定できているか

望ましい方針:

- `/article/` 記事一覧
- 記事詳細 `single-post`
- カテゴリアーカイブ `is_category()`
- WPプレビューで必要な範囲

上記以外の固定ページ編集・プレビューには、記事用ヘッダー/フッターCSSを効かせない。

## WordPressプレビュー問題

ユーザーが管理画面で固定ページプレビューを開くと、STUDIO画面が開く現象があった。

確認されたURL:

```text
https://nico-wellness.com/?page_id=9&preview=true
```

このURLのパスは `/`。  
`/article/` ではないため、Workerルートが `/article*` などだけだとWorkerを通らずSTUDIOへ行く。

解決方針:

1. Cloudflare Workerルートに `nico-wellness.com/*` を追加する。
2. Workerコード内で `preview=true` / `preview_id` / `preview_nonce` を検出する。
3. 該当するプレビューリクエストだけ WordPress へ流す。
4. 通常の `/`、`/clinic`、`/doctor` などはSTUDIOへ素通しする。

この現象は「WPCodeで空白ページに既存コーディングが出ている」問題とは別。  
まずURLがWordPressまで届いているかを切り分ける。

切り分け:

- プレビューURLがSTUDIOに行く: Workerルーティング問題の可能性が高い。
- WP側でプレビューは開くが、空白ページなのに記事用デザインが出る: WPCode / テーマスコープ問題の可能性が高い。

## 記事側で実施済みの作業

記事一覧:

- `/article/` のデザインを調整。
- SPの記事タイトルフォントサイズが小さすぎる問題を修正。
- 記事一覧左paddingが効かない問題を調査・修正。
- 一時的なレイアウト崩れが発生したが、その後修正。
- 最新投稿ブロックのGUI設定で、投稿コンテンツ、投稿日、投稿者名、アイキャッチ表示を調整。
- 投稿者と日付を横並びにするため、CSS/JSで整形する方針。

記事詳細:

- 目次デザインを調整。
  - 文字を小さくした。
  - 背景をグレーにした。
  - 「目次」の帯を削除。
- 記事タイトル、カテゴリ、投稿日、アイキャッチ、本文幅を記事用に調整。

全記事:

- H2冒頭の `1` などナンバリング削除。
- 監修医チェック由来の不自然な文言を修正。
- プレーンテキストで入っていた目次を確認し、該当箇所を削除。
- 記事公開を実施。
- 全記事に指定アイキャッチを設定。

指定アイキャッチ:

```text
https://nico-wellness.com/wp-content/uploads/2026/06/s-5712x4284_v-frms_webp_dec89709-1d40-40d4-9bf7-9f114ff6b50a-1-1.jpg
```

## ローカルツール / 出力

主なスクリプト:

```text
src/cli.js
src/import-google-docs.js
src/import-studio-images.js
src/build-article-index.js
src/clean-post-content-structure.js
src/apply-profiles.js
src/migrate-profiles-to-shortcode.js
src/set-all-reviewers.js
tools/fix-article-h2-numbering.mjs
tools/remove-plain-toc.mjs
tools/apply-reviewer-comments.mjs
tools/publish-article-posts.mjs
tools/set-featured-image-all-posts.mjs
tools/audit-article-posts.mjs
```

バックアップ出力:

```text
output/h2-numbering-backup-2026-06-01T10-57-07-919Z.json
output/plain-toc-backup-2026-06-01T12-45-57-916Z.json
output/reviewer-comment-backup-2026-06-01T11-02-40-141Z.json
output/publish-status-backup-2026-06-01T11-04-06-059Z.json
output/featured-image-backup-2026-06-02T07-39-47-487Z.json
output/shortcode-update-backup-2026-06-01T01-13-20-437Z.json
```

コメント付き記事HTML:

```text
output/commented-posts/
```

## 確認コマンド

トップがSTUDIOか:

```bash
curl -I https://nico-wellness.com/
```

期待:

- `content-type: text/html;charset=utf-8`
- `via: 1.1 google`
- STUDIO由来のHTML

記事一覧がWPか:

```bash
curl -I https://nico-wellness.com/article/
```

期待:

- `content-type: text/html; charset=UTF-8`
- `Link: <https://nico-wellness.com/wp-json/>`
- WordPress由来のHTML

記事詳細がWPか:

```bash
curl -I https://nico-wellness.com/article/mouthpiece-vs-wire/
```

REST APIがWPへ届くか:

```bash
curl -I https://nico-wellness.com/wp-json/wp/v2
```

WP CSSが正しいContent-Typeで返るか:

```bash
curl -I https://nico-wellness.com/wp-content/themes/swell/build/css/main.css
```

期待:

- `content-type: text/css`

WP JSが正しいContent-Typeで返るか:

```bash
curl -I https://nico-wellness.com/wp-content/themes/swell/build/js/main.min.js
```

期待:

- `application/javascript` または `text/javascript`

HTML内のWPCode確認:

```bash
curl --compressed -L -s https://nico-wellness.com/article/ -o /tmp/nico-article.html
rg -n "wpcode-css-snippet|nico article|l-header|body_wrap" /tmp/nico-article.html
```

プレビュー問題確認:

```bash
curl -I 'https://nico-wellness.com/?page_id=9&preview=true'
```

ただしログインCookieやnonceが必要な場合、curlでは実際の管理画面プレビューを完全には再現できない。  
ブラウザのDevToolsで以下を見る。

- Request URL
- Status Code
- Remote Address
- Response Headers
- 実際にSTUDIO HTMLかWordPress HTMLか

## 重要な既知問題と対応履歴

### 1. WorkerのCookie書き換えでログイン不能

症状:

- WordPressログイン時に「Cookieがブロックされているか、お使いのブラウザーで未対応」というエラー。
- `wordpress_test_cookie` は存在するがログインできない。

原因:

- Workerで `Set-Cookie` を `headers.get('set-cookie')` して `headers.set('set-cookie', ...)` する実装が、複数Cookieを1本に潰していた可能性が高い。

対応:

- `rewriteSetCookie()` を外す。
- WordPressが返す複数 `Set-Cookie` をそのまま通す。

### 2. WPログイン / 管理画面リダイレクトループ

調査済み:

- `home` / `siteurl` はDB上で `http://nico-wellness.com` だった時期がある。
- `wp-config.php` で `WP_HOME` / `WP_SITEURL` を `https://nico-wellness.com` に定義。
- `HTTP_X_FORWARDED_PROTO=https` をもとに `$_SERVER['HTTPS']='on'` を追加。

注意:

- `.htaccess` は根拠なく変更しない。
- Xserverセキュリティ設定を当てずっぽうで触らない。
- Cloudflare / Worker / wp-config / DB option を対応させて検証する。

### 3. 固定ページプレビューがSTUDIOに行く

症状:

```text
https://nico-wellness.com/?page_id=9&preview=true
```

を開くとSTUDIOが表示される。

原因候補:

- Workerルートが `/article*` などに限定されていて、`/` のプレビューURLがWorkerに届いていなかった。

対応:

- Workerルートに `nico-wellness.com/*` を追加。
- Worker内で `preview=true` / `preview_id` / `preview_nonce` のときだけWordPressへ流す。

### 4. 空白固定ページに記事用コーディングが出る可能性

これはプレビューがSTUDIOに行く問題とは別。  
WordPressまで届いているのに空白固定ページへ記事用デザインが出るなら、WPCode / テーマスコープ問題。

本命確認対象:

- WPCode `ヘッダー/フッター` スニペット
- グローバル `.l-header` / `.l-footer` / `.c-gnav` CSS
- `Run Everywhere` や `Site Wide Header` で条件なしになっていないか

## やってはいけないこと

- `.htaccess` を根拠なく変更しない。
- Xserverセキュリティ設定を当てずっぽうで触らない。
- Cloudflare DNSで `/` をWordPressへ向けない。
- STUDIO側ページをWordPressで置き換えない。
- `wp.nico-wellness.com` をSEO公開URLにしない。
- Workerで `Set-Cookie` を1本に潰さない。
- `/article/` と `/articles/` を混同しない。
- WPCodeの450行以上ある記事一覧スニペットを、説明なしに短い上書きコードへ置き換えない。
- 既存のユーザー変更や本番設定を、根拠なく戻さない。

## 次に見るべきもの

1. Cloudflare Worker に `nico-wellness.com/*` ルートが追加済みか。
2. Workerコードが `/article/`、WP関連、プレビューだけWordPressへ流し、それ以外をSTUDIOへ素通ししているか。
3. `https://nico-wellness.com/?page_id=9&preview=true` がWordPressへ届くか。
4. WPCode `ヘッダー/フッター` スニペット全文。
5. 空白固定ページプレビューで、STUDIOが出ているのか、WP側で余計なCSSが出ているのか。
6. `/article/`、記事詳細、カテゴリページ、WPログイン、WPプレビュー、REST API の動作確認。
7. その後、ヘッダー/フッターCSSのスコープを `/article/` 関連だけに限定するか判断する。

