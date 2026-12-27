(() => {
  'use strict';

  const OVERLAY_ID = 'sl-creator-overlay';
  const STYLE_ID = 'sl-creator-styles';

  let hostCtx = null;
  let overlayEl = null;
  let rafId = null;
  let isModalOpen = false;

  let entries = [];
  let nextEntryId = 1;
  let undoStack = [];
  let activeTab = 'source';
  let manualSubMode = 'table';
  let isInPause = false;
  let searchResults = [];
  let searching = false;

  function formatLrcTimestamp(sec) {
    if (sec === null || sec === undefined || !Number.isFinite(sec) || sec < 0) return '';
    const mins = Math.floor(sec / 60);
    const rem = sec - mins * 60;
    const whole = Math.floor(rem);
    const hundredths = Math.floor((rem - whole) * 100);
    return `${String(mins).padStart(2, '0')}:${String(whole).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
  }

  function parseLrcTimestamp(str) {
    const clean = String(str || '').trim().replace(/^\[|\]$/g, '').replace(',', '.');
    if (!clean) return null;
    if (/^\d+(?:\.\d+)?$/.test(clean)) {
      const v = parseFloat(clean);
      return Number.isFinite(v) && v >= 0 ? v : null;
    }
    const m = clean.match(/^(\d{1,3}):(\d{1,2})(?:\.(\d{1,3}))?$/);
    if (!m) return null;
    const mins = parseInt(m[1], 10);
    const secs = parseInt(m[2], 10);
    const frac = m[3] ? parseInt(m[3].padEnd(3, '0').slice(0, 3), 10) / 1000 : 0;
    return mins * 60 + secs + frac;
  }

  function getCurrentTimeSec() {
    if (!hostCtx) return 0;
    const t = hostCtx.state?.track;
    if (!t) return 0;
    return t.isPlaying ? hostCtx.getInterpolatedCurrentTime() : (t.currentTime || 0);
  }

  function pushUndo() {
    undoStack.push({
      entries: entries.map((e) => ({ ...e })),
      isInPause
    });
    if (undoStack.length > 60) undoStack.shift();
  }

  function popUndo() {
    if (undoStack.length === 0) return false;
    const prev = undoStack.pop();
    entries = prev.entries;
    isInPause = prev.isInPause;
    return true;
  }

  function parseTextToEntries(rawText) {
    const lines = String(rawText || '').split(/\r?\n/);
    const out = [];
    const tsRe = /\[(\d{1,3}:\d{2}(?:\.\d{1,3})?)\]/;
    const metaRe = /^\[(ar|ti|al|by|offset|length|re|ve):/i;

    for (const raw of lines) {
      const trimmed = raw.trim();
      if (!trimmed) continue;
      if (metaRe.test(trimmed)) continue;
      const m = trimmed.match(tsRe);
      if (m) {
        const time = parseLrcTimestamp(m[1]);
        const text = trimmed.replace(/\[\d{1,3}:\d{2}(?:\.\d{1,3})?\]/g, '').trim();
        out.push({
          id: nextEntryId++,
          type: text ? 'lyric' : 'pause',
          text,
          time
        });
      } else {
        out.push({
          id: nextEntryId++,
          type: 'lyric',
          text: trimmed,
          time: null
        });
      }
    }
    return out;
  }

  function buildLrcString() {
    const timed = entries
      .filter((e) => e.time !== null && Number.isFinite(e.time) && e.time >= 0)
      .slice()
      .sort((a, b) => a.time - b.time);
    const track = hostCtx?.state?.track || {};
    const header = [];
    if (track.title) header.push(`[ti:${track.title}]`);
    if (track.artist) header.push(`[ar:${track.artist}]`);
    header.push('[by:SoundLyrics Creator]');

    const body = timed.map((e) => {
      const tag = `[${formatLrcTimestamp(e.time)}]`;
      return e.type === 'pause' || !e.text.trim() ? tag : `${tag}${e.text.trim()}`;
    });
    return [...header, ...body].join('\n');
  }

  function buildPlainText() {
    return entries
      .filter((e) => e.type === 'lyric' && e.text.trim())
      .map((e) => e.text.trim())
      .join('\n');
  }

  function findNextUntimedLyricIndex() {
    return entries.findIndex((e) => e.type === 'lyric' && (e.time === null || !Number.isFinite(e.time)));
  }

  function getStats() {
    const lyricLines = entries.filter((e) => e.type === 'lyric');
    const timedLyrics = lyricLines.filter((e) => e.time !== null && Number.isFinite(e.time));
    const pauses = entries.filter((e) => e.type === 'pause' && e.time !== null && Number.isFinite(e.time));
    return { total: lyricLines.length, timed: timedLyrics.length, pauses: pauses.length };
  }

  function ensureStyles(shadowRoot) {
    if (shadowRoot.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .sl-creator-overlay {
        position: absolute;
        inset: 0;
        z-index: 120;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 18px;
        background: rgba(8, 7, 12, 0.72);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
      }
      .sl-creator-overlay.is-open {
        display: flex;
      }
      .sl-creator-card {
        width: min(1060px, 100%);
        height: min(740px, 100%);
        display: flex;
        flex-direction: column;
        border-radius: 24px;
        background: var(--md-sys-color-surface-container, #1c1b22);
        border: 1px solid var(--md-sys-color-outline-variant, rgba(255,255,255,0.12));
        box-shadow: 0 24px 64px rgba(0, 0, 0, 0.52);
        color: var(--md-sys-color-on-surface, #f3edf7);
        overflow: hidden;
      }
      .sl-creator-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 14px 20px;
        border-bottom: 1px solid var(--md-sys-color-outline-variant, rgba(255,255,255,0.1));
        background: var(--md-sys-color-surface-container-high, #25232c);
      }
      .sl-creator-title-group {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      .sl-creator-title {
        font-size: 16px;
        font-weight: 700;
        margin: 0;
      }
      .sl-creator-sub {
        font-size: 12px;
        color: var(--md-sys-color-on-surface-variant, #cac4d0);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .sl-creator-tabs {
        display: inline-flex;
        gap: 4px;
        padding: 4px;
        border-radius: 14px;
        background: var(--md-sys-color-surface-container, #1c1b22);
      }
      .sl-creator-tab {
        border: none;
        border-radius: 10px;
        padding: 7px 14px;
        font-size: 12.5px;
        font-weight: 600;
        background: transparent;
        color: var(--md-sys-color-on-surface-variant, #cac4d0);
        cursor: pointer;
        transition: background-color 140ms ease, color 140ms ease;
      }
      .sl-creator-tab.is-active {
        background: var(--md-sys-color-secondary-container, #4a4458);
        color: var(--md-sys-color-on-secondary-container, #e8def8);
      }
      .sl-creator-close {
        width: 34px;
        height: 34px;
        border-radius: 50%;
        border: none;
        background: transparent;
        color: var(--md-sys-color-on-surface-variant, #cac4d0);
        font-size: 18px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .sl-creator-close:hover {
        background: var(--md-sys-color-surface-container-highest, #36343b);
        color: var(--md-sys-color-on-surface, #fff);
      }
      .sl-creator-body {
        flex: 1;
        min-height: 0;
        overflow: hidden;
        display: flex;
        flex-direction: column;
      }
      .sl-creator-pane {
        flex: 1;
        min-height: 0;
        display: none;
        padding: 16px 20px;
        gap: 16px;
      }
      .sl-creator-pane.is-active {
        display: flex;
      }
      .sl-creator-source-grid {
        flex: 1;
        min-height: 0;
        display: grid;
        grid-template-columns: 340px 1fr;
        gap: 16px;
        width: 100%;
      }
      .sl-creator-panel {
        display: flex;
        flex-direction: column;
        gap: 10px;
        min-height: 0;
        padding: 14px;
        border-radius: 16px;
        background: var(--md-sys-color-surface-container-low, #16151b);
        border: 1px solid var(--md-sys-color-outline-variant, rgba(255,255,255,0.08));
      }
      .sl-creator-panel-title {
        font-size: 13px;
        font-weight: 700;
        color: var(--md-sys-color-on-surface, #f3edf7);
      }
      .sl-creator-search-row {
        display: flex;
        gap: 6px;
      }
      .sl-creator-input {
        flex: 1;
        min-width: 0;
        padding: 8px 11px;
        border-radius: 11px;
        border: 1px solid var(--md-sys-color-outline-variant, rgba(255,255,255,0.14));
        background: var(--md-sys-color-surface-container, #1c1b22);
        color: var(--md-sys-color-on-surface, #f3edf7);
        font-size: 13px;
        outline: none;
      }
      .sl-creator-input:focus {
        border-color: var(--md-sys-color-primary, #d0bcff);
      }
      .sl-creator-btn {
        border: 1px solid var(--md-sys-color-outline-variant, rgba(255,255,255,0.15));
        background: var(--md-sys-color-surface-container-highest, #36343b);
        color: var(--md-sys-color-on-surface, #f3edf7);
        border-radius: 11px;
        padding: 8px 12px;
        font-size: 12.5px;
        font-weight: 600;
        cursor: pointer;
        white-space: nowrap;
        transition: filter 120ms ease, background-color 120ms ease;
      }
      .sl-creator-btn:hover {
        filter: brightness(1.08);
      }
      .sl-creator-btn.is-primary {
        border-color: transparent;
        background: var(--md-sys-color-primary, #d0bcff);
        color: var(--md-sys-color-on-primary, #381e72);
      }
      .sl-creator-btn.is-tonal {
        border-color: transparent;
        background: var(--md-sys-color-secondary-container, #4a4458);
        color: var(--md-sys-color-on-secondary-container, #e8def8);
      }
      .sl-creator-btn.is-pause-active {
        border-color: var(--md-sys-color-tertiary, #efb8c8);
        background: var(--md-sys-color-tertiary-container, #633b48);
        color: var(--md-sys-color-on-tertiary-container, #ffd8e4);
      }
      .sl-creator-search-list {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .sl-creator-res-card {
        display: flex;
        flex-direction: column;
        gap: 3px;
        padding: 9px 11px;
        border-radius: 12px;
        border: 1px solid var(--md-sys-color-outline-variant, rgba(255,255,255,0.08));
        background: var(--md-sys-color-surface-container, #1c1b22);
        color: var(--md-sys-color-on-surface, #f3edf7);
        text-align: left;
        cursor: pointer;
      }
      .sl-creator-res-card:hover {
        border-color: var(--md-sys-color-primary, #d0bcff);
      }
      .sl-creator-res-title {
        font-size: 13px;
        font-weight: 600;
      }
      .sl-creator-res-meta {
        font-size: 11px;
        opacity: 0.72;
      }
      .sl-creator-textarea {
        flex: 1;
        min-height: 0;
        width: 100%;
        box-sizing: border-box;
        resize: none;
        padding: 12px;
        border-radius: 12px;
        border: 1px solid var(--md-sys-color-outline-variant, rgba(255,255,255,0.12));
        background: var(--md-sys-color-surface-container, #1c1b22);
        color: var(--md-sys-color-on-surface, #f3edf7);
        font-family: inherit;
        font-size: 13.5px;
        line-height: 1.55;
        outline: none;
      }
      .sl-creator-textarea:focus {
        border-color: var(--md-sys-color-primary, #d0bcff);
      }
      .sl-creator-live-grid {
        flex: 1;
        min-height: 0;
        display: grid;
        grid-template-columns: 330px 1fr;
        gap: 16px;
        width: 100%;
      }
      .sl-creator-player-box {
        display: flex;
        flex-direction: column;
        gap: 12px;
        align-items: center;
        text-align: center;
      }
      .sl-creator-art {
        width: 146px;
        height: 146px;
        border-radius: 18px;
        object-fit: cover;
        background: var(--md-sys-color-surface-container-highest, #36343b);
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.35);
      }
      .sl-creator-clock {
        font-size: 28px;
        font-weight: 800;
        font-variant-numeric: tabular-nums;
        letter-spacing: 0.02em;
        color: var(--md-sys-color-primary, #d0bcff);
      }
      .sl-creator-scrub-wrap {
        width: 100%;
        display: flex;
        flex-direction: column;
        gap: 5px;
      }
      .sl-creator-scrub {
        width: 100%;
        accent-color: var(--md-sys-color-primary, #d0bcff);
        cursor: pointer;
      }
      .sl-creator-scrub-times {
        display: flex;
        justify-content: space-between;
        font-size: 11px;
        font-variant-numeric: tabular-nums;
        opacity: 0.75;
      }
      .sl-creator-transport {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        flex-wrap: wrap;
      }
      .sl-creator-pause-banner {
        width: 100%;
        padding: 9px 11px;
        border-radius: 12px;
        background: color-mix(in srgb, var(--md-sys-color-tertiary, #efb8c8) 20%, transparent);
        border: 1px dashed var(--md-sys-color-tertiary, #efb8c8);
        font-size: 12px;
        font-weight: 600;
        display: none;
      }
      .sl-creator-pause-banner.is-visible {
        display: block;
      }
      .sl-creator-live-list {
        position: relative;
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding-right: 4px;
      }
      .sl-creator-line-row {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 10px 12px;
        border-radius: 12px;
        border: 1px solid var(--md-sys-color-outline-variant, rgba(255,255,255,0.08));
        background: var(--md-sys-color-surface-container, #1c1b22);
        cursor: pointer;
        transition: border-color 120ms ease, background-color 120ms ease, transform 100ms ease;
      }
      .sl-creator-line-row:hover {
        border-color: var(--md-sys-color-primary, #d0bcff);
        background: var(--md-sys-color-surface-container-high, #25232c);
      }
      .sl-creator-line-row.is-next {
        border-color: var(--md-sys-color-primary, #d0bcff);
        background: color-mix(in srgb, var(--md-sys-color-primary, #d0bcff) 16%, var(--md-sys-color-surface-container, #1c1b22));
        box-shadow: 0 0 0 1px color-mix(in srgb, var(--md-sys-color-primary, #d0bcff) 40%, transparent);
      }
      .sl-creator-line-row.is-timed {
        border-color: color-mix(in srgb, var(--md-sys-color-primary, #d0bcff) 30%, transparent);
      }
      .sl-creator-line-row.is-pause-row {
        border-style: dashed;
        border-color: var(--md-sys-color-tertiary, #efb8c8);
        background: color-mix(in srgb, var(--md-sys-color-tertiary, #efb8c8) 12%, transparent);
      }
      .sl-creator-ts-pill {
        min-width: 72px;
        padding: 4px 8px;
        border-radius: 8px;
        font-size: 12px;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        text-align: center;
        background: var(--md-sys-color-surface-container-highest, #36343b);
        color: var(--md-sys-color-on-surface-variant, #cac4d0);
      }
      .sl-creator-line-row.is-timed .sl-creator-ts-pill {
        background: var(--md-sys-color-primary-container, #4f378b);
        color: var(--md-sys-color-on-primary-container, #eaddff);
      }
      .sl-creator-line-text {
        flex: 1;
        font-size: 14px;
        line-height: 1.35;
        word-break: break-word;
      }
      .sl-creator-mini-btn {
        border: none;
        border-radius: 8px;
        padding: 5px 8px;
        font-size: 11.5px;
        font-weight: 600;
        background: var(--md-sys-color-surface-container-highest, #36343b);
        color: var(--md-sys-color-on-surface, #f3edf7);
        cursor: pointer;
      }
      .sl-creator-mini-btn:hover {
        background: var(--md-sys-color-secondary-container, #4a4458);
      }
      .sl-creator-manual-wrap {
        flex: 1;
        min-height: 0;
        display: flex;
        flex-direction: column;
        gap: 10px;
        width: 100%;
      }
      .sl-creator-manual-toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
      }
      .sl-creator-manual-list {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding-right: 4px;
      }
      .sl-creator-manual-row {
        display: grid;
        grid-template-columns: 96px auto 1fr auto;
        align-items: center;
        gap: 8px;
        padding: 7px 10px;
        border-radius: 12px;
        background: var(--md-sys-color-surface-container-low, #16151b);
        border: 1px solid var(--md-sys-color-outline-variant, rgba(255,255,255,0.08));
      }
      .sl-creator-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 12px 20px;
        border-top: 1px solid var(--md-sys-color-outline-variant, rgba(255,255,255,0.1));
        background: var(--md-sys-color-surface-container-high, #25232c);
      }
      .sl-creator-stats {
        font-size: 12.5px;
        color: var(--md-sys-color-on-surface-variant, #cac4d0);
      }
      .sl-creator-footer-actions {
        display: flex;
        gap: 8px;
        align-items: center;
      }
      @media (max-width: 820px) {
        .sl-creator-source-grid,
        .sl-creator-live-grid {
          grid-template-columns: 1fr;
          overflow-y: auto;
        }
      }
    `;
    shadowRoot.appendChild(style);
  }

  function ensureDOM(ctx) {
    ensureStyles(ctx.shadowRoot);
    const existing = ctx.shadowRoot.getElementById(OVERLAY_ID);
    if (existing) {
      overlayEl = existing;
      return;
    }

    const el = document.createElement('div');
    el.id = OVERLAY_ID;
    el.className = 'sl-creator-overlay';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Редактор текста (Lyrics Creator)');
    el.innerHTML = `
      <div class="sl-creator-card">
        <div class="sl-creator-header">
          <div class="sl-creator-title-group">
            <h3 class="sl-creator-title">Lyrics Creator · Создание таймингов</h3>
            <span class="sl-creator-sub" id="slc-track-sub">—</span>
          </div>
          <div class="sl-creator-tabs" role="tablist">
            <button type="button" class="sl-creator-tab is-active" data-tab="source">1. Текст</button>
            <button type="button" class="sl-creator-tab" data-tab="live">2. Живая разметка</button>
            <button type="button" class="sl-creator-tab" data-tab="manual">3. Ручная разметка</button>
          </div>
          <button type="button" class="sl-creator-close" id="slc-close-btn" title="Закрыть">✕</button>
        </div>

        <div class="sl-creator-body">
          <div class="sl-creator-pane is-active" id="slc-pane-source">
            <div class="sl-creator-source-grid">
              <div class="sl-creator-panel">
                <div class="sl-creator-panel-title">Поиск plain-текста</div>
                <div class="sl-creator-search-row">
                  <input type="text" class="sl-creator-input" id="slc-search-input" placeholder="Название трека или исполнитель..." autocomplete="off" />
                  <button type="button" class="sl-creator-btn is-tonal" id="slc-search-btn">Найти</button>
                </div>
                <button type="button" class="sl-creator-btn" id="slc-import-current-btn">Загрузить текущий текст трека</button>
                <div class="sl-creator-search-list sl-tool-scroll" id="slc-search-list"></div>
              </div>
              <div class="sl-creator-panel">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                  <span class="sl-creator-panel-title">Текст песни (можно вставить свой или .lrc)</span>
                  <div style="display:flex;gap:6px;">
                    <button type="button" class="sl-creator-mini-btn" id="slc-clean-empty-btn">Убрать пустые</button>
                    <button type="button" class="sl-creator-mini-btn" id="slc-clear-text-btn">Очистить</button>
                  </div>
                </div>
                <textarea class="sl-creator-textarea sl-tool-scroll" id="slc-source-textarea" placeholder="Вставьте сюда текст песни (каждая строка с новой строки)...&#10;Или найдите plain-текст слева."></textarea>
                <div style="display:flex;justify-content:flex-end;gap:8px;">
                  <button type="button" class="sl-creator-btn" id="slc-go-manual-btn">Перейти в Ручную разметку →</button>
                  <button type="button" class="sl-creator-btn is-primary" id="slc-go-live-btn">Начать Живую разметку →</button>
                </div>
              </div>
            </div>
          </div>

          <div class="sl-creator-pane" id="slc-pane-live">
            <div class="sl-creator-live-grid">
              <div class="sl-creator-panel sl-creator-player-box">
                <img class="sl-creator-art" id="slc-art" alt="" />
                <div style="width:100%;">
                  <div style="font-weight:700;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" id="slc-player-title">—</div>
                  <div style="font-size:12px;opacity:0.72;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" id="slc-player-artist">—</div>
                </div>
                <div class="sl-creator-clock" id="slc-live-clock">00:00.00</div>
                <div class="sl-creator-scrub-wrap">
                  <input type="range" class="sl-creator-scrub" id="slc-scrub" min="0" max="1000" value="0" />
                  <div class="sl-creator-scrub-times">
                    <span id="slc-time-cur">0:00</span>
                    <span id="slc-time-dur">0:00</span>
                  </div>
                </div>
                <div class="sl-creator-transport">
                  <button type="button" class="sl-creator-mini-btn" id="slc-seek-start" title="В начало">⏮ 0:00</button>
                  <button type="button" class="sl-creator-mini-btn" id="slc-seek-m5">-5с</button>
                  <button type="button" class="sl-creator-mini-btn" id="slc-seek-m2">-2с</button>
                  <button type="button" class="sl-creator-btn is-primary" id="slc-play-btn" style="min-width:86px;">▶ Играть</button>
                  <button type="button" class="sl-creator-mini-btn" id="slc-seek-p2">+2с</button>
                  <button type="button" class="sl-creator-mini-btn" id="slc-seek-p5">+5с</button>
                </div>
                <button type="button" class="sl-creator-btn is-tonal" id="slc-mark-next-btn" style="width:100%;">
                  ✓ Присвоить время следующей строке (Пробел)
                </button>
                <button type="button" class="sl-creator-btn" id="slc-pause-marker-btn" style="width:100%;">
                  ♪ Пауза / Проигрыш (P)
                </button>
                <div class="sl-creator-pause-banner" id="slc-pause-banner">
                  ♪ Идёт пауза / проигрыш — нажмите на следующую строчку, когда начнётся вокал
                </div>
                <div style="display:flex;gap:6px;width:100%;margin-top:auto;">
                  <button type="button" class="sl-creator-mini-btn" id="slc-undo-btn" style="flex:1;">↩ Отменить</button>
                  <button type="button" class="sl-creator-mini-btn" id="slc-reset-timings-btn" style="flex:1;">Сбросить тайминги</button>
                </div>
              </div>

              <div class="sl-creator-panel">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                  <span class="sl-creator-panel-title">Нажимайте на строчку в момент её звучания</span>
                  <span style="font-size:11.5px;opacity:0.7;">Клик по строке = текущий тайминг</span>
                </div>
                <div class="sl-creator-live-list sl-tool-scroll" id="slc-live-list"></div>
              </div>
            </div>
          </div>

          <div class="sl-creator-pane" id="slc-pane-manual">
            <div class="sl-creator-manual-wrap">
              <div class="sl-creator-manual-toolbar">
                <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                  <button type="button" class="sl-creator-btn is-tonal" id="slc-manual-view-table">Таблица строк</button>
                  <button type="button" class="sl-creator-btn" id="slc-manual-view-raw">Исходный .LRC</button>
                  <button type="button" class="sl-creator-mini-btn" id="slc-manual-add-line">+ Строка</button>
                  <button type="button" class="sl-creator-mini-btn" id="slc-manual-add-pause">+ Пауза (♪)</button>
                  <button type="button" class="sl-creator-mini-btn" id="slc-manual-sort-btn">Сортировать</button>
                </div>
                <div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap;">
                  <span style="font-size:11.5px;opacity:0.75;">Сдвиг всех:</span>
                  <button type="button" class="sl-creator-mini-btn" data-shift="-0.5">-0.5с</button>
                  <button type="button" class="sl-creator-mini-btn" data-shift="-0.1">-0.1с</button>
                  <button type="button" class="sl-creator-mini-btn" data-shift="0.1">+0.1с</button>
                  <button type="button" class="sl-creator-mini-btn" data-shift="0.5">+0.5с</button>
                </div>
              </div>
              <div class="sl-creator-manual-list sl-tool-scroll" id="slc-manual-table"></div>
              <div id="slc-manual-raw-wrap" style="display:none;flex:1;min-height:0;flex-direction:column;gap:8px;">
                <textarea class="sl-creator-textarea sl-tool-scroll" id="slc-manual-raw-textarea" placeholder="[00:12.34] Текст строки..."></textarea>
                <div style="display:flex;justify-content:flex-end;">
                  <button type="button" class="sl-creator-btn is-tonal" id="slc-apply-raw-btn">Разобрать .LRC в таблицу</button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="sl-creator-footer">
          <div class="sl-creator-stats" id="slc-stats">Размечено: 0 из 0 строк</div>
          <div class="sl-creator-footer-actions">
            <button type="button" class="sl-creator-btn" id="slc-download-lrc-btn">Скачать .lrc</button>
            <button type="button" class="sl-creator-btn is-primary" id="slc-apply-save-btn">Сохранить и применить к треку</button>
          </div>
        </div>
      </div>
    `;

    ctx.dialog.appendChild(el);
    overlayEl = el;
    bindEvents();
  }

  function q(id) {
    return overlayEl ? overlayEl.querySelector(`#${id}`) : null;
  }

  function syncEntriesFromSourceTextarea() {
    const ta = q('slc-source-textarea');
    if (!ta) return;
    const raw = ta.value;
    const parsed = parseTextToEntries(raw);
    if (parsed.length === 0) {
      entries = [];
      return;
    }

    const oldLyrics = entries.filter((e) => e.type === 'lyric');
    const hasIncomingTs = parsed.some((e) => e.time !== null);
    if (!hasIncomingTs && oldLyrics.length > 0) {
      let oldIdx = 0;
      for (const p of parsed) {
        if (oldIdx < oldLyrics.length && oldLyrics[oldIdx].text === p.text) {
          p.time = oldLyrics[oldIdx].time;
          oldIdx++;
        }
      }
    }
    entries = parsed;
    isInPause = false;
  }

  function switchTab(tab) {
    if (activeTab === 'source' && tab !== 'source') {
      syncEntriesFromSourceTextarea();
    }
    activeTab = tab;
    overlayEl.querySelectorAll('.sl-creator-tab').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.tab === tab);
    });
    ['source', 'live', 'manual'].forEach((t) => {
      q(`slc-pane-${t}`)?.classList.toggle('is-active', t === tab);
    });
    if (tab === 'live') {
      renderLiveList();
      updateLivePlayerUI();
    } else if (tab === 'manual') {
      renderManualView();
    }
    renderStats();
  }

  function renderStats() {
    const s = getStats();
    const el = q('slc-stats');
    if (el) {
      el.textContent = `Размечено: ${s.timed} из ${s.total} строк · Пауз (♪): ${s.pauses}`;
    }
  }

  function renderSearchResults() {
    const list = q('slc-search-list');
    if (!list) return;
    if (searching) {
      list.innerHTML = `<div style="padding:14px;text-align:center;font-size:12px;opacity:0.7;">Ищем тексты...</div>`;
      return;
    }
    if (!searchResults.length) {
      list.innerHTML = `<div style="padding:14px;text-align:center;font-size:12px;opacity:0.65;">Нажмите «Найти», чтобы найти plain-текст, или вставьте свой справа.</div>`;
      return;
    }
    list.innerHTML = '';
    for (const item of searchResults) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'sl-creator-res-card';
      const plain = item.plainLyrics || (item.syncedLyrics ? item.syncedLyrics.replace(/\[\d{1,3}:\d{2}(?:\.\d{1,3})?\]/g, '').trim() : '');
      const lineCount = plain ? plain.split(/\r?\n/).filter((l) => l.trim()).length : 0;
      card.innerHTML = `
        <span class="sl-creator-res-title">${hostCtx.escapeHtml(item.trackName || item.name || 'Без названия')}</span>
        <span class="sl-creator-res-meta">${hostCtx.escapeHtml(item.artistName || '—')} · ${lineCount} строк${item.syncedLyrics ? ' · есть LRC' : ' · Plain'}</span>
      `;
      card.addEventListener('click', () => {
        const ta = q('slc-source-textarea');
        if (ta) {
          ta.value = plain;
          syncEntriesFromSourceTextarea();
          renderStats();
          hostCtx.showLyricsToast('Текст загружен в редактор');
        }
      });
      list.appendChild(card);
    }
  }

  function runPlainSearch(query) {
    const qStr = String(query || '').trim();
    if (!qStr) return;
    searching = true;
    searchResults = [];
    renderSearchResults();

    const merged = [];
    let pending = 2;
    const finish = () => {
      pending--;
      if (pending > 0) return;
      searching = false;
      const seen = new Set();
      searchResults = merged.filter((r) => {
        const hasText = Boolean((r.plainLyrics && r.plainLyrics.trim()) || (r.syncedLyrics && r.syncedLyrics.trim()));
        if (!hasText) return false;
        const key = `${r.trackName || r.name || ''}::${r.artistName || ''}::${(r.plainLyrics || r.syncedLyrics || '').slice(0, 40)}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      }).slice(0, 16);
      renderSearchResults();
    };

    chrome.runtime.sendMessage({ type: 'SEARCH_LYRICS_MANUAL', payload: { query: qStr } }, (res) => {
      if (!chrome.runtime.lastError && res?.ok && Array.isArray(res.results)) {
        merged.push(...res.results);
      }
      finish();
    });
    chrome.runtime.sendMessage({ type: 'SEARCH_LIRIQQ_MANUAL', payload: { query: qStr } }, (res) => {
      if (!chrome.runtime.lastError && res?.ok && Array.isArray(res.results)) {
        merged.push(...res.results);
      }
      finish();
    });
  }

  function assignTimestampToEntry(entryIdx) {
    if (entryIdx < 0 || entryIdx >= entries.length) return;
    pushUndo();
    const now = Math.max(0, getCurrentTimeSec());
    entries[entryIdx].time = now;
    isInPause = false;
    renderLiveList(true);
    renderStats();
  }

  function insertPauseAtCurrentTime() {
    pushUndo();
    const now = Math.max(0, getCurrentTimeSec());
    const nextIdx = findNextUntimedLyricIndex();
    const pauseObj = {
      id: nextEntryId++,
      type: 'pause',
      text: '',
      time: now
    };
    if (nextIdx >= 0) {
      entries.splice(nextIdx, 0, pauseObj);
    } else {
      entries.push(pauseObj);
    }
    isInPause = true;
    renderLiveList(true);
    renderStats();
    hostCtx?.showLyricsToast(`♪ Пауза отмечена на ${formatLrcTimestamp(now)}`);
  }

  function renderLiveList(scrollToNext = false) {
    const list = q('slc-live-list');
    const pauseBanner = q('slc-pause-banner');
    const pauseBtn = q('slc-pause-marker-btn');
    if (pauseBanner) pauseBanner.classList.toggle('is-visible', isInPause);
    if (pauseBtn) pauseBtn.classList.toggle('is-pause-active', isInPause);
    if (!list) return;

    if (!entries.length) {
      list.innerHTML = `<div style="padding:28px;text-align:center;font-size:13px;opacity:0.7;">Сначала добавьте или найдите текст во вкладке «1. Текст»</div>`;
      return;
    }

    const nextIdx = findNextUntimedLyricIndex();
    list.innerHTML = '';

    entries.forEach((entry, idx) => {
      const row = document.createElement('div');
      row.className = 'sl-creator-line-row';
      if (entry.type === 'pause') row.classList.add('is-pause-row');
      if (entry.time !== null && Number.isFinite(entry.time)) row.classList.add('is-timed');
      if (idx === nextIdx) row.classList.add('is-next');

      const pill = document.createElement('span');
      pill.className = 'sl-creator-ts-pill';
      pill.textContent = entry.time !== null && Number.isFinite(entry.time)
        ? `[${formatLrcTimestamp(entry.time)}]`
        : '--:--.--';

      const txt = document.createElement('span');
      txt.className = 'sl-creator-line-text';
      txt.textContent = entry.type === 'pause' ? '♪ Пауза / Проигрыш' : entry.text;

      row.appendChild(pill);
      row.appendChild(txt);

      if (entry.time !== null && Number.isFinite(entry.time)) {
        const playBtn = document.createElement('button');
        playBtn.type = 'button';
        playBtn.className = 'sl-creator-mini-btn';
        playBtn.textContent = '▶';
        playBtn.title = 'Перемотать к этой строке';
        playBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          hostCtx?.seekToSeconds(entry.time);
        });
        row.appendChild(playBtn);
      }

      const clearBtn = document.createElement('button');
      clearBtn.type = 'button';
      clearBtn.className = 'sl-creator-mini-btn';
      clearBtn.textContent = entry.type === 'pause' ? '✕' : '↺';
      clearBtn.title = entry.type === 'pause' ? 'Удалить паузу' : 'Сбросить тайминг строки';
      clearBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        pushUndo();
        if (entry.type === 'pause') {
          entries.splice(idx, 1);
          isInPause = false;
        } else {
          entry.time = null;
        }
        renderLiveList(false);
        renderStats();
      });
      row.appendChild(clearBtn);

      row.addEventListener('click', () => {
        if (entry.type === 'pause') {
          hostCtx?.seekToSeconds(entry.time || 0);
          return;
        }
        assignTimestampToEntry(idx);
      });

      list.appendChild(row);
      if (scrollToNext && idx === nextIdx) {
        const targetTop = row.offsetTop - list.clientHeight / 2 + row.clientHeight / 2;
        list.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
      }
    });
  }

  function renderManualView() {
    const tableEl = q('slc-manual-table');
    const rawWrap = q('slc-manual-raw-wrap');
    const rawTa = q('slc-manual-raw-textarea');
    q('slc-manual-view-table')?.classList.toggle('is-tonal', manualSubMode === 'table');
    q('slc-manual-view-raw')?.classList.toggle('is-tonal', manualSubMode === 'raw');

    if (manualSubMode === 'raw') {
      if (tableEl) tableEl.style.display = 'none';
      if (rawWrap) rawWrap.style.display = 'flex';
      if (rawTa) rawTa.value = buildLrcString();
      return;
    }

    if (tableEl) tableEl.style.display = 'flex';
    if (rawWrap) rawWrap.style.display = 'none';
    if (!tableEl) return;

    tableEl.innerHTML = '';
    if (!entries.length) {
      tableEl.innerHTML = `<div style="padding:24px;text-align:center;font-size:13px;opacity:0.7;">Нет строк. Добавьте текст во вкладке «1. Текст» или нажмите «+ Строка».</div>`;
      return;
    }

    entries.forEach((entry, idx) => {
      const row = document.createElement('div');
      row.className = 'sl-creator-manual-row';

      const tsInput = document.createElement('input');
      tsInput.type = 'text';
      tsInput.className = 'sl-creator-input';
      tsInput.style.fontVariantNumeric = 'tabular-nums';
      tsInput.style.padding = '6px 8px';
      tsInput.placeholder = '00:00.00';
      tsInput.value = entry.time !== null && Number.isFinite(entry.time) ? formatLrcTimestamp(entry.time) : '';
      tsInput.addEventListener('change', () => {
        const parsed = parseLrcTimestamp(tsInput.value);
        entry.time = parsed;
        tsInput.value = parsed !== null ? formatLrcTimestamp(parsed) : '';
        renderStats();
      });

      const nudgeGroup = document.createElement('div');
      nudgeGroup.style.display = 'flex';
      nudgeGroup.style.gap = '4px';

      const mBtn = document.createElement('button');
      mBtn.type = 'button';
      mBtn.className = 'sl-creator-mini-btn';
      mBtn.textContent = '-0.2';
      mBtn.title = 'Сдвинуть на -0.2с';
      mBtn.addEventListener('click', () => {
        entry.time = Math.max(0, (entry.time ?? getCurrentTimeSec()) - 0.2);
        tsInput.value = formatLrcTimestamp(entry.time);
        renderStats();
      });

      const pBtn = document.createElement('button');
      pBtn.type = 'button';
      pBtn.className = 'sl-creator-mini-btn';
      pBtn.textContent = '+0.2';
      pBtn.title = 'Сдвинуть на +0.2с';
      pBtn.addEventListener('click', () => {
        entry.time = Math.max(0, (entry.time ?? getCurrentTimeSec()) + 0.2);
        tsInput.value = formatLrcTimestamp(entry.time);
        renderStats();
      });

      const nowBtn = document.createElement('button');
      nowBtn.type = 'button';
      nowBtn.className = 'sl-creator-mini-btn';
      nowBtn.textContent = '⏱';
      nowBtn.title = 'Взять текущее время плеера';
      nowBtn.addEventListener('click', () => {
        entry.time = Math.max(0, getCurrentTimeSec());
        tsInput.value = formatLrcTimestamp(entry.time);
        renderStats();
      });

      const seekBtn = document.createElement('button');
      seekBtn.type = 'button';
      seekBtn.className = 'sl-creator-mini-btn';
      seekBtn.textContent = '▶';
      seekBtn.title = 'Перемотать плеер сюда';
      seekBtn.addEventListener('click', () => {
        if (entry.time !== null && Number.isFinite(entry.time)) {
          hostCtx?.seekToSeconds(entry.time);
        }
      });

      nudgeGroup.append(mBtn, pBtn, nowBtn, seekBtn);

      const textInput = document.createElement('input');
      textInput.type = 'text';
      textInput.className = 'sl-creator-input';
      textInput.style.padding = '6px 9px';
      textInput.placeholder = entry.type === 'pause' ? '♪ Пауза / Проигрыш' : 'Текст строки...';
      textInput.value = entry.text || '';
      textInput.addEventListener('input', () => {
        entry.text = textInput.value;
        entry.type = entry.text.trim() ? 'lyric' : 'pause';
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'sl-creator-mini-btn';
      delBtn.textContent = '✕';
      delBtn.title = 'Удалить строку';
      delBtn.addEventListener('click', () => {
        pushUndo();
        entries.splice(idx, 1);
        renderManualView();
        renderStats();
      });

      row.append(tsInput, nudgeGroup, textInput, delBtn);
      tableEl.appendChild(row);
    });
  }

  function updateLivePlayerUI() {
    if (!isModalOpen || !hostCtx) return;
    const t = hostCtx.state.track || {};
    const cur = getCurrentTimeSec();
    const dur = t.duration || 0;

    const sub = q('slc-track-sub');
    if (sub) sub.textContent = t.title ? `${t.artist || 'SoundCloud'} — ${t.title}` : 'Нет активного трека';

    const art = q('slc-art');
    if (art && t.artwork && art.dataset.src !== t.artwork) {
      art.dataset.src = t.artwork;
      art.src = t.artwork;
    }
    const pTitle = q('slc-player-title');
    if (pTitle) pTitle.textContent = t.title || 'Нет трека';
    const pArtist = q('slc-player-artist');
    if (pArtist) pArtist.textContent = t.artist || 'SoundCloud';

    const clock = q('slc-live-clock');
    if (clock) clock.textContent = formatLrcTimestamp(cur);

    const timeCur = q('slc-time-cur');
    if (timeCur) timeCur.textContent = hostCtx.formatTime(cur);
    const timeDur = q('slc-time-dur');
    if (timeDur) timeDur.textContent = hostCtx.formatTime(dur);

    const scrub = q('slc-scrub');
    if (scrub && dur > 0 && document.activeElement !== scrub) {
      scrub.value = String(Math.round((cur / dur) * 1000));
    }

    const playBtn = q('slc-play-btn');
    if (playBtn) {
      playBtn.textContent = t.isPlaying ? '⏸ Пауза' : '▶ Играть';
    }
  }

  function startRaf() {
    stopRaf();
    const tick = () => {
      if (!isModalOpen) return;
      updateLivePlayerUI();
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
  }

  function stopRaf() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function bindEvents() {
    overlayEl.addEventListener('click', (e) => {
      if (e.target === overlayEl) close();
    });
    q('slc-close-btn')?.addEventListener('click', close);

    overlayEl.querySelectorAll('.sl-creator-tab').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    q('slc-search-btn')?.addEventListener('click', () => {
      runPlainSearch(q('slc-search-input')?.value);
    });
    q('slc-search-input')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        runPlainSearch(q('slc-search-input')?.value);
      }
    });

    q('slc-import-current-btn')?.addEventListener('click', () => {
      const lyr = hostCtx?.state?.lyrics;
      const ta = q('slc-source-textarea');
      if (!ta) return;
      if (lyr?.meta?.syncedLyrics) {
        ta.value = lyr.meta.syncedLyrics;
      } else if (lyr?.plainText) {
        ta.value = lyr.plainText;
      } else {
        hostCtx?.showLyricsToast('У текущего трека нет загруженного текста');
        return;
      }
      syncEntriesFromSourceTextarea();
      renderStats();
      hostCtx?.showLyricsToast('Текущий текст загружен в редактор');
    });

    q('slc-clean-empty-btn')?.addEventListener('click', () => {
      const ta = q('slc-source-textarea');
      if (!ta) return;
      ta.value = ta.value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).join('\n');
    });

    q('slc-clear-text-btn')?.addEventListener('click', () => {
      const ta = q('slc-source-textarea');
      if (ta) ta.value = '';
      entries = [];
      renderStats();
    });

    q('slc-go-live-btn')?.addEventListener('click', () => switchTab('live'));
    q('slc-go-manual-btn')?.addEventListener('click', () => switchTab('manual'));

    q('slc-play-btn')?.addEventListener('click', () => hostCtx?.togglePlayPause());
    q('slc-seek-start')?.addEventListener('click', () => hostCtx?.seekToSeconds(0));
    q('slc-seek-m5')?.addEventListener('click', () => hostCtx?.seekToSeconds(Math.max(0, getCurrentTimeSec() - 5)));
    q('slc-seek-m2')?.addEventListener('click', () => hostCtx?.seekToSeconds(Math.max(0, getCurrentTimeSec() - 2)));
    q('slc-seek-p2')?.addEventListener('click', () => hostCtx?.seekToSeconds(getCurrentTimeSec() + 2));
    q('slc-seek-p5')?.addEventListener('click', () => hostCtx?.seekToSeconds(getCurrentTimeSec() + 5));

    q('slc-scrub')?.addEventListener('input', (e) => {
      const dur = hostCtx?.state?.track?.duration || 0;
      if (dur > 0) {
        hostCtx.seekToSeconds((Number(e.target.value) / 1000) * dur);
      }
    });

    q('slc-mark-next-btn')?.addEventListener('click', () => {
      const idx = findNextUntimedLyricIndex();
      if (idx >= 0) {
        assignTimestampToEntry(idx);
      } else {
        hostCtx?.showLyricsToast('Все строки уже размечены!');
      }
    });

    q('slc-pause-marker-btn')?.addEventListener('click', insertPauseAtCurrentTime);

    q('slc-undo-btn')?.addEventListener('click', () => {
      if (popUndo()) {
        renderLiveList(false);
        renderStats();
      }
    });

    q('slc-reset-timings-btn')?.addEventListener('click', () => {
      pushUndo();
      entries = entries.filter((e) => e.type === 'lyric').map((e) => ({ ...e, time: null }));
      isInPause = false;
      renderLiveList(true);
      renderStats();
    });

    q('slc-manual-view-table')?.addEventListener('click', () => {
      manualSubMode = 'table';
      renderManualView();
    });
    q('slc-manual-view-raw')?.addEventListener('click', () => {
      manualSubMode = 'raw';
      renderManualView();
    });
    q('slc-manual-add-line')?.addEventListener('click', () => {
      pushUndo();
      entries.push({ id: nextEntryId++, type: 'lyric', text: '', time: Math.max(0, getCurrentTimeSec()) });
      renderManualView();
      renderStats();
    });
    q('slc-manual-add-pause')?.addEventListener('click', () => {
      pushUndo();
      entries.push({ id: nextEntryId++, type: 'pause', text: '', time: Math.max(0, getCurrentTimeSec()) });
      renderManualView();
      renderStats();
    });
    q('slc-manual-sort-btn')?.addEventListener('click', () => {
      pushUndo();
      entries.sort((a, b) => {
        if (a.time === null && b.time === null) return 0;
        if (a.time === null) return 1;
        if (b.time === null) return -1;
        return a.time - b.time;
      });
      renderManualView();
    });
    overlayEl.querySelectorAll('[data-shift]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const delta = parseFloat(btn.dataset.shift || '0');
        if (!delta) return;
        pushUndo();
        entries.forEach((e) => {
          if (e.time !== null && Number.isFinite(e.time)) {
            e.time = Math.max(0, e.time + delta);
          }
        });
        renderManualView();
        hostCtx?.showLyricsToast(`Тайминги сдвинуты на ${delta > 0 ? '+' : ''}${delta}с`);
      });
    });
    q('slc-apply-raw-btn')?.addEventListener('click', () => {
      const raw = q('slc-manual-raw-textarea')?.value || '';
      pushUndo();
      entries = parseTextToEntries(raw);
      manualSubMode = 'table';
      renderManualView();
      renderStats();
      hostCtx?.showLyricsToast('LRC разобран в таблицу');
    });

    q('slc-download-lrc-btn')?.addEventListener('click', () => {
      if (activeTab === 'source') syncEntriesFromSourceTextarea();
      const lrc = buildLrcString();
      const s = getStats();
      if (s.timed === 0) {
        hostCtx?.showLyricsToast('Сначала проставьте хотя бы один тайминг');
        return;
      }
      const t = hostCtx?.state?.track || {};
      const name = hostCtx.sanitizeFilename(`${t.artist || ''} - ${t.title || 'lyrics'}`.replace(/^\s*-\s*/, ''));
      hostCtx.downloadBlobFile(`${name}.lrc`, new Blob([lrc], { type: 'text/plain;charset=utf-8' }));
      hostCtx.showLyricsToast('Файл .lrc скачан');
    });

    q('slc-apply-save-btn')?.addEventListener('click', () => {
      if (activeTab === 'source') syncEntriesFromSourceTextarea();
      if (activeTab === 'manual' && manualSubMode === 'raw') {
        const raw = q('slc-manual-raw-textarea')?.value || '';
        entries = parseTextToEntries(raw);
      }
      const s = getStats();
      if (s.timed === 0) {
        hostCtx?.showLyricsToast('Сначала проставьте тайминги хотя бы для одной строки');
        return;
      }
      const lrc = buildLrcString();
      const plain = buildPlainText();
      const t = hostCtx?.state?.track || {};
      const record = {
        id: `creator_${Date.now()}`,
        trackName: t.title || 'Custom Track',
        artistName: t.artist || 'SoundCloud',
        duration: t.duration || 0,
        syncedLyrics: lrc,
        plainLyrics: plain,
        source: 'creator',
        sourceLabel: 'Lyrics Creator',
        forcePlain: false
      };
      hostCtx.saveChosenRecordForTrack(record);
      hostCtx.applyLyricsRecord(record, { userSelected: true });
      hostCtx.showLyricsToast('Тайминги сохранены и применены к треку!');
      close();
    });
  }

  function open(ctx) {
    hostCtx = ctx;
    ensureDOM(ctx);
    isModalOpen = true;
    overlayEl.classList.add('is-open');

    const t = ctx.state?.track || {};
    const searchInput = q('slc-search-input');
    if (searchInput && !searchInput.value.trim()) {
      searchInput.value = [t.artist, t.title].filter(Boolean).join(' ').trim();
    }

    const ta = q('slc-source-textarea');
    if (ta && !ta.value.trim()) {
      if (ctx.state?.lyrics?.meta?.syncedLyrics) {
        ta.value = ctx.state.lyrics.meta.syncedLyrics;
      } else if (ctx.state?.lyrics?.plainText) {
        ta.value = ctx.state.lyrics.plainText;
      }
      syncEntriesFromSourceTextarea();
    }

    renderSearchResults();
    renderStats();
    updateLivePlayerUI();
    startRaf();
  }

  function close() {
    isModalOpen = false;
    stopRaf();
    if (overlayEl) overlayEl.classList.remove('is-open');
    if (hostCtx?.dialog) {
      hostCtx.dialog.scrollTop = 0;
      hostCtx.dialog.scrollLeft = 0;
    }
  }

  function handleHotkey(detail) {
    if (!isModalOpen || activeTab !== 'live') return false;
    if (!detail) return false;
    if (detail.action === 'toggle-play') {
      const idx = findNextUntimedLyricIndex();
      if (idx >= 0) {
        assignTimestampToEntry(idx);
        return true;
      }
    }
    if (detail.action === 'seek-delta') {
      const delta = detail.delta > 0 ? 2 : -2;
      hostCtx?.seekToSeconds(Math.max(0, getCurrentTimeSec() + delta));
      return true;
    }
    return false;
  }

  window.addEventListener('keydown', (e) => {
    if (!isModalOpen || activeTab !== 'live') return;
    const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
    const target = path[0] || e.target;
    const tag = target?.tagName?.toUpperCase() || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.code === 'KeyP' && !e.repeat && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      e.stopPropagation();
      insertPauseAtCurrentTime();
    } else if (e.code === 'Backspace' && !e.repeat && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      e.stopPropagation();
      if (popUndo()) {
        renderLiveList(false);
        renderStats();
      }
    }
  }, true);

  window.SoundLyricsCreator = {
    open,
    close,
    isOpen: () => isModalOpen,
    handleHotkey
  };
})();
