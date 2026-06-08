#!/bin/bash
# =============================================================================
# nico-wellness 記事生成ランナー（Mac mini / Layer B 型）
# webhook-server.mjs から detached で起動される。
#
# 入力（環境変数。webhook-server が渡す）:
#   NICO_GEN_ACTION   draft | jsonld
#   NICO_GEN_TOPIC    draft 時のトピック
#   NICO_GEN_POST_ID  jsonld 時の対象記事 ID
#
# .env から読む認証情報（このファイルにはハードコードしない / .gitignore 済）:
#   NICO_PUBLIC_BASE         例: https://nico-wellness.com
#   NICO_DASH_TOKEN          nico/v1 トークン（X-Nico-Dashboard-Token）
#   WP_USERNAME              draft 投入用（wp/v2/posts, アプリパス）
#   WP_APPLICATION_PASSWORD
#
# claude --print --dangerously-skip-permissions に生成を委ねる。
# =============================================================================
set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_ROOT"

LOG_DIR="$PROJECT_ROOT/logs"
STATE_FILE="$PROJECT_ROOT/data/gen-state.json"
mkdir -p "$LOG_DIR" "$PROJECT_ROOT/data"
LOG_FILE="$LOG_DIR/run-generate.log"

log() { echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*" | tee -a "$LOG_FILE"; }

# ---- .env 読み込み ----------------------------------------------------------
if [ -f "$PROJECT_ROOT/.env" ]; then
  set -a
  # shellcheck disable=SC1091
  . "$PROJECT_ROOT/.env"
  set +a
fi

ACTION="${NICO_GEN_ACTION:-draft}"
TOPIC="${NICO_GEN_TOPIC:-}"
POST_ID="${NICO_GEN_POST_ID:-}"
BASE="${NICO_PUBLIC_BASE:-https://nico-wellness.com}"

# 完了時に state.last_result を更新するトラップ
RESULT_STATUS="failed"
RESULT_SUMMARY="(unknown)"
finalize() {
  node -e '
    const fs=require("fs");const f=process.argv[1];
    let s={};try{s=JSON.parse(fs.readFileSync(f,"utf8"))}catch{}
    s.state="idle";s.current_pid=null;s.current_started_at=null;
    s.last_completed_at=new Date().toLocaleString("sv-SE",{timeZone:"Asia/Tokyo"}).replace(" ","T")+"+09:00";
    s.last_result={action:process.argv[2],status:process.argv[3],summary:process.argv[4]};
    fs.writeFileSync(f,JSON.stringify(s,null,2)+"\n");
  ' "$STATE_FILE" "$ACTION" "$RESULT_STATUS" "$RESULT_SUMMARY" || true
}
trap finalize EXIT

log "=== generate start: action=$ACTION topic='$TOPIC' post_id='$POST_ID' ==="

if [ -z "${NICO_DASH_TOKEN:-}" ]; then
  RESULT_SUMMARY="NICO_DASH_TOKEN 未設定"; log "$RESULT_SUMMARY"; exit 1
fi

# ---- プロンプト構築 ---------------------------------------------------------
if [ "$ACTION" = "jsonld" ]; then
  if [ -z "$POST_ID" ]; then RESULT_SUMMARY="post_id 未指定"; log "$RESULT_SUMMARY"; exit 1; fi
  PROMPT=$(cat <<EOF
あなたは nico-wellness（自費中心の歯科/美容クリニック系メディア）の構造化データ担当です。
以下の手順を Bash(curl) で実行してください。

1. 記事を取得:
   curl -s -H "X-Nico-Dashboard-Token: \$NICO_DASH_TOKEN" "$BASE/wp-json/nico/v1/article/$POST_ID"
2. 取得した title / content / categories / permalink を根拠に、この記事に最適な schema.org JSON-LD を1つ作成する。
   - 医療系記事なので "@type" は "MedicalWebPage" もしくは "Article" を基本とし、内容に応じて適切に選ぶ。
   - 本文に無い事実・著者・日付を捏造しない。permalink を mainEntityOfPage に使う。
   - 出力は @context を含む単一の JSON オブジェクト。
3. 生成した JSON-LD を保存:
   curl -s -X POST -H "X-Nico-Dashboard-Token: \$NICO_DASH_TOKEN" -H "Content-Type: application/json" \\
     -d "{\"jsonld\": <JSON文字列>}" "$BASE/wp-json/nico/v1/article/$POST_ID/jsonld"
   ※ jsonld の値は JSON 文字列としてエスケープして渡す。

最後に保存レスポンス(saved:true)を確認し、結果を1行で報告して終了。
EOF
)
else
  if [ -z "$TOPIC" ]; then RESULT_SUMMARY="topic 未指定"; log "$RESULT_SUMMARY"; exit 1; fi
  if [ -z "${WP_USERNAME:-}" ] || [ -z "${WP_APPLICATION_PASSWORD:-}" ]; then
    RESULT_SUMMARY="WP_USERNAME / WP_APPLICATION_PASSWORD 未設定"; log "$RESULT_SUMMARY"; exit 1
  fi
  PROMPT=$(cat <<EOF
あなたは nico-wellness（自費中心の歯科/美容クリニック系メディア）の編集ライターです。
トピック「$TOPIC」について、SEO を意識した日本語の記事下書きを作成し、WordPress に下書き(draft)として投入してください。

要件:
- 見出し(h2/h3)構成のある本文を Gutenberg 互換の HTML で作成。
- 医療系のため断定的な効果保証や誇大表現を避け、一般的な情報として記述。出典のない数値・体験談を捏造しない。
- 投入は WP REST(アプリケーションパスワード, Basic 認証)で:
    curl -s -X POST -u "\$WP_USERNAME:\$WP_APPLICATION_PASSWORD" -H "Content-Type: application/json" \\
      -d '{"title":"...","content":"...","status":"draft"}' \\
      "$BASE/wp-json/wp/v2/posts"
- status は必ず "draft"。公開は人間が承認する。

投入後、作成された投稿 ID を確認し、結果を1行で報告して終了。
EOF
)
fi

# ---- claude 実行 ------------------------------------------------------------
log "claude 実行開始"
if OUTPUT=$(NICO_DASH_TOKEN="$NICO_DASH_TOKEN" \
            WP_USERNAME="${WP_USERNAME:-}" \
            WP_APPLICATION_PASSWORD="${WP_APPLICATION_PASSWORD:-}" \
            claude --print --dangerously-skip-permissions "$PROMPT" 2>>"$LOG_FILE"); then
  echo "$OUTPUT" >> "$LOG_FILE"
  RESULT_STATUS="success"
  RESULT_SUMMARY="$(echo "$OUTPUT" | tail -n 1 | cut -c1-200)"
  log "=== generate done: $RESULT_SUMMARY ==="
else
  RESULT_STATUS="failed"
  RESULT_SUMMARY="claude 実行が異常終了"
  log "$RESULT_SUMMARY"
  exit 1
fi
