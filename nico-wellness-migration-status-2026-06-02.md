# nico wellness STUDIO / WordPress / Xserver Migration Status

作成日: 2026-06-02  
対象ドメイン: nico-wellness.com  
目的: Phase 1 ではトップページなど既存サイトを STUDIO のまま維持し、記事配下だけ WordPress を本番公開する。

## 最優先の目的

1. `https://nico-wellness.com/` は STUDIO のまま維持する。
2. `https://nico-wellness.com/article/` と記事詳細は WordPress で表示する。
3. 公開URLはサブドメインではなく、メインドメイン配下の `/article/` にする。
4. Google Workspace のメール設定は維持する。
5. 管理画面ログインを復旧する。ただし公開表示を壊す手は打たない。

## 元の工程 1-23

1. WordPress 移行方針を決める。
   - 公開URLは `nico-wellness.com/article/...`。
   - `wp.nico-wellness.com` は必要な場合でも origin / 管理用の補助に留める。
   - SEO上、記事をサブドメイン公開しない。

2. Xserver側に `nico-wellness.com` を追加する。
   - Xserver上に本番ドメイン用の領域を作る。
   - 既存STUDIOにはまだ影響させない。

3. Xserver側で動作確認用の check-domain を使える状態にする。
   - `nico-wellness-com.check-xserver.jp` を暫定確認用として使う。

4. WordPress を Xserver の `public_html` 直下にインストールする。
   - 本番ドメインのドキュメントルートに WordPress を置く。

5. SWELL を有効化・ライセンス認証する。
   - 記事サイト側のテーマとして SWELL を使用する。

6. パーマリンクを `/article/%postname%/` に設定する。
   - 記事詳細URLを `https://nico-wellness.com/article/slug/` にする。

7. プラグインを導入する。
   - ACF
   - SEO SIMPLE PACK
   - WPCode / Insert Headers and Footers
   - Xserver TypeSquare Webfonts
   - Akismet など

8. テーマカスタマイズを行う。
   - 記事リンクで使うヘッダー・フッターは調整済み。
   - それ以外のメインサイト側カスタマイズは Phase 1 では未着手。

9. Cloudflare に既存DNS全件を移植する。
   - `A @` は STUDIO IP を維持し、Proxied にする。
   - `A wp` は Xserver IP を向け、DNS only にする。
   - MX / SPF / DKIM などメール関連をコピーする。

9.5. `wp-config.php` から check-domain 固定の `WP_HOME` / `WP_SITEURL` を外す、または本番ドメイン用に調整する。
   - Phase 1 公開時点では `https://nico-wellness.com` に寄せる。
   - Cloudflare 経由の HTTPS を WordPress が認識できるようにする。

10. Squarespace でネームサーバーを Cloudflare に変更する。
    - Google Workspace 管理の警告は出るが、CloudflareにMX/SPF/DKIMが正しく移植されていればメールは維持できる。

11. Cloudflare Origin Certificate を発行して Xserver に導入する。
    - Xserver無料SSLがすぐ使えない場合の origin HTTPS 対策。
    - Phase 1では Worker の origin を check-domain HTTP にしているため、まだ必須ではない。

12. Cloudflare Origin Rules または Worker を設定する。
    - `/article/*` と WordPressアセットだけ Xserver / WordPress に向ける。
    - それ以外は STUDIO のまま。
    - 現在は Origin Rules ではなく Cloudflare Worker で実装中。

13. Cloudflare SSL/TLS モードを Full (strict) にする。
    - Origin Certificate 導入後の長期安定構成。
    - 現時点では origin が check-domain HTTP のため、最終形として未完了。

14. 動作確認を行う。
    - `/` は STUDIO。
    - `/article/` は WordPress。
    - `/article/slug/` は WordPress。
    - `/wp-content/...` の CSS/JS は WordPress。
    - メール送受信DNSは維持。

15. Google Search Console 登録・サイトマップ送信。
    - WordPress記事公開後に実施。

16. 記事公開開始。
    - 公開後、SEO作業を開始する。
    - メインサイトは別途 WordPress 上に下書きで構築中。

17. Phase 3 で Worker / Origin Rules の `/article/` 特別扱いを削除する。
    - メインサイトも WordPress へ切り替える段階。

18. Phase 3 で `A @` を STUDIO IP から Xserver IP へ変更する。

19. Phase 3 で WordPress 固定ページを一斉公開する。

20. Phase 3 で STUDIO を解約する。

21. Phase 3 で XserverサーバーパネルのDNS設定に全レコードを登録する。
    - A / MX / SPF / DKIM など。

22. Phase 3 で Squarespace のネームサーバーを Cloudflare から Xserver NS へ変更する。

23. Phase 3 で Xserver無料独自SSLを発行し、Cloudflare Origin Certificate を削除する。
    - その後 Cloudflare からドメイン削除。

## 現在の進捗

### 完了または概ね完了

- Xserverに `nico-wellness.com` は追加済み。
- Xserver上のWordPressは稼働済み。
- SWELLは有効。
- 記事一覧・記事詳細のデザイン調整は実施済み。
- 全記事の内容調整は実施済み。
  - H2冒頭の番号削除。
  - 監修医チェック由来の不自然な文言修正。
  - プレーンテキストで入っていた目次の削除。
  - 記事公開。
  - アイキャッチ画像を記事に設定。
- Cloudflare zone は有効化済み。
- Squarespace のネームサーバーは Cloudflare に変更済み。
- Cloudflare DNS に STUDIO / WordPress / Google Workspace 関連レコードを設定済み。
- Cloudflare Worker `nico-article-proxy` を作成済み。
- Worker route は WordPress 関連パスに設定済み。
- 公開DNSでは `nico-wellness.com` が Cloudflare IP を返すことを確認済み。
- Worker経由で `/article/` と記事詳細が WordPress HTML を返すことを確認済み。
- Worker経由で SWELL の CSS / JS が正しい Content-Type で返ることを確認済み。
- トップ `/` は STUDIO のHTMLを返すことを確認済み。
- MX / SPF / DKIM は Cloudflare DNS 上で残っていることを確認済み。

### 未完了または要確認

- 本番ドメインの WordPress 管理画面ログインがリダイレクトループしている。
- Cloudflare Origin Certificate 導入は未完了。
- SSL/TLS Full (strict) の最終構成は未完了。
- Google Search Console / サイトマップ送信は未実施。
- Phase 3 のメインサイト完全WP化は未着手。

## これまでに行った主な作業

### WordPress記事側

- 記事一覧ページのCSSを調整。
  - SPの記事タイトルフォントサイズが小さすぎる問題を修正。
  - 記事一覧左paddingが効かない問題を調査・修正。
  - ただし一時的にレイアウト崩れが発生し、その後修正。
- 記事詳細ページの目次デザインを調整。
  - 目次文字を小さくした。
  - 背景をグレーにした。
  - 「目次」の帯を削除。
- 全記事修正を実施。
  - H2の `1` などのナンバリング削除。
  - 監修医チェックが入っていた文言の不自然さを修正。
  - プレーンテキストの目次が入っていた記事を確認し、該当箇所を削除。
- 記事公開を実施。
- 全記事に指定アイキャッチを設定。
  - 対象画像: `s-5712x4284_v-frms_webp_dec89709-1d40-40d4-9bf7-9f114ff6b50a-1-1.jpg`

### DNS / Cloudflare

- Squarespace側でネームサーバーを Cloudflare に変更。
- Cloudflare DNSを設定。
  - `A nico-wellness.com -> 34.111.141.225` Proxied
  - `A wp.nico-wellness.com -> 85.131.221.59` DNS only
  - `CNAME www -> nico-wellness.com` Proxied
  - MX `smtp.google.com` DNS only
  - SPF TXT 維持
  - DKIM TXT 維持
  - DMARC TXT 追加
- Cloudflare Worker route を設定。
  - `nico-wellness.com/article*`
  - `nico-wellness.com/wp-content/*`
  - `nico-wellness.com/wp-includes/*`
  - `nico-wellness.com/wp-json/*`
  - `nico-wellness.com/wp-admin/*`
  - `nico-wellness.com/wp-login.php`
  - `nico-wellness.com/xmlrpc.php`

### Worker

現在のWorker方針:

- `nico-wellness.com` のうち、WordPress関連パスだけを Xserver check-domain にproxyする。
- `/` や通常固定ページは Worker 対象外にし、STUDIOへ流す。
- WordPressから返るHTML/CSS/JS/JSON内のURLを本番ドメインへ書き換える。

現在の origin:

```js
const ORIGIN = 'http://nico-wellness-com.check-xserver.jp';
const ORIGIN_HOST = 'nico-wellness-com.check-xserver.jp';
```

現在 proxy 対象にしているパス:

```js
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

確認済み:

- Cloudflare IPを強制した確認では `/article/` は WordPress の `text/html; charset=UTF-8`。
- Cloudflare IPを強制した確認では `main.css` は `text/css`。
- Cloudflare IPを強制した確認では `main.min.js` は `application/javascript`。
- `/` は STUDIO の `text/html;charset=utf-8`。

### wp-config.php

現在の `wp-config.php` では以下が入っている。

```php
if ( isset( $_SERVER['HTTP_X_FORWARDED_PROTO'] ) && $_SERVER['HTTP_X_FORWARDED_PROTO'] === 'https' ) {
	$_SERVER['HTTPS'] = 'on';
}

define('WP_HOME','https://nico-wellness.com');
define('WP_SITEURL','https://nico-wellness.com');
define( 'FORCE_SSL_ADMIN', true );
define( 'WP_ENVIRONMENT_TYPE', 'production' );
```

評価:

- この内容自体は Cloudflare / Worker 経由で WordPress を動かす上では妥当。
- check-domain 直アクセスは今後デザイン確認の基準にしない。
- ただしDB側の `home` / `siteurl` はまだ `http://nico-wellness.com` だった。

### DB確認

phpMyAdminで以下を確認済み。

```sql
SELECT option_name, option_value
FROM wp_options
WHERE option_name IN (
  'home',
  'siteurl',
  'active_plugins',
  'template',
  'stylesheet'
);
```

確認結果:

- `home`: `http://nico-wellness.com`
- `siteurl`: `http://nico-wellness.com`
- `template`: `swell`
- `stylesheet`: `swell`
- `active_plugins`: 複数有効

重要:

- まだDBは更新していない。
- `home` / `siteurl` を `https://nico-wellness.com` に揃える提案はしたが、ユーザー判断で一旦停止。

### .htaccess

ユーザー提示の `.htaccess`:

```apache
SetEnvIf Request_URI ".*" Ngx_Cache_NoCacheMode=off
SetEnvIf Request_URI ".*" Ngx_Cache_AllCacheMode
# BEGIN WordPress
<IfModule mod_rewrite.c>
RewriteEngine On
RewriteRule .* - [E=HTTP_AUTHORIZATION:%{HTTP:Authorization}]
RewriteBase /
RewriteRule ^index\.php$ - [L]
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule . /index.php [L]
</IfModule>
# END WordPress
SetEnvIf Request_URI ".*" AllowCountry
SetEnvIf Request_URI ".*" AllowRestApi
SetEnvIf Request_URI ".*" AllowXmlrpc
SetEnvIf Request_URI ".*" AllowWlwManifest
```

評価:

- WordPress標準に近い。
- ログイン転送やHTTPS転送は入っていない。
- ここは変更しない。

### plugins / mu-plugins

`wp-content/plugins/` の確認結果:

- `advanced-custom-fields`
- `insert-headers-and-footers`
- `seo-simple-pack`
- `xserver-typesquare-webfonts`
- `akismet`
- `hello.php`
- `index.php`

実施したこと:

- `insert-headers-and-footers` を一時リネームして停止。
- しかし `/wp-login.php -> /wp-admin/` の302は改善しなかった。

評価:

- WPCode / Insert Headers and Footers 単独が原因ではない。
- これ以上、場当たり的に plugins 全体を止める方針は中止。

`wp-content/mu-plugins/`:

- 存在しないとのこと。

## 現在の問題

### 管理画面ログインのリダイレクトループ

ブラウザ表示:

- `ERR_TOO_MANY_REDIRECTS`
- `nico-wellness.com でリダイレクトが繰り返し行われました`

確認済みのHTTP応答:

```txt
https://nico-wellness.com/wp-login.php
-> 302
-> https://nico-wellness.com/wp-admin/
X-Redirect-By: WordPress
```

```txt
https://nico-wellness.com/wp-admin/
-> 302
-> https://nico-wellness.com/wp-admin/
X-Redirect-By: WordPress
```

check-domain直でも:

```txt
http://nico-wellness-com.check-xserver.jp/wp-login.php
-> 302
-> https://nico-wellness.com/wp-admin/
X-Redirect-By: WordPress
```

評価:

- Cloudflare Workerだけの問題ではない。
- `.htaccess` の問題でもなさそう。
- WPCode単独の問題でもなさそう。
- WordPressがログイン画面を表示せず、未ログイン状態でも `/wp-admin/` に飛ばしている。

## いま触ってはいけないもの

以下は場当たり的に変更しない。

- `.htaccess`
- Cloudflare DNSのトップ `A @`
- Workerの `/*` route 追加
- pluginsフォルダ全体の停止
- テーマフォルダのリネーム
- STUDIO側の設定
- Xserver無料SSLやOrigin Certificateの導入をログイン復旧目的で急ぐこと

## 次に確認する候補

変更ではなく確認から行う。

1. DBの `home` / `siteurl` を `https` に揃えるべきか最終判断する。
   - 現在DBは `http://nico-wellness.com`。
   - `wp-config.php` は `https://nico-wellness.com`。
   - URL設定の不一致はログイン周りの不安定要因になり得る。

2. `active_plugins` の中身を全文確認する。
   - 現在は省略表示のため、どのプラグインが有効か完全には見えていない。

3. テーマ `swell` 内でログインリダイレクト処理が入っていないか確認する。
   - 変更ではなくファイル検索だけ。

4. `wp-config.php` に追加された本番URL定義が WordPress側に確実に反映されているか確認する。

5. Xserver側のWordPressセキュリティ・国外アクセス制限・管理画面制限が効いていないか、パネル上で確認する。
   - `.htaccess` 末尾に `AllowCountry` / `AllowRestApi` / `AllowXmlrpc` などのXserver系設定があるため、サーバーパネル側の関連設定確認は価値がある。

## 推奨する次の一手

次にやるなら、変更ではなく以下の確認。

```sql
SELECT option_name, option_value
FROM wp_options
WHERE option_name IN ('active_plugins');
```

または、phpMyAdminで `active_plugins` の `option_value` を全文コピーして確認する。

そのうえで、`home` / `siteurl` を `https` に揃えるかを判断する。

## メモ

- 機密情報として `wp-config.php` のDBパスワードやsaltが会話中に表示された。
- 公開作業完了後、DBパスワードとWordPress saltsのローテーションを推奨。
- ただし今すぐのログイン復旧作業中に認証情報を変更すると別の変数が増えるため、タイミングは分ける。

