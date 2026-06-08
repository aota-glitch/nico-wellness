# STUDIO to WordPress Migrator

STUDIO上の既存記事を取得し、WordPress REST APIへ下書き投稿として登録するCLIです。
まずは `/article` 配下の記事移植に絞っています。

## 前提

- Node.js 20以上
- WordPressのアプリケーションパスワード
- WordPress REST APIが有効であること

## セットアップ

```bash
cp config.example.yml config.yml
export WP_USERNAME="your-wp-username"
export WP_APPLICATION_PASSWORD="xxxx xxxx xxxx xxxx xxxx xxxx"
```

`config.yml` の `source.base_url` と `wordpress.endpoint` を環境に合わせて調整します。

## まずdry-run

```bash
npm run migrate -- --config config.yml --dry-run
```

URL一覧を自動探索し、本文抽出・カテゴリ推定・画像抽出結果を `output/` に出します。
WordPressへの書き込みは行いません。

## WordPressへ下書き作成

```bash
npm run migrate -- --config config.yml
```

作成結果は以下に出力します。

```text
output/
├── migration-log.json
├── errors.log
└── mapping-table.csv
```

## 主な仕様

- `/article` 配下の記事URLを `sitemap.xml` と `/article` ページから探索
- `pages` が指定されている場合はその一覧を優先
- 投稿タイプは `post`
- ステータスは `draft`
- カテゴリ候補は以下の5つ
  - お知らせ
  - むし歯
  - 歯列矯正
  - 小児矯正
  - 美容外科
- 画像はダウンロードしてWordPressメディアへアップロード
- OGP画像または本文先頭画像をアイキャッチに設定
- `_migration_source_url` で移植元URLを保存

## 注意点

WordPress REST APIで `_migration_source_url` を検索・登録するには、WP側でそのmeta keyをRESTに公開する必要があります。
未対応の場合でも投稿作成はできますが、既存判定はslugベースにフォールバックします。

## トラブルシューティング

- `401 Unauthorized`
  - ユーザー名とアプリケーションパスワードを確認してください。
- `403 Forbidden`
  - REST APIやアプリケーションパスワードがサーバー側で制限されている可能性があります。
- 画像アップロードだけ失敗する
  - メディア権限、画像URLのアクセス制限、Content-Typeを確認してください。
- 記事URLが見つからない
  - `config.yml` の `source.pages` に `/article/...` を手動で追加してください。
