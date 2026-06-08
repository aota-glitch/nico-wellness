(function () {
    'use strict';

    const STATUS_LABELS = {
        publish: '公開中',
        draft: '下書き',
        pending: '監修待ち',
        future: '予約',
        private: '非公開',
        trash: 'ゴミ箱',
    };

    let currentArticleId = null;

    document.addEventListener('DOMContentLoaded', init);

    function init() {
        loadStats();
        loadArticles();
        loadGenStatus();
        bindButtons();
        updateRefreshTime();
    }

    function bindButtons() {
        document.getElementById('btn-gen-draft').addEventListener('click', triggerDraft);
        document.getElementById('btn-gen-jsonld').addEventListener('click', triggerJsonld);
        document.getElementById('btn-save-jsonld').addEventListener('click', saveJsonld);
        document.getElementById('btn-close-editor').addEventListener('click', closeEditor);
        document.getElementById('jsonld-text').addEventListener('input', validateJsonld);
    }

    /* ---------- 概要 ---------- */
    async function loadStats() {
        try {
            const res = await fetch('/api/stats');
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            const counts = data.counts || {};
            for (const [key, value] of Object.entries(counts)) {
                const el = document.querySelector(`[data-stat="${key}"]`);
                if (el) el.textContent = value;
            }
            const wj = document.querySelector('[data-stat="with_jsonld"]');
            if (wj) wj.textContent = data.with_jsonld != null ? data.with_jsonld : '?';
        } catch (e) {
            showToast(`概要の読み込みに失敗: ${e.message}`);
            document.querySelectorAll('[data-stat]').forEach(el => el.textContent = '?');
        }
    }

    /* ---------- 記事一覧 ---------- */
    async function loadArticles() {
        const tbody = document.querySelector('#articles tbody');
        try {
            const res = await fetch('/api/recent-articles');
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            const items = data.items || [];
            if (items.length === 0) {
                tbody.innerHTML = '<tr><td colspan="5" class="nico-table__loading">記事なし</td></tr>';
                return;
            }
            tbody.innerHTML = items.map(item => {
                const cls = STATUS_LABELS[item.status] ? item.status : 'default';
                const jsonld = item.has_jsonld
                    ? '<span class="nico-badge-yes">✓ 設定済み</span>'
                    : '<span class="nico-badge-no">— 未設定</span>';
                return `
                    <tr>
                        <td>${formatDate(item.modified)}</td>
                        <td>${escapeHtml(item.title)}</td>
                        <td><span class="nico-status-pill nico-status-pill--${cls}">${STATUS_LABELS[item.status] || item.status}</span></td>
                        <td>${jsonld}</td>
                        <td>
                            <button class="nico-button nico-button--ghost nico-button--small" data-edit-jsonld="${item.id}">JSON-LD 編集</button>
                            <a class="nico-button nico-button--ghost nico-button--small" href="${escapeHtml(item.edit_link)}" target="_blank" rel="noopener">WP編集 ↗</a>
                        </td>
                    </tr>
                `;
            }).join('');
            tbody.querySelectorAll('[data-edit-jsonld]').forEach(btn => {
                btn.addEventListener('click', () => openEditor(Number(btn.getAttribute('data-edit-jsonld'))));
            });
        } catch (e) {
            tbody.innerHTML = `<tr><td colspan="5" class="nico-table__loading">読み込み失敗: ${escapeHtml(e.message)}</td></tr>`;
        }
    }

    /* ---------- JSON-LD エディタ ---------- */
    async function openEditor(id) {
        const section = document.getElementById('jsonld-editor');
        section.hidden = false;
        section.scrollIntoView({ behavior: 'smooth' });
        document.getElementById('editor-title').textContent = `#${id} 読み込み中…`;
        document.getElementById('jsonld-text').value = '';
        document.getElementById('jsonld-save-result').innerHTML = '';
        try {
            const res = await fetch(`/api/article/${id}`);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            currentArticleId = id;
            document.getElementById('editor-title').textContent = data.title || `#${id}`;
            document.getElementById('editor-permalink').href = data.permalink || '#';
            document.getElementById('editor-edit').href = data.edit_link || '#';
            const ta = document.getElementById('jsonld-text');
            ta.value = data.jsonld ? prettyJson(data.jsonld) : '';
            validateJsonld();
        } catch (e) {
            document.getElementById('editor-title').textContent = `#${id}`;
            showToast(`記事の読み込みに失敗: ${e.message}`);
        }
    }

    function closeEditor() {
        currentArticleId = null;
        document.getElementById('jsonld-editor').hidden = true;
    }

    function validateJsonld() {
        const msg = document.getElementById('jsonld-validate');
        const v = document.getElementById('jsonld-text').value.trim();
        if (!v) {
            msg.textContent = '(空: 保存すると従来の動的生成にフォールバック)';
            msg.style.color = '#666';
            return true;
        }
        try {
            JSON.parse(v);
            msg.textContent = '✓ JSON OK';
            msg.style.color = '#155724';
            return true;
        } catch (e) {
            msg.textContent = `✗ JSON エラー: ${e.message}`;
            msg.style.color = '#c00';
            return false;
        }
    }

    async function saveJsonld() {
        if (currentArticleId == null) return;
        if (!validateJsonld()) {
            showToast('JSON が不正です。修正してください。');
            return;
        }
        const btn = document.getElementById('btn-save-jsonld');
        const resultEl = document.getElementById('jsonld-save-result');
        btn.disabled = true;
        btn.textContent = '保存中…';
        try {
            const res = await fetch(`/api/article/${currentArticleId}/jsonld`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ jsonld: document.getElementById('jsonld-text').value.trim() }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
            resultEl.innerHTML = `<div class="nico-tool__result-card">保存しました（${data.is_empty ? '空 = 動的生成に戻す' : data.bytes + ' bytes'}）。</div>`;
            showToast('JSON-LD を保存しました');
            loadStats();
            loadArticles();
        } catch (e) {
            resultEl.innerHTML = `<p style="color:#c00;">失敗: ${escapeHtml(e.message)}</p>`;
            showToast(`保存失敗: ${e.message}`);
        } finally {
            btn.disabled = false;
            btn.textContent = 'この記事に保存';
        }
    }

    /* ---------- 生成（Mac mini Claude Code） ---------- */
    async function triggerDraft() {
        const topic = document.getElementById('draft-topic').value.trim();
        if (!topic) { showToast('トピックを入力してください'); return; }
        const btn = document.getElementById('btn-gen-draft');
        const resultEl = document.getElementById('draft-result');
        btn.disabled = true;
        btn.textContent = '起動中…';
        try {
            const res = await fetch('/api/generate/trigger', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'draft', topic }),
            });
            const data = await res.json();
            if (res.status === 409 || data.status === 'already_running') {
                showToast('既に生成ジョブが実行中です。');
            } else if (!res.ok && res.status !== 202) {
                throw new Error(data.error || `HTTP ${res.status}`);
            } else {
                resultEl.innerHTML = '<div class="nico-tool__result-card">下書き生成を起動しました。完了まで数分。記事一覧に下書きが現れます。</div>';
                showToast('下書き生成を起動しました');
            }
            setTimeout(loadGenStatus, 3000);
        } catch (e) {
            resultEl.innerHTML = `<p style="color:#c00;">起動失敗: ${escapeHtml(e.message)}</p>`;
            showToast(`起動失敗: ${e.message}`);
        } finally {
            btn.disabled = false;
            btn.textContent = '下書きを生成';
        }
    }

    async function triggerJsonld() {
        if (currentArticleId == null) return;
        const btn = document.getElementById('btn-gen-jsonld');
        btn.disabled = true;
        btn.textContent = '生成起動中…';
        try {
            const res = await fetch('/api/generate/trigger', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'jsonld', post_id: currentArticleId }),
            });
            const data = await res.json();
            if (res.status === 409 || data.status === 'already_running') {
                showToast('既に生成ジョブが実行中です。');
            } else if (!res.ok && res.status !== 202) {
                throw new Error(data.error || `HTTP ${res.status}`);
            } else {
                showToast('JSON-LD 生成を起動しました。完了後に再読み込みされます。');
                pollEditorRefresh(currentArticleId);
            }
            setTimeout(loadGenStatus, 3000);
        } catch (e) {
            showToast(`起動失敗: ${e.message}`);
        } finally {
            btn.disabled = false;
            btn.textContent = 'LLM で生成（Mac mini）';
        }
    }

    // 生成完了を待って editor を再読込（最大 ~3 分、15 秒間隔）
    function pollEditorRefresh(id) {
        let tries = 0;
        const timer = setInterval(async () => {
            tries++;
            if (currentArticleId !== id || tries > 12) { clearInterval(timer); return; }
            try {
                const res = await fetch(`/api/article/${id}`);
                if (!res.ok) return;
                const data = await res.json();
                if (data.jsonld) {
                    document.getElementById('jsonld-text').value = prettyJson(data.jsonld);
                    validateJsonld();
                    showToast('JSON-LD が生成されました');
                    clearInterval(timer);
                    loadArticles();
                    loadStats();
                }
            } catch { /* ignore */ }
        }, 15000);
    }

    async function loadGenStatus() {
        const el = document.getElementById('gen-status');
        try {
            const res = await fetch('/api/generate/status');
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            const running = data.actually_running || data.state === 'running';
            const result = data.last_result || {};
            const pill = running ? 'running' : (result.status === 'success' ? 'success' : result.status === 'failed' ? 'failed' : 'default');
            const label = running ? '実行中' : (result.status === 'success' ? '成功' : result.status === 'failed' ? '失敗' : '未実行');
            el.innerHTML = `
                <div class="nico-tool">
                    <p><span class="nico-result-pill nico-result-pill--${pill}">${label}</span>
                    ${running && data.current_started_at ? `<span class="nico-meta">起動: ${escapeHtml(formatDate(data.current_started_at))}</span>` : ''}</p>
                    <p class="nico-meta">前回起動: ${escapeHtml(data.last_started_at ? formatDate(data.last_started_at) : '—')}
                       ／ 前回完了: ${escapeHtml(data.last_completed_at ? formatDate(data.last_completed_at) : '—')}
                       ${result.action ? '／ 種別: ' + escapeHtml(result.action) : ''}
                       ${result.summary ? '／ ' + escapeHtml(result.summary) : ''}</p>
                </div>`;
        } catch (e) {
            el.innerHTML = `<p class="nico-meta">状態取得失敗: ${escapeHtml(e.message)}</p>`;
        }
    }

    /* ---------- utils ---------- */
    function prettyJson(s) {
        try { return JSON.stringify(JSON.parse(s), null, 2); } catch { return s; }
    }

    function formatDate(iso) {
        if (!iso) return '—';
        const d = new Date(iso);
        if (isNaN(d.getTime())) return iso;
        const pad = (n) => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }

    function showToast(text) {
        let toast = document.querySelector('.nico-toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.className = 'nico-toast';
            document.body.appendChild(toast);
        }
        toast.textContent = text;
        toast.classList.add('nico-toast--visible');
        clearTimeout(showToast._timer);
        showToast._timer = setTimeout(() => toast.classList.remove('nico-toast--visible'), 2800);
    }

    function escapeHtml(s) {
        if (s == null) return '';
        return String(s)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function updateRefreshTime() {
        const el = document.getElementById('refresh-time');
        if (el) el.textContent = formatDate(new Date().toISOString());
    }
})();
