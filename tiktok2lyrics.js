(() => {
  'use strict';

  const OVERLAY_ID = 'sl-tiktok-overlay';
  const STYLE_ID = 'sl-tiktok-styles';

  let hostCtx = null;
  let overlayEl = null;
  let isModalOpen = false;
  let isExporting = false;
  let cancelRequested = false;

  const cfg = {
    cardPosition: 'bottom',
    title: '',
    artist: '',
    coverBitmap: null,
    coverCustom: false,
    bgMode: 'auto',
    bgBitmap: null,
    bgGifFrames: null,
    bgGifTotalMs: 0,
    bgCustom: false,
    bgSolidColor: '#12101a',
    bgBlur: 24,
    bgScrim: 45,
    startSec: 0,
    endSec: 20,
    startLineIdx: -1,
    endLineIdx: -1,
    previewSec: 0,
    resolution: '720x1280',
    fps: 30,
    showTranslation: true
  };

  function ensureStyles(shadowRoot) {
    if (shadowRoot.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .sl-tt-overlay {
        position: absolute;
        inset: 0;
        z-index: 125;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 16px;
        background: rgba(8, 7, 12, 0.76);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
      }
      .sl-tt-overlay.is-open {
        display: flex;
      }
      .sl-tt-card {
        width: min(1040px, 100%);
        height: min(760px, 100%);
        display: flex;
        flex-direction: column;
        border-radius: 24px;
        background: var(--md-sys-color-surface-container, #1c1b22);
        border: 1px solid var(--md-sys-color-outline-variant, rgba(255,255,255,0.12));
        box-shadow: 0 24px 64px rgba(0, 0, 0, 0.56);
        color: var(--md-sys-color-on-surface, #f3edf7);
        overflow: hidden;
      }
      .sl-tt-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 14px 20px;
        border-bottom: 1px solid var(--md-sys-color-outline-variant, rgba(255,255,255,0.1));
        background: var(--md-sys-color-surface-container-high, #25232c);
      }
      .sl-tt-title {
        font-size: 16px;
        font-weight: 700;
        margin: 0;
      }
      .sl-tt-sub {
        font-size: 12px;
        color: var(--md-sys-color-on-surface-variant, #cac4d0);
      }
      .sl-tt-close {
        width: 34px;
        height: 34px;
        border-radius: 50%;
        border: none;
        background: transparent;
        color: var(--md-sys-color-on-surface-variant, #cac4d0);
        font-size: 18px;
        cursor: pointer;
      }
      .sl-tt-close:hover {
        background: var(--md-sys-color-surface-container-highest, #36343b);
        color: var(--md-sys-color-on-surface, #fff);
      }
      .sl-tt-body {
        flex: 1;
        min-height: 0;
        display: grid;
        grid-template-columns: 330px 1fr;
        gap: 18px;
        padding: 16px 20px;
        overflow: hidden;
      }
      .sl-tt-preview-col {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 10px;
        min-height: 0;
      }
      .sl-tt-canvas-frame {
        position: relative;
        width: 280px;
        aspect-ratio: 9 / 16;
        max-height: calc(100% - 76px);
        border-radius: 18px;
        overflow: hidden;
        background: #0b0910;
        border: 1px solid var(--md-sys-color-outline-variant, rgba(255,255,255,0.14));
        box-shadow: 0 14px 36px rgba(0, 0, 0, 0.48);
      }
      .sl-tt-canvas {
        width: 100%;
        height: 100%;
        display: block;
      }
      .sl-tt-preview-scrub-wrap {
        width: 280px;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .sl-tt-controls-col {
        min-height: 0;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding-right: 4px;
      }
      .sl-tt-section {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 12px 14px;
        border-radius: 16px;
        background: var(--md-sys-color-surface-container-low, #16151b);
        border: 1px solid var(--md-sys-color-outline-variant, rgba(255,255,255,0.08));
      }
      .sl-tt-sec-title {
        font-size: 12.5px;
        font-weight: 700;
        color: var(--md-sys-color-on-surface, #f3edf7);
      }
      .sl-tt-row {
        display: flex;
        gap: 8px;
        align-items: center;
        flex-wrap: wrap;
      }
      .sl-tt-grid-2 {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
      }
      .sl-tt-input {
        width: 100%;
        min-width: 0;
        box-sizing: border-box;
        padding: 7px 10px;
        border-radius: 10px;
        border: 1px solid var(--md-sys-color-outline-variant, rgba(255,255,255,0.14));
        background: var(--md-sys-color-surface-container, #1c1b22);
        color: var(--md-sys-color-on-surface, #f3edf7);
        font-size: 12.5px;
        outline: none;
      }
      .sl-tt-input:focus {
        border-color: var(--md-sys-color-primary, #d0bcff);
      }
      .sl-tt-seg {
        display: inline-flex;
        gap: 4px;
        padding: 3px;
        border-radius: 11px;
        background: var(--md-sys-color-surface-container, #1c1b22);
      }
      .sl-tt-seg-btn {
        border: none;
        border-radius: 8px;
        padding: 6px 11px;
        font-size: 12px;
        font-weight: 600;
        background: transparent;
        color: var(--md-sys-color-on-surface-variant, #cac4d0);
        cursor: pointer;
      }
      .sl-tt-seg-btn.is-active {
        background: var(--md-sys-color-secondary-container, #4a4458);
        color: var(--md-sys-color-on-secondary-container, #e8def8);
      }
      .sl-tt-btn {
        border: 1px solid var(--md-sys-color-outline-variant, rgba(255,255,255,0.14));
        background: var(--md-sys-color-surface-container-highest, #36343b);
        color: var(--md-sys-color-on-surface, #f3edf7);
        border-radius: 10px;
        padding: 7px 12px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
      }
      .sl-tt-btn.is-primary {
        border-color: transparent;
        background: var(--md-sys-color-primary, #d0bcff);
        color: var(--md-sys-color-on-primary, #381e72);
      }
      .sl-tt-btn:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }
      .sl-tt-lyrics-picker {
        max-height: 145px;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 3px;
        padding: 4px;
        border-radius: 10px;
        background: var(--md-sys-color-surface-container, #1c1b22);
        border: 1px solid var(--md-sys-color-outline-variant, rgba(255,255,255,0.08));
      }
      .sl-tt-lyric-btn {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 5px 8px;
        border: none;
        border-radius: 8px;
        background: transparent;
        color: var(--md-sys-color-on-surface, #f3edf7);
        font-size: 12px;
        text-align: left;
        cursor: pointer;
      }
      .sl-tt-lyric-btn:hover {
        background: var(--md-sys-color-surface-container-highest, #36343b);
      }
      .sl-tt-lyric-btn.is-in-range {
        background: color-mix(in srgb, var(--md-sys-color-primary, #d0bcff) 20%, transparent);
      }
      .sl-tt-lyric-btn.is-edge {
        background: var(--md-sys-color-primary-container, #4f378b);
        color: var(--md-sys-color-on-primary-container, #eaddff);
        font-weight: 600;
      }
      .sl-tt-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 12px 20px;
        border-top: 1px solid var(--md-sys-color-outline-variant, rgba(255,255,255,0.1));
        background: var(--md-sys-color-surface-container-high, #25232c);
      }
      .sl-tt-progress-wrap {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 5px;
        min-width: 0;
      }
      .sl-tt-progress-text {
        font-size: 12px;
        color: var(--md-sys-color-on-surface-variant, #cac4d0);
      }
      .sl-tt-progress-bar {
        width: 100%;
        height: 6px;
        border-radius: 999px;
        background: var(--md-sys-color-surface-container, #1c1b22);
        overflow: hidden;
      }
      .sl-tt-progress-fill {
        height: 100%;
        width: 0%;
        background: var(--md-sys-color-primary, #d0bcff);
        transition: width 100ms linear;
      }
      @media (max-width: 820px) {
        .sl-tt-body {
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
    el.className = 'sl-tt-overlay';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Tiktok2Lyrics — локальный генератор видео .mp4');
    el.innerHTML = `
      <div class="sl-tt-card">
        <div class="sl-tt-header">
          <div>
            <h3 class="sl-tt-title">Tiktok2Lyrics · Генератор видео (.mp4)</h3>
            <div class="sl-tt-sub">DocumentPiP без интерфейса + карточка трека + локальная сборка H.264/AAC</div>
          </div>
          <button type="button" class="sl-tt-close" id="sltt-close-btn" title="Закрыть">✕</button>
        </div>

        <div class="sl-tt-body">
          <div class="sl-tt-preview-col">
            <div class="sl-tt-canvas-frame">
              <canvas class="sl-tt-canvas" id="sltt-preview-canvas" width="540" height="960"></canvas>
            </div>
            <div class="sl-tt-preview-scrub-wrap">
              <input type="range" id="sltt-preview-scrub" min="0" max="1000" value="0" style="width:100%;accent-color:var(--md-sys-color-primary,#d0bcff);" />
              <div style="display:flex;justify-content:space-between;font-size:11px;opacity:0.75;font-variant-numeric:tabular-nums;">
                <span id="sltt-preview-time">Предпросмотр: 0:00</span>
                <span id="sltt-clip-dur">Длина: 0с</span>
              </div>
            </div>
          </div>

          <div class="sl-tt-controls-col sl-tool-scroll">
            <div class="sl-tt-section">
              <div class="sl-tt-sec-title">1. Карточка трека и обложка</div>
              <div class="sl-tt-row" style="justify-content:space-between;">
                <span style="font-size:12px;opacity:0.8;">Положение UI карточки:</span>
                <div class="sl-tt-seg">
                  <button type="button" class="sl-tt-seg-btn" id="sltt-pos-top" data-pos="top">Сверху</button>
                  <button type="button" class="sl-tt-seg-btn is-active" id="sltt-pos-bottom" data-pos="bottom">Снизу</button>
                </div>
              </div>
              <div class="sl-tt-grid-2">
                <input type="text" class="sl-tt-input" id="sltt-title-input" placeholder="Название трека" />
                <input type="text" class="sl-tt-input" id="sltt-artist-input" placeholder="Исполнитель" />
              </div>
              <div class="sl-tt-row">
                <button type="button" class="sl-tt-btn" id="sltt-cover-upload-btn">Заменить обложку</button>
                <button type="button" class="sl-tt-btn" id="sltt-cover-reset-btn">Обложка с SoundCloud</button>
                <input type="file" id="sltt-cover-file" accept="image/*" style="display:none;" />
              </div>
            </div>

            <div class="sl-tt-section">
              <div class="sl-tt-sec-title">2. Фон видео</div>
              <div class="sl-tt-seg" style="width:fit-content;flex-wrap:wrap;">
                <button type="button" class="sl-tt-seg-btn is-active" data-bg="auto">Авто (PiP / Обложка)</button>
                <button type="button" class="sl-tt-seg-btn" data-bg="cover">Обложка</button>
                <button type="button" class="sl-tt-seg-btn" data-bg="custom">Своё фото</button>
                <button type="button" class="sl-tt-seg-btn" data-bg="solid">Цвет</button>
              </div>
              <div class="sl-tt-row" id="sltt-bg-custom-row" style="display:none;">
                <button type="button" class="sl-tt-btn" id="sltt-bg-upload-btn">Выбрать фон (PNG / JPG)</button>
                <input type="file" id="sltt-bg-file" accept="image/*" style="display:none;" />
              </div>
              <div class="sl-tt-row" id="sltt-bg-solid-row" style="display:none;">
                <span style="font-size:12px;">Цвет фона:</span>
                <input type="color" id="sltt-bg-color" value="#12101a" />
              </div>
              <div class="sl-tt-grid-2">
                <label style="display:flex;flex-direction:column;gap:4px;font-size:11.5px;opacity:0.85;">
                  <span>Размытие фона: <strong id="sltt-blur-val">24px</strong></span>
                  <input type="range" id="sltt-blur-range" min="0" max="60" value="24" />
                </label>
                <label style="display:flex;flex-direction:column;gap:4px;font-size:11.5px;opacity:0.85;">
                  <span>Затемнение: <strong id="sltt-scrim-val">45%</strong></span>
                  <input type="range" id="sltt-scrim-range" min="0" max="85" value="45" />
                </label>
              </div>
            </div>

            <div class="sl-tt-section">
              <div class="sl-tt-row" style="justify-content:space-between;">
                <span class="sl-tt-sec-title">3. Промежуток (От → До)</span>
                <button type="button" class="sl-tt-btn" id="sltt-use-onrepeat-btn" style="padding:4px 9px;font-size:11.5px;">Взять из OnRepeat</button>
              </div>
              <div class="sl-tt-grid-2">
                <label style="display:flex;flex-direction:column;gap:4px;font-size:11.5px;">
                  <span>Начало (мм:сс)</span>
                  <input type="text" class="sl-tt-input" id="sltt-start-input" placeholder="0:00" />
                </label>
                <label style="display:flex;flex-direction:column;gap:4px;font-size:11.5px;">
                  <span>Конец (мм:сс)</span>
                  <input type="text" class="sl-tt-input" id="sltt-end-input" placeholder="0:20" />
                </label>
              </div>
              <div class="sl-tt-lyrics-picker sl-tool-scroll" id="sltt-lyrics-picker"></div>
            </div>

            <div class="sl-tt-section">
              <div class="sl-tt-sec-title">4. Параметры экспорта (.mp4)</div>
              <div class="sl-tt-row" style="justify-content:space-between;">
                <div class="sl-tt-seg">
                  <button type="button" class="sl-tt-seg-btn is-active" data-res="720x1280">720×1280 (HD)</button>
                  <button type="button" class="sl-tt-seg-btn" data-res="1080x1920">1080×1920 (FHD)</button>
                </div>
                <div class="sl-tt-seg">
                  <button type="button" class="sl-tt-seg-btn is-active" data-fps="30">30 FPS</button>
                  <button type="button" class="sl-tt-seg-btn" data-fps="60">60 FPS</button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="sl-tt-footer">
          <div class="sl-tt-progress-wrap">
            <div class="sl-tt-progress-text" id="sltt-status-text">Готово к локальной сборке .mp4</div>
            <div class="sl-tt-progress-bar">
              <div class="sl-tt-progress-fill" id="sltt-progress-fill"></div>
            </div>
          </div>
          <div class="sl-tt-row">
            <button type="button" class="sl-tt-btn" id="sltt-cancel-btn" style="display:none;">Отмена</button>
            <button type="button" class="sl-tt-btn is-primary" id="sltt-export-btn">Собрать и скачать .mp4</button>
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

  function setStatus(text, pct = 0) {
    const t = q('sltt-status-text');
    const f = q('sltt-progress-fill');
    if (t) t.textContent = text;
    if (f) f.style.width = `${Math.max(0, Math.min(100, pct))}%`;
  }

  function base64ToBytes(b64) {
    const clean = String(b64 || '').replace(/\s+/g, '');
    const bin = atob(clean);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function clearBgGifFrames() {
    if (Array.isArray(cfg.bgGifFrames)) {
      cfg.bgGifFrames.forEach((f) => {
        try { f.bitmap?.close?.(); } catch {}
      });
    }
    cfg.bgGifFrames = null;
    cfg.bgGifTotalMs = 0;
  }

  async function loadBitmapFromBlob(blob) {
    try {
      return await createImageBitmap(blob);
    } catch {
      return null;
    }
  }

  async function decodeBgBytes(bytes, mime) {
    clearBgGifFrames();
    if (!bytes || bytes.byteLength === 0) return null;
    const isGif = (mime && mime.includes('gif')) ||
      (bytes.length >= 6 && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46);

    if (isGif && typeof window.ImageDecoder === 'function') {
      try {
        const decoder = new ImageDecoder({ data: bytes, type: 'image/gif' });
        await decoder.tracks.ready;
        const track = decoder.tracks.selectedTrack;
        const count = Math.min(track?.frameCount || 0, 240);
        if (count > 1) {
          const frames = [];
          let totalMs = 0;
          for (let i = 0; i < count; i++) {
            const res = await decoder.decode({ frameIndex: i });
            const durMs = Math.max(33, Math.round((res.image.duration || 80000) / 1000));
            const bitmap = await createImageBitmap(res.image);
            res.image.close();
            frames.push({ bitmap, startMs: totalMs, durMs });
            totalMs += durMs;
            if (i % 10 === 0) await new Promise((r) => setTimeout(r, 0));
          }
          decoder.close();
          if (frames.length > 0) {
            cfg.bgGifFrames = frames;
            cfg.bgGifTotalMs = Math.max(1, totalMs);
            return frames[0].bitmap;
          }
        }
        decoder.close();
      } catch {
      }
    }

    return loadBitmapFromBlob(new Blob([bytes], { type: mime || 'image/jpeg' }));
  }

  async function loadBgFromSource(src) {
    const clean = String(src || '').trim();
    if (!clean) return null;
    try {
      if (clean.startsWith('data:')) {
        const commaIdx = clean.indexOf(',');
        if (commaIdx <= 0) return null;
        const header = clean.slice(5, commaIdx);
        const mime = header.split(';')[0] || 'image/png';
        if (header.includes(';base64')) {
          const bytes = base64ToBytes(clean.slice(commaIdx + 1));
          return await decodeBgBytes(bytes, mime);
        }
        const raw = decodeURIComponent(clean.slice(commaIdx + 1));
        const bytes = new TextEncoder().encode(raw);
        return await decodeBgBytes(bytes, mime);
      }
      if (/^https?:\/\//i.test(clean) && hostCtx?.fetchBinaryWithFallback) {
        const res = await hostCtx.fetchBinaryWithFallback(clean);
        if (res && res.bytes) {
          return await decodeBgBytes(res.bytes, res.mime || 'image/jpeg');
        }
      }
    } catch {
    }
    return null;
  }

  async function autoLoadTrackCoverAndBg() {
    if (!hostCtx) return;
    const t = hostCtx.state.track || {};
    cfg.coverBitmap = null;
    cfg.coverCustom = false;

    if (t.artwork) {
      const urls = [
        t.artwork.replace(/-t\d+x\d+\b|-large\b/, '-t500x500'),
        t.artwork
      ];
      try {
        const cover = await hostCtx.fetchBestCoverBinary(urls);
        if (cover && cover.bytes) {
          cfg.coverBitmap = await loadBitmapFromBlob(new Blob([cover.bytes], { type: cover.mime || 'image/jpeg' }));
        }
      } catch {
      }
    }

    if (!cfg.bgCustom) {
      const pipBg = String(hostCtx.state.pipBgData || hostCtx.state.customBgData || '').trim();
      if (pipBg) {
        cfg.bgBitmap = await loadBgFromSource(pipBg);
      } else {
        clearBgGifFrames();
        cfg.bgBitmap = null;
      }
    }
    renderPreview();
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function wrapCanvasText(ctx, str, maxWidth, fontSpec, maxLines) {
    ctx.font = fontSpec;
    const words = String(str || '').split(/\s+/).filter(Boolean);
    const out = [];
    let line = '';
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        out.push(line);
        line = word;
        if (out.length >= maxLines) break;
      } else {
        line = test;
      }
    }
    if (line && out.length < maxLines) out.push(line);
    return out;
  }

  function getDrawableBgAtTime(timeSec) {
    if (cfg.bgMode === 'cover') return cfg.coverBitmap;
    if (cfg.bgMode === 'solid') return null;
    if (cfg.bgGifFrames && cfg.bgGifFrames.length > 0 && cfg.bgGifTotalMs > 0) {
      const elapsedMs = (Math.max(0, timeSec - cfg.startSec) * 1000) % cfg.bgGifTotalMs;
      for (let i = 0; i < cfg.bgGifFrames.length; i++) {
        const f = cfg.bgGifFrames[i];
        if (elapsedMs < f.startMs + f.durMs) return f.bitmap;
      }
      return cfg.bgGifFrames[0].bitmap;
    }
    if (cfg.bgMode === 'custom') return cfg.bgBitmap;
    return cfg.bgBitmap || cfg.coverBitmap;
  }

  function drawTiktokFrame(ctx, w, h, timeSec) {
    const scale = w / 720;
    const pal = hostCtx?.getPipResolvedPalette?.() || { bg: '#12101a', accent: '#d0bcff' };
    const fontFamily = hostCtx?.resolvePipFontStack?.() || 'system-ui, -apple-system, sans-serif';

    ctx.fillStyle = cfg.bgMode === 'solid' ? cfg.bgSolidColor : (pal.bg || '#12101a');
    ctx.fillRect(0, 0, w, h);

    const bgSource = getDrawableBgAtTime(timeSec);

    if (bgSource && bgSource.width > 0 && bgSource.height > 0) {
      ctx.save();
      const blurPx = Math.round(cfg.bgBlur * scale);
      if (blurPx > 0) {
        ctx.filter = `blur(${blurPx}px)`;
      }
      const pad = blurPx * 2;
      const bw = bgSource.width;
      const bh = bgSource.height;
      const s = Math.max((w + pad * 2) / bw, (h + pad * 2) / bh);
      const dw = bw * s;
      const dh = bh * s;
      ctx.drawImage(bgSource, (w - dw) / 2, (h - dh) / 2, dw, dh);
      ctx.restore();
    }

    const scrimAlpha = Math.max(0, Math.min(0.9, cfg.bgScrim / 100));
    if (scrimAlpha > 0) {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, `rgba(9, 8, 14, ${Math.min(0.92, scrimAlpha + 0.14)})`);
      grad.addColorStop(0.5, `rgba(9, 8, 14, ${scrimAlpha})`);
      grad.addColorStop(1, `rgba(9, 8, 14, ${Math.min(0.92, scrimAlpha + 0.18)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    const lyricsState = hostCtx?.state?.lyrics || {};
    const tr = cfg.showTranslation ? hostCtx?.getPipTranslationLines?.() : null;
    let prevLine = '';
    let mainLine = '';
    let transLine = '';
    let nextLine = '';
    let lineAgeSec = 1;

    if (lyricsState.mode === 'synced' && Array.isArray(lyricsState.lines) && lyricsState.lines.length > 0) {
      const lines = lyricsState.lines;
      let idx = -1;
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].time <= timeSec) idx = i;
        else break;
      }
      if (idx >= 0) {
        lineAgeSec = Math.max(0, timeSec - lines[idx].time);
      }
      for (let i = idx - 1; i >= 0; i--) {
        if (lines[i]?.text?.trim()) {
          prevLine = tr && tr.mode === 'full' ? (tr.lines[i] || lines[i].text) : lines[i].text;
          break;
        }
      }
      const curObj = idx >= 0 ? lines[idx] : null;
      mainLine = curObj?.text?.trim()
        ? (tr && tr.mode === 'full' ? (tr.lines[idx] || curObj.text) : curObj.text)
        : '♪ ♪ ♪';
      if (curObj?.text?.trim() && tr && tr.mode === 'under' && tr.lines[idx] && tr.lines[idx] !== curObj.text) {
        transLine = tr.lines[idx];
      }
      for (let j = Math.max(0, idx + 1); j < lines.length; j++) {
        if (lines[j]?.text?.trim()) {
          nextLine = tr && tr.mode === 'full' ? (tr.lines[j] || lines[j].text) : lines[j].text;
          break;
        }
      }
    } else if (lyricsState.mode === 'plain' && lyricsState.plainText) {
      const pLines = String(lyricsState.plainText).split(/\r?\n/).filter((l) => l.trim());
      mainLine = pLines[0] || cfg.title || 'SoundLyrics';
      nextLine = pLines[1] || '';
    } else {
      mainLine = '♪ ♪ ♪';
    }

    const animT = Math.min(1, lineAgeSec / 0.24);
    const easeOut = 1 - Math.pow(1 - animT, 3);
    const slideOffset = (1 - easeOut) * (18 * scale);

    const centerY = cfg.cardPosition === 'top' ? h * 0.56 : h * 0.45;
    const maxTextW = w - 104 * scale;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const mainFontSize = Math.round(44 * scale);
    const mainLineH = Math.round(56 * scale);
    const mainFont = `800 ${mainFontSize}px ${fontFamily}`;
    const wrappedMain = wrapCanvasText(ctx, mainLine, maxTextW, mainFont, 4);
    const mainBlockH = wrappedMain.length * mainLineH;
    const mainStartY = centerY - mainBlockH / 2 + mainLineH / 2 + slideOffset;

    if (prevLine) {
      ctx.save();
      ctx.fillStyle = 'rgba(243, 237, 247, 0.36)';
      const pFont = `600 ${Math.round(28 * scale)}px ${fontFamily}`;
      const pWrapped = wrapCanvasText(ctx, prevLine, maxTextW - 24 * scale, pFont, 2);
      const pLineH = Math.round(36 * scale);
      const pBaseY = mainStartY - mainLineH * 0.9 - (pWrapped.length - 1) * pLineH;
      pWrapped.forEach((l, i) => ctx.fillText(l, w / 2, pBaseY + i * pLineH));
      ctx.restore();
    }

    ctx.save();
    ctx.globalAlpha = 0.25 + 0.75 * easeOut;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 18 * scale;
    ctx.fillStyle = '#ffffff';
    ctx.font = mainFont;
    wrappedMain.forEach((l, i) => ctx.fillText(l, w / 2, mainStartY + i * mainLineH));
    ctx.restore();

    let afterMainY = mainStartY + (wrappedMain.length - 1) * mainLineH;
    if (transLine) {
      ctx.save();
      ctx.fillStyle = pal.accent || '#d0bcff';
      const tFont = `600 ${Math.round(26 * scale)}px ${fontFamily}`;
      const tWrapped = wrapCanvasText(ctx, transLine, maxTextW - 16 * scale, tFont, 2);
      const tLineH = Math.round(34 * scale);
      afterMainY += 42 * scale;
      tWrapped.forEach((l, i) => ctx.fillText(l, w / 2, afterMainY + i * tLineH));
      afterMainY += (tWrapped.length - 1) * tLineH;
      ctx.restore();
    }

    if (nextLine) {
      ctx.save();
      ctx.fillStyle = 'rgba(243, 237, 247, 0.38)';
      const nFont = `600 ${Math.round(28 * scale)}px ${fontFamily}`;
      const nWrapped = wrapCanvasText(ctx, nextLine, maxTextW - 24 * scale, nFont, 2);
      const nLineH = Math.round(36 * scale);
      const nBaseY = afterMainY + 56 * scale;
      nWrapped.forEach((l, i) => ctx.fillText(l, w / 2, nBaseY + i * nLineH));
      ctx.restore();
    }

    const cardMarginX = 48 * scale;
    const cardW = w - cardMarginX * 2;
    const cardH = 116 * scale;
    const cardX = cardMarginX;
    const cardY = cfg.cardPosition === 'top' ? 92 * scale : h - cardH - 118 * scale;

    ctx.save();
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 26 * scale);
    ctx.fillStyle = 'rgba(20, 18, 28, 0.62)';
    ctx.fill();
    ctx.lineWidth = 1.5 * scale;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.stroke();

    const artSize = 84 * scale;
    const artX = cardX + 16 * scale;
    const artY = cardY + (cardH - artSize) / 2;
    ctx.save();
    drawRoundedRect(ctx, artX, artY, artSize, artSize, 16 * scale);
    ctx.clip();
    if (cfg.coverBitmap) {
      const cw = cfg.coverBitmap.width;
      const ch = cfg.coverBitmap.height;
      const cs = Math.max(artSize / cw, artSize / ch);
      ctx.drawImage(
        cfg.coverBitmap,
        artX + (artSize - cw * cs) / 2,
        artY + (artSize - ch * cs) / 2,
        cw * cs,
        ch * cs
      );
    } else {
      ctx.fillStyle = pal.accent || '#d0bcff';
      ctx.fillRect(artX, artY, artSize, artSize);
    }
    ctx.restore();

    const textX = artX + artSize + 18 * scale;
    const textMaxW = cardX + cardW - textX - 20 * scale;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    const titleStr = cfg.title || 'Без названия';
    const artistStr = cfg.artist || 'SoundCloud';

    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${Math.round(25 * scale)}px ${fontFamily}`;
    let displayTitle = titleStr;
    while (displayTitle.length > 1 && ctx.measureText(displayTitle).width > textMaxW) {
      displayTitle = `${displayTitle.slice(0, -2)}…`;
    }
    ctx.fillText(displayTitle, textX, cardY + cardH * 0.39);

    ctx.fillStyle = 'rgba(243, 237, 247, 0.72)';
    ctx.font = `500 ${Math.round(20 * scale)}px ${fontFamily}`;
    let displayArtist = artistStr;
    while (displayArtist.length > 1 && ctx.measureText(displayArtist).width > textMaxW) {
      displayArtist = `${displayArtist.slice(0, -2)}…`;
    }
    ctx.fillText(displayArtist, textX, cardY + cardH * 0.68);
    ctx.restore();
  }

  function renderPreview() {
    const canvas = q('sltt-preview-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dur = Math.max(0.5, cfg.endSec - cfg.startSec);
    const pTime = Math.max(cfg.startSec, Math.min(cfg.endSec, cfg.previewSec));
    drawTiktokFrame(ctx, canvas.width, canvas.height, pTime);

    const timeEl = q('sltt-preview-time');
    if (timeEl) timeEl.textContent = `Предпросмотр: ${hostCtx?.formatTimePrecise?.(pTime) || '0:00'}`;
    const durEl = q('sltt-clip-dur');
    if (durEl) durEl.textContent = `Длина: ${Math.round(dur * 10) / 10}с`;
  }

  function renderLyricsPicker() {
    const picker = q('sltt-lyrics-picker');
    if (!picker || !hostCtx) return;
    const lyr = hostCtx.state.lyrics;
    if (lyr.mode !== 'synced' || !lyr.lines.length) {
      picker.innerHTML = `<div style="padding:10px;text-align:center;font-size:11.5px;opacity:0.65;">Нет синхронизированных строк — укажите промежуток вручную сверху</div>`;
      return;
    }
    picker.innerHTML = '';
    lyr.lines.forEach((line, idx) => {
      if (!line.text || !line.text.trim()) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sl-tt-lyric-btn';
      const inRange = cfg.startLineIdx >= 0 && cfg.endLineIdx >= cfg.startLineIdx && idx >= cfg.startLineIdx && idx <= cfg.endLineIdx;
      const isEdge = idx === cfg.startLineIdx || idx === cfg.endLineIdx;
      if (isEdge) btn.classList.add('is-edge');
      else if (inRange) btn.classList.add('is-in-range');

      btn.innerHTML = `<span style="opacity:0.7;font-variant-numeric:tabular-nums;min-width:38px;">${hostCtx.formatTime(line.time)}</span><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${hostCtx.escapeHtml(line.text)}</span>`;
      btn.addEventListener('click', () => {
        if (cfg.startLineIdx < 0 || (cfg.startLineIdx >= 0 && cfg.endLineIdx > cfg.startLineIdx)) {
          cfg.startLineIdx = idx;
          cfg.endLineIdx = idx;
        } else if (idx < cfg.startLineIdx) {
          cfg.endLineIdx = cfg.startLineIdx;
          cfg.startLineIdx = idx;
        } else {
          cfg.endLineIdx = idx;
        }
        const sLine = lyr.lines[cfg.startLineIdx];
        let nextAfter = null;
        for (let j = cfg.endLineIdx + 1; j < lyr.lines.length; j++) {
          if (lyr.lines[j].time > lyr.lines[cfg.endLineIdx].time + 0.05) {
            nextAfter = lyr.lines[j];
            break;
          }
        }
        cfg.startSec = Math.max(0, sLine.time);
        cfg.endSec = nextAfter
          ? nextAfter.time
          : Math.min(hostCtx.state.track.duration || cfg.startSec + 8, cfg.startSec + 8);
        cfg.previewSec = cfg.startSec;
        if (q('sltt-start-input')) q('sltt-start-input').value = hostCtx.formatTimePrecise(cfg.startSec);
        if (q('sltt-end-input')) q('sltt-end-input').value = hostCtx.formatTimePrecise(cfg.endSec);
        if (q('sltt-preview-scrub')) q('sltt-preview-scrub').value = '0';
        renderLyricsPicker();
        renderPreview();
      });
      picker.appendChild(btn);
    });
  }

  async function fetchCurrentTrackAudioBuffer(onProgress) {
    const t = hostCtx.state.track;
    const resolved = await new Promise((resolve) => {
      chrome.runtime.sendMessage(
        {
          type: 'SC_RESOLVE_DOWNLOAD',
          payload: {
            trackUrl: t.trackUrl,
            artist: t.artist,
            title: t.title,
            duration: t.duration,
            artwork: t.artwork,
            needAudio: true
          }
        },
        (resp) => {
          if (chrome.runtime.lastError) resolve({ ok: false, error: chrome.runtime.lastError.message });
          else resolve(resp || { ok: false, error: 'Нет ответа от расширения' });
        }
      );
    });

    if (!resolved || !resolved.ok || !Array.isArray(resolved.urls) || resolved.urls.length === 0) {
      throw new Error(resolved?.error || 'Не удалось получить аудиопоток трека');
    }

    const urls = resolved.urls;
    const chunks = new Array(urls.length);
    let completed = 0;
    const batchSize = 6;
    for (let i = 0; i < urls.length; i += batchSize) {
      if (cancelRequested) throw new Error('Отменено пользователем');
      const batch = urls.slice(i, i + batchSize);
      const results = await Promise.all(
        batch.map(async (u) => {
          const r = await hostCtx.fetchBinaryWithFallback(u);
          completed++;
          onProgress(Math.round((completed / urls.length) * 100));
          return r;
        })
      );
      for (let j = 0; j < results.length; j++) {
        if (!results[j]?.bytes) throw new Error('Ошибка загрузки сегмента аудио');
        chunks[i + j] = results[j].bytes;
      }
    }

    const totalLen = chunks.reduce((s, c) => s + c.length, 0);
    const merged = new Uint8Array(totalLen);
    let pos = 0;
    for (const c of chunks) {
      merged.set(c, pos);
      pos += c.length;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const audioCtx = new AudioCtx();
    try {
      const copyBuf = merged.buffer.slice(merged.byteOffset, merged.byteOffset + merged.byteLength);
      return await audioCtx.decodeAudioData(copyBuf);
    } finally {
      audioCtx.close().catch(() => {});
    }
  }

  async function findSupportedVideoConfig(width, height, fps) {
    const codecs = ['avc1.4d002a', 'avc1.420028', 'avc1.640028', 'avc1.42001f'];
    const bitrate = width >= 1080 ? 6_500_000 : 3_800_000;
    for (const codec of codecs) {
      const config = {
        codec,
        width,
        height,
        bitrate,
        framerate: fps,
        avc: { format: 'avc' }
      };
      try {
        const sup = await VideoEncoder.isConfigSupported(config);
        if (sup && sup.supported) return config;
      } catch {
      }
    }
    return null;
  }

  async function exportLocalMp4() {
    if (isExporting) return;
    if (!window.VideoEncoder || !window.AudioEncoder || !window.SoundLyricsMp4Muxer) {
      hostCtx?.showLyricsToast('Ваш браузер не поддерживает WebCodecs (H.264 / AAC)');
      return;
    }

    const sParsed = hostCtx.parseFlexibleTime(q('sltt-start-input')?.value);
    const eParsed = hostCtx.parseFlexibleTime(q('sltt-end-input')?.value);
    if (Number.isFinite(sParsed) && Number.isFinite(eParsed) && eParsed > sParsed + 0.5) {
      cfg.startSec = Math.max(0, sParsed);
      cfg.endSec = eParsed;
    }
    const clipDuration = cfg.endSec - cfg.startSec;
    if (clipDuration < 1 || clipDuration > 180) {
      hostCtx?.showLyricsToast('Укажите промежуток от 1 до 180 секунд');
      return;
    }

    isExporting = true;
    cancelRequested = false;
    const exportBtn = q('sltt-export-btn');
    const cancelBtn = q('sltt-cancel-btn');
    if (exportBtn) exportBtn.disabled = true;
    if (cancelBtn) cancelBtn.style.display = 'inline-block';

    try {
      const [outW, outH] = cfg.resolution === '1080x1920' ? [1080, 1920] : [720, 1280];
      const fps = cfg.fps === 60 ? 60 : 30;

      const videoConfig = await findSupportedVideoConfig(outW, outH, fps);
      if (!videoConfig) {
        throw new Error('Кодек H.264 (AVC) недоступен в этом браузере');
      }

      setStatus('1/3 · Загрузка и декодирование аудио с SoundCloud...', 5);
      const audioBuffer = await fetchCurrentTrackAudioBuffer((pct) => {
        setStatus(`1/3 · Загрузка аудио с SoundCloud (${pct}%)...`, 5 + pct * 0.25);
      });
      if (cancelRequested) throw new Error('Отменено пользователем');

      const sampleRate = audioBuffer.sampleRate || 48000;
      const numChannels = Math.min(2, audioBuffer.numberOfChannels || 1);
      const muxer = new window.SoundLyricsMp4Muxer({
        width: outW,
        height: outH,
        fps,
        sampleRate,
        channels: numChannels
      });

      setStatus('2/3 · Кодирование аудио (AAC)...', 32);
      const audioConfig = {
        codec: 'mp4a.40.2',
        sampleRate,
        numberOfChannels: numChannels,
        bitrate: 192000
      };
      const audioSup = await AudioEncoder.isConfigSupported(audioConfig);
      if (audioSup && audioSup.supported) {
        let aError = null;
        const audioEncoder = new AudioEncoder({
          output: (chunk, meta) => {
            const buf = new Uint8Array(chunk.byteLength);
            chunk.copyTo(buf);
            muxer.addAudioChunk(buf, chunk.timestamp, chunk.duration, meta?.decoderConfig?.description);
          },
          error: (e) => { aError = e; }
        });
        audioEncoder.configure(audioConfig);

        const startSample = Math.max(0, Math.floor(cfg.startSec * sampleRate));
        const endSample = Math.min(audioBuffer.length, Math.floor(cfg.endSec * sampleRate));
        const totalSamples = Math.max(0, endSample - startSample);
        const frameSize = 1024;
        const ch0 = audioBuffer.getChannelData(0);
        const ch1 = numChannels > 1 ? audioBuffer.getChannelData(1) : null;

        for (let offset = 0; offset < totalSamples; offset += frameSize) {
          if (cancelRequested) throw new Error('Отменено пользователем');
          if (aError) throw aError;
          const count = Math.min(frameSize, totalSamples - offset);
          const planar = new Float32Array(count * numChannels);
          planar.set(ch0.subarray(startSample + offset, startSample + offset + count), 0);
          if (numChannels > 1 && ch1) {
            planar.set(ch1.subarray(startSample + offset, startSample + offset + count), count);
          }
          const audioData = new AudioData({
            format: 'f32-planar',
            sampleRate,
            numberOfFrames: count,
            numberOfChannels: numChannels,
            timestamp: Math.round((offset / sampleRate) * 1e6),
            data: planar
          });
          audioEncoder.encode(audioData);
          audioData.close();
          if (offset % (frameSize * 40) === 0) {
            await new Promise((r) => setTimeout(r, 0));
          }
        }
        await audioEncoder.flush();
        audioEncoder.close();
        if (aError) throw aError;
      }

      setStatus('3/3 · Рендеринг кадров видео (H.264)...', 40);
      const renderCanvas = document.createElement('canvas');
      renderCanvas.width = outW;
      renderCanvas.height = outH;
      const rCtx = renderCanvas.getContext('2d', { alpha: false });

      let vError = null;
      const videoEncoder = new VideoEncoder({
        output: (chunk, meta) => {
          const buf = new Uint8Array(chunk.byteLength);
          chunk.copyTo(buf);
          muxer.addVideoChunk(
            buf,
            chunk.timestamp,
            chunk.duration || Math.round(1e6 / fps),
            chunk.type === 'key',
            meta?.decoderConfig?.description
          );
        },
        error: (e) => { vError = e; }
      });
      videoEncoder.configure(videoConfig);

      const totalFrames = Math.max(1, Math.ceil(clipDuration * fps));
      const frameDurUs = Math.round(1e6 / fps);
      const keyframeInterval = fps * 2;

      for (let i = 0; i < totalFrames; i++) {
        if (cancelRequested) {
          videoEncoder.close();
          throw new Error('Отменено пользователем');
        }
        if (vError) throw vError;

        while (videoEncoder.encodeQueueSize > 8) {
          await new Promise((r) => setTimeout(r, 4));
        }

        const tSec = cfg.startSec + i / fps;
        drawTiktokFrame(rCtx, outW, outH, tSec);

        const frame = new VideoFrame(renderCanvas, {
          timestamp: i * frameDurUs,
          duration: frameDurUs
        });
        videoEncoder.encode(frame, { keyFrame: i % keyframeInterval === 0 });
        frame.close();

        if (i % 6 === 0 || i === totalFrames - 1) {
          const pct = Math.round(40 + ((i + 1) / totalFrames) * 56);
          setStatus(`3/3 · Рендеринг кадров (${i + 1} / ${totalFrames})...`, pct);
          await new Promise((r) => setTimeout(r, 0));
        }
      }

      setStatus('Сборка контейнера .mp4...', 98);
      await videoEncoder.flush();
      videoEncoder.close();
      if (vError) throw vError;

      const mp4Bytes = muxer.finalize();
      const baseName = hostCtx.sanitizeFilename(
        `${cfg.artist || ''} - ${cfg.title || 'tiktok2lyrics'}`.replace(/^\s*-\s*/, '')
      );
      hostCtx.downloadBlobFile(`${baseName} (Tiktok2Lyrics).mp4`, new Blob([mp4Bytes], { type: 'video/mp4' }));
      setStatus('Готово! Видео .mp4 сохранено на устройство', 100);
      hostCtx.showLyricsToast('Видео Tiktok2Lyrics (.mp4) собрано и скачано!');
    } catch (err) {
      const msg = err?.message || 'Ошибка при сборке видео';
      setStatus(`Ошибка: ${msg}`, 0);
      if (!cancelRequested) {
        hostCtx?.showLyricsToast(msg);
      }
    } finally {
      isExporting = false;
      if (exportBtn) exportBtn.disabled = false;
      if (cancelBtn) cancelBtn.style.display = 'none';
    }
  }

  function bindEvents() {
    overlayEl.addEventListener('click', (e) => {
      if (e.target === overlayEl && !isExporting) close();
    });
    q('sltt-close-btn')?.addEventListener('click', () => {
      if (!isExporting) close();
    });

    overlayEl.querySelectorAll('[data-pos]').forEach((btn) => {
      btn.addEventListener('click', () => {
        cfg.cardPosition = btn.dataset.pos === 'top' ? 'top' : 'bottom';
        overlayEl.querySelectorAll('[data-pos]').forEach((b) => b.classList.toggle('is-active', b.dataset.pos === cfg.cardPosition));
        renderPreview();
      });
    });

    q('sltt-title-input')?.addEventListener('input', (e) => {
      cfg.title = e.target.value;
      renderPreview();
    });
    q('sltt-artist-input')?.addEventListener('input', (e) => {
      cfg.artist = e.target.value;
      renderPreview();
    });

    q('sltt-cover-upload-btn')?.addEventListener('click', () => q('sltt-cover-file')?.click());
    q('sltt-cover-file')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const bmp = await loadBitmapFromBlob(file);
      if (bmp) {
        cfg.coverBitmap = bmp;
        cfg.coverCustom = true;
        renderPreview();
      }
    });
    q('sltt-cover-reset-btn')?.addEventListener('click', () => {
      autoLoadTrackCoverAndBg();
    });

    overlayEl.querySelectorAll('[data-bg]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        cfg.bgMode = btn.dataset.bg;
        overlayEl.querySelectorAll('[data-bg]').forEach((b) => b.classList.toggle('is-active', b.dataset.bg === cfg.bgMode));
        if (q('sltt-bg-custom-row')) q('sltt-bg-custom-row').style.display = cfg.bgMode === 'custom' ? 'flex' : 'none';
        if (q('sltt-bg-solid-row')) q('sltt-bg-solid-row').style.display = cfg.bgMode === 'solid' ? 'flex' : 'none';
        if (cfg.bgMode === 'auto' && cfg.bgCustom) {
          cfg.bgCustom = false;
          await autoLoadTrackCoverAndBg();
          return;
        }
        renderPreview();
      });
    });

    q('sltt-bg-upload-btn')?.addEventListener('click', () => q('sltt-bg-file')?.click());
    q('sltt-bg-file')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const bytes = new Uint8Array(await file.arrayBuffer());
      const bmp = await decodeBgBytes(bytes, file.type || 'image/jpeg');
      if (bmp) {
        cfg.bgBitmap = bmp;
        cfg.bgCustom = true;
        cfg.bgMode = 'custom';
        renderPreview();
      }
    });
    q('sltt-bg-color')?.addEventListener('input', (e) => {
      cfg.bgSolidColor = e.target.value;
      renderPreview();
    });

    q('sltt-blur-range')?.addEventListener('input', (e) => {
      cfg.bgBlur = Number(e.target.value) || 0;
      if (q('sltt-blur-val')) q('sltt-blur-val').textContent = `${cfg.bgBlur}px`;
      renderPreview();
    });
    q('sltt-scrim-range')?.addEventListener('input', (e) => {
      cfg.bgScrim = Number(e.target.value) || 0;
      if (q('sltt-scrim-val')) q('sltt-scrim-val').textContent = `${cfg.bgScrim}%`;
      renderPreview();
    });

    const syncRangeFromInputs = () => {
      const s = hostCtx.parseFlexibleTime(q('sltt-start-input')?.value);
      const e = hostCtx.parseFlexibleTime(q('sltt-end-input')?.value);
      if (Number.isFinite(s) && s >= 0) cfg.startSec = s;
      if (Number.isFinite(e) && e > cfg.startSec + 0.5) cfg.endSec = e;
      cfg.previewSec = Math.max(cfg.startSec, Math.min(cfg.endSec, cfg.previewSec));
      cfg.startLineIdx = -1;
      cfg.endLineIdx = -1;
      renderLyricsPicker();
      renderPreview();
    };
    q('sltt-start-input')?.addEventListener('change', syncRangeFromInputs);
    q('sltt-end-input')?.addEventListener('change', syncRangeFromInputs);

    q('sltt-use-onrepeat-btn')?.addEventListener('click', () => {
      const rep = hostCtx?.state?.onRepeat;
      if (!rep || rep.endSec <= rep.startSec + 0.5) {
        hostCtx?.showLyricsToast('Сначала задайте фрагмент в OnRepeat');
        return;
      }
      cfg.startSec = rep.startSec;
      cfg.endSec = rep.endSec;
      cfg.startLineIdx = rep.startLineIdx;
      cfg.endLineIdx = rep.endLineIdx;
      cfg.previewSec = cfg.startSec;
      if (q('sltt-start-input')) q('sltt-start-input').value = hostCtx.formatTimePrecise(cfg.startSec);
      if (q('sltt-end-input')) q('sltt-end-input').value = hostCtx.formatTimePrecise(cfg.endSec);
      if (q('sltt-preview-scrub')) q('sltt-preview-scrub').value = '0';
      renderLyricsPicker();
      renderPreview();
      hostCtx?.showLyricsToast('Промежуток подставлен из OnRepeat');
    });

    q('sltt-preview-scrub')?.addEventListener('input', (e) => {
      const ratio = Number(e.target.value) / 1000;
      cfg.previewSec = cfg.startSec + ratio * Math.max(0.5, cfg.endSec - cfg.startSec);
      renderPreview();
    });

    overlayEl.querySelectorAll('[data-res]').forEach((btn) => {
      btn.addEventListener('click', () => {
        cfg.resolution = btn.dataset.res;
        overlayEl.querySelectorAll('[data-res]').forEach((b) => b.classList.toggle('is-active', b.dataset.res === cfg.resolution));
      });
    });

    overlayEl.querySelectorAll('[data-fps]').forEach((btn) => {
      btn.addEventListener('click', () => {
        cfg.fps = Number(btn.dataset.fps) || 30;
        overlayEl.querySelectorAll('[data-fps]').forEach((b) => b.classList.toggle('is-active', Number(b.dataset.fps) === cfg.fps));
      });
    });

    q('sltt-export-btn')?.addEventListener('click', exportLocalMp4);
    q('sltt-cancel-btn')?.addEventListener('click', () => {
      cancelRequested = true;
      setStatus('Отмена сборки...', 0);
    });
  }

  function open(ctx) {
    hostCtx = ctx;
    ensureDOM(ctx);
    isModalOpen = true;
    overlayEl.classList.add('is-open');

    const t = ctx.state.track || {};
    cfg.title = t.title || '';
    cfg.artist = t.artist || '';
    const dur = t.duration || 30;

    const rep = ctx.state.onRepeat;
    if (rep && rep.endSec > rep.startSec + 0.5) {
      cfg.startSec = rep.startSec;
      cfg.endSec = rep.endSec;
      cfg.startLineIdx = rep.startLineIdx;
      cfg.endLineIdx = rep.endLineIdx;
    } else {
      const cur = Math.max(0, Math.floor(t.currentTime || 0));
      cfg.startSec = cur;
      cfg.endSec = Math.min(dur, cur + 20);
      if (cfg.endSec - cfg.startSec < 3) {
        cfg.startSec = 0;
        cfg.endSec = Math.min(dur, 20);
      }
      cfg.startLineIdx = -1;
      cfg.endLineIdx = -1;
    }
    cfg.previewSec = cfg.startSec;

    if (q('sltt-title-input')) q('sltt-title-input').value = cfg.title;
    if (q('sltt-artist-input')) q('sltt-artist-input').value = cfg.artist;
    if (q('sltt-start-input')) q('sltt-start-input').value = ctx.formatTimePrecise(cfg.startSec);
    if (q('sltt-end-input')) q('sltt-end-input').value = ctx.formatTimePrecise(cfg.endSec);
    if (q('sltt-preview-scrub')) q('sltt-preview-scrub').value = '0';

    setStatus('Готово к локальной сборке .mp4', 0);
    renderLyricsPicker();
    renderPreview();
    autoLoadTrackCoverAndBg();
  }

  function close() {
    if (isExporting) return;
    isModalOpen = false;
    if (overlayEl) overlayEl.classList.remove('is-open');
  }

  window.SoundLyricsTiktok2Lyrics = {
    open,
    close,
    isOpen: () => isModalOpen
  };
})();
