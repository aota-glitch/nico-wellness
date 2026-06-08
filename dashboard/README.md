# nico-wellness 記事 Dashboard

nico-wellness の記事執筆ワークフローと JSON-LD 構造化データの運用ダッシュボード。
Cloudflare Pages にホストされる静的 SPA + サーバーレス API。**doctorside-events Dashboard と同型**（独自 WP プラグインは作らず、WP 側は WPCode スニペット1本で REST を提供）。

URL: `https://nico-dashboard.eggside.jp/`（Asa の Cloudflare 設定後に有効）

## 構成

```
ブラウザ ──Basic認証──▶ [nico-dashboard.eggside.jp] (Cloudflare Pages, 静的SPA)
                              │ /api/*
                       [Pages Functions](TypeScript)
                         ├─▶ nico-wellness.com/wp-json/nico/v1/*   (WP REST・トークン認証)
                         └─▶ webhook.eggside.jp/nico/generate      (Mac mini Claude Code)
```

`/wp-json/` は既存の Cloudflare Worker `nico-article-proxy` が WordPress(Xserver)へ流すため、**Worker 改修は不要**。

## ファイル構成

```
dashboard/
├── public/                      Cloudflare Pages の build output(静的)
│   ├── index.html
│   └── assets/{style.css, app.js}
├── functions/                   Pages Functions(サーバーレス API)
│   ├── _middleware.ts           Basic 認証ゲート(全ルート)
│   ├── _wp.ts                   WP REST(nico/v1)プロキシ共通ヘルパ
│   └── api/
│       ├── stats.ts             → nico/v1/stats
│       ├── recent-articles.ts   → nico/v1/recent-articles
│       ├── article/[id].ts      → nico/v1/article/:id (GET)
│       ├── article/[id]/jsonld.ts → nico/v1/article/:id/jsonld (POST 保存)
│       └── generate/
│           ├── trigger.ts       → Mac mini webhook(draft / jsonld 生成起動)
│           └── status.ts        → Mac mini webhook(状態)
└── wrangler.jsonc

（WP 側）../wpcode-snippets/06-nico-dashboard-rest.php   ← WPCode に登録
（Mac mini）../scripts/webhook-server.mjs, ../scripts/run-generate.sh
```

## できること

- **概要**: 公開/下書き/監修待ち の件数、JSON-LD 設定済み件数
- **AI 下書き生成**: トピックを入力 → Mac mini の Claude Code が執筆 → WP に **draft** 投入
- **記事一覧**: 直近 20 件。ステータス・JSON-LD 有無を表示
- **JSON-LD 編集**: 記事を選び、テキストエリアで直接編集して保存 / 「LLM で生成」で Mac mini に生成させる
- ワークフロー状態は **WP 標準ステータス**（draft → pending → publish）をそのまま使用

---

## セットアップ手順（Asa が実施）

### 0. WPCode スニペット登録（WordPress 側）

1. `nico-wellness.com/wp-admin` → WPCode → 新規スニペット
2. `../wpcode-snippets/06-nico-dashboard-rest.php` の中身を貼り付け
3. Code Type: **PHP Snippet** / Location: **Run Everywhere** / 有効化
4. 投稿メニューに「**ダッシュボード API**」が出現 → トークンが表示される（§3 で使う）
5. 投稿編集画面に「**JSON-LD 構造化データ**」メタボックスが出ることを確認

> ⚠️ 既存 WPCode 02(`nico_profile`)の `nico_render_article_json_ld()` は本文内にインライン JSON-LD を出力している。
> custom JSON-LD を保存した記事で二重出力を防ぐため、02 の当該関数の冒頭に1行足す:
> ```php
> if ( function_exists('nico_dash_has_custom_jsonld') && nico_dash_has_custom_jsonld() ) return '';
> ```

### 1. Cloudflare Pages プロジェクト作成

リポジトリ（このリポを GitHub に push したもの）を Cloudflare Pages に接続。

| 項目 | 値 |
|---|---|
| Production branch | `main` |
| Framework preset | **None** |
| Build command | (空欄) |
| Build output directory | `dashboard/public` |
| Root directory | `dashboard`（Advanced） |

### 2. カスタムドメイン

Custom domains → `nico-dashboard.eggside.jp` を追加 → Activate。

### 3. 環境変数 / Secrets（Production・すべて Encrypted）

| 変数名 | 値 |
|---|---|
| `BASIC_AUTH_USER` | 任意のユーザー名 |
| `BASIC_AUTH_PASS` | 強いパスワード（20文字以上） |
| `WP_BASE_URL` | `https://nico-wellness.com` |
| `WP_DASHBOARD_TOKEN` | §0 の WPCode トークン |
| `GEN_WEBHOOK_URL` | `https://webhook.eggside.jp/nico/generate`（Tunnel の公開 URL） |
| `GEN_WEBHOOK_SECRET` | Mac mini `.env` の `GEN_WEBHOOK_SECRET` と一致させる |

設定後、Deployments → 最新 → **Retry deployment** で反映。

### 4. Mac mini（生成バックエンド）

1. このリポを Mac mini にも置く（既存の移行ツールと同じ場所で可）
2. `.env`（mode 600・コミット禁止）に追記:
   ```bash
   NICO_PUBLIC_BASE="https://nico-wellness.com"
   NICO_DASH_TOKEN="（§0 の WPCode トークン）"
   GEN_WEBHOOK_SECRET="（§3 と同じ値）"
   # draft 投入用（既存）
   WP_USERNAME="..."
   WP_APPLICATION_PASSWORD="..."
   ```
3. webhook サーバを常駐させる（launchd 推奨。doctorside の `jp.doctorside-events.webhook-server` と同型）:
   ```bash
   node scripts/webhook-server.mjs   # 127.0.0.1:9877 で待受
   ```
4. Cloudflare Tunnel で `webhook.eggside.jp/nico/*` → `127.0.0.1:9877` を公開（既存 Tunnel にルート追加で可）
5. 動作テスト:
   ```bash
   curl -s -H "X-Nico-Webhook-Secret: <secret>" https://webhook.eggside.jp/nico/status
   ```

### 5. 動作確認

1. `https://nico-dashboard.eggside.jp/` を開く → Basic 認証
2. 概要・記事一覧が読み込まれる
3. 記事の「JSON-LD 編集」→「LLM で生成」→ 数分後に生成値が反映される
4. 「下書きを生成」→ 数分後に記事一覧に draft が現れる

---

## ローカル開発

```bash
cd dashboard
npm install -g wrangler
wrangler pages dev public   # http://localhost:8788
```
Functions の動作には Secrets を `.dev.vars`（`.gitignore` 対象）に記載。

## トラブルシューティング

| 症状 | 対処 |
|---|---|
| 401 が出続ける | Basic 認証の Secret typo / 再デプロイ |
| 概要・一覧が「読み込み失敗」 | `WP_DASHBOARD_TOKEN` が WPCode と一致するか、`WP_BASE_URL`、Worker が `/wp-json/` を WP に流しているか |
| JSON-LD が二重に出る | §0 の 02 連携の1行を入れる |
| 生成が起動しない | Mac mini webhook 常駐・Tunnel・`GEN_WEBHOOK_SECRET` 一致を確認 |
| JSON-LD 保存で 400 | テキストエリアの JSON が不正（バリデーション表示を確認） |

## セキュリティ

- ダッシュボードは Basic 認証ゲート（複数人で共有）
- WP REST は read/write を `nico/v1` の限定エンドポイントのみに絞り、トークン認証。アプリパスは Cloudflare に置かない
- 生成系の認証情報（トークン・アプリパス）は **Mac mini の `.env`(600) のみ**。リポにはコミットしない
- 公開は人間（draft → 承認 → publish）。生成は draft 止まり
