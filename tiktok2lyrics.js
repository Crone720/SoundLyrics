(() => {
  'use strict';

  const OVERLAY_ID = 'sl-tiktok-overlay';
  const STYLE_ID = 'sl-tiktok-styles';
  const EFFECT_STORAGE_KEY = 'scLyricsTiktokEffect';
  const EFFECT_SETTINGS_STORAGE_KEY = 'scLyricsTiktokEffectSettings';
  const LYRIC_EFFECTS = new Set(['slide', 'blur', 'words']);
  const EFFECT_TITLES = {
    slide: 'Плавный подъём',
    blur: 'Фокус',
    words: 'По словам (Karaoke)'
  };
  const DEFAULT_EFFECT_SETTINGS = {
    glowEnabled: true,
    glowStrength: 50,
    glowColorMode: 'auto',
    glowCustomColor: '#d0bcff',
    animSpeed: 1.0,
    slideDistance: 40,
    slideScale: true,
    blurAmount: 14,
    blurExit: true,
    wordsLift: 11,
    wordsDimAlpha: 22,
    wordsTintActive: false
  };

  const ICON_PLAY = `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.14v14l11-7-11-7z"/></svg>`;
  const ICON_PAUSE = `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 5h4v14H6V5zm8 0h4v14h-4V5z"/></svg>`;
  const ICON_PLAY_LG = `<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.14v14l11-7-11-7z"/></svg>`;
  const ICON_PAUSE_LG = `<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 5h4v14H6V5zm8 0h4v14h-4V5z"/></svg>`;
  const ICON_RESTART = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6v12"/><path d="M18 6l-9 6 9 6V6z" fill="currentColor" stroke="none"/></svg>`;
  const ICON_SOUND_ON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" stroke="none"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;
  const ICON_SOUND_OFF = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" stroke="none"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>`;
  const ICON_GEAR = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`;

  let hostCtx = null;
  let overlayEl = null;
  let isModalOpen = false;
  let isExporting = false;
  let cancelRequested = false;

  let isPreviewPlaying = false;
  let previewRafId = 0;
  let previewLastPerf = 0;
  let previewLastSeekPerf = 0;
  let previewWithSound = true;
  let previewStartedScPlayback = false;
  let isPreviewScrubbing = false;
  let effectSettingsOpen = false;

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
    lyricEffect: 'slide',
    effectSettings: { ...DEFAULT_EFFECT_SETTINGS },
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
        gap: 8px;
        min-height: 0;
      }
      .sl-tt-canvas-stage {
        flex: 1 1 0;
        min-height: 0;
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .sl-tt-canvas-frame {
        position: relative;
        height: 100%;
        max-height: 498px;
        max-width: 280px;
        width: auto;
        aspect-ratio: 9 / 16;
        border-radius: 18px;
        overflow: hidden;
        background: #0b0910;
        border: 1px solid var(--md-sys-color-outline-variant, rgba(255,255,255,0.14));
        box-shadow: 0 14px 36px rgba(0, 0, 0, 0.48);
        cursor: pointer;
      }
      .sl-tt-canvas {
        width: 100%;
        height: 100%;
        display: block;
      }
      .sl-tt-canvas-play-badge {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        background: rgba(8, 7, 14, 0.22);
        opacity: 0;
        transition: opacity 150ms ease;
        pointer-events: none;
      }
      .sl-tt-canvas-frame:hover .sl-tt-canvas-play-badge {
        opacity: 1;
      }
      .sl-tt-canvas-play-circle {
        width: 52px;
        height: 52px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        background: rgba(18, 16, 26, 0.72);
        border: 1px solid rgba(255, 255, 255, 0.22);
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
        color: #ffffff;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.42);
      }
      .sl-tt-preview-controls {
        flex-shrink: 0;
        width: 280px;
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .sl-tt-preview-play-btn {
        flex: 1;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        height: 34px;
        padding: 0 14px;
        border-radius: 11px;
        border: 1px solid var(--md-sys-color-outline-variant, rgba(255,255,255,0.14));
        background: var(--md-sys-color-secondary-container, #4a4458);
        color: var(--md-sys-color-on-secondary-container, #e8def8);
        font-size: 12.5px;
        font-weight: 700;
        cursor: pointer;
        transition: background 140ms ease, color 140ms ease, filter 140ms ease, transform 100ms ease;
      }
      .sl-tt-preview-play-btn:hover {
        filter: brightness(1.08);
      }
      .sl-tt-preview-play-btn:active {
        transform: scale(0.98);
      }
      .sl-tt-preview-play-btn.is-playing {
        border-color: transparent;
        background: var(--md-sys-color-primary, #d0bcff);
        color: var(--md-sys-color-on-primary, #381e72);
      }
      .sl-tt-preview-icon-btn {
        width: 34px;
        height: 34px;
        flex-shrink: 0;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border-radius: 11px;
        border: 1px solid var(--md-sys-color-outline-variant, rgba(255,255,255,0.14));
        background: var(--md-sys-color-surface-container-highest, #36343b);
        color: var(--md-sys-color-on-surface-variant, #cac4d0);
        cursor: pointer;
        transition: background 140ms ease, color 140ms ease, border-color 140ms ease;
      }
      .sl-tt-preview-icon-btn:hover {
        color: var(--md-sys-color-on-surface, #fff);
        border-color: rgba(255, 255, 255, 0.24);
      }
      .sl-tt-preview-icon-btn.is-active {
        background: color-mix(in srgb, var(--md-sys-color-primary, #d0bcff) 18%, var(--md-sys-color-surface-container, #1c1b22));
        color: var(--md-sys-color-primary, #d0bcff);
        border-color: color-mix(in srgb, var(--md-sys-color-primary, #d0bcff) 45%, transparent);
      }
      .sl-tt-preview-scrub-wrap {
        flex-shrink: 0;
        width: 280px;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .sl-tt-effect-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 7px;
      }
      .sl-tt-effect-card {
        position: relative;
        display: flex;
      }
      .sl-tt-effect-btn {
        width: 100%;
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 2px;
        padding: 9px 11px;
        border-radius: 12px;
        border: 1px solid var(--md-sys-color-outline-variant, rgba(255,255,255,0.12));
        background: var(--md-sys-color-surface-container, #1c1b22);
        color: var(--md-sys-color-on-surface, #f3edf7);
        text-align: left;
        cursor: pointer;
        transition: background 140ms ease, border-color 140ms ease, transform 100ms ease;
      }
      .sl-tt-effect-btn:hover {
        background: var(--md-sys-color-surface-container-highest, #36343b);
      }
      .sl-tt-effect-btn:active {
        transform: scale(0.985);
      }
      .sl-tt-effect-btn.is-active {
        background: var(--md-sys-color-secondary-container, #4a4458);
        color: var(--md-sys-color-on-secondary-container, #e8def8);
        border-color: color-mix(in srgb, var(--md-sys-color-primary, #d0bcff) 55%, transparent);
        padding-right: 32px;
      }
      .sl-tt-effect-btn:disabled,
      .sl-tt-effect-btn.is-disabled {
        opacity: 0.45;
        cursor: not-allowed;
        transform: none;
      }
      .sl-tt-effect-btn:disabled:hover,
      .sl-tt-effect-btn.is-disabled:hover {
        background: var(--md-sys-color-surface-container, #1c1b22);
      }
      .sl-tt-effect-gear {
        position: absolute;
        top: 6px;
        right: 6px;
        width: 24px;
        height: 24px;
        display: none;
        align-items: center;
        justify-content: center;
        border-radius: 8px;
        border: 1px solid color-mix(in srgb, var(--md-sys-color-primary, #d0bcff) 32%, transparent);
        background: color-mix(in srgb, var(--md-sys-color-surface-container, #1c1b22) 72%, transparent);
        color: var(--md-sys-color-on-secondary-container, #e8def8);
        cursor: pointer;
        transition: background 140ms ease, color 140ms ease, transform 180ms ease;
      }
      .sl-tt-effect-card.is-active .sl-tt-effect-gear {
        display: inline-flex;
      }
      .sl-tt-effect-gear:hover {
        background: var(--md-sys-color-primary-container, #4f378b);
        color: var(--md-sys-color-on-primary-container, #eaddff);
      }
      .sl-tt-effect-gear.is-open {
        background: var(--md-sys-color-primary, #d0bcff);
        color: var(--md-sys-color-on-primary, #381e72);
        border-color: transparent;
      }
      .sl-tt-effect-gear.is-open svg {
        transform: rotate(45deg);
      }
      .sl-tt-effect-gear svg {
        transition: transform 180ms ease;
      }
      .sl-tt-effect-name {
        font-size: 12.5px;
        font-weight: 700;
        line-height: 1.25;
      }
      .sl-tt-effect-desc {
        font-size: 11px;
        opacity: 0.72;
        line-height: 1.25;
      }
      .sl-tt-effect-settings {
        display: none;
        flex-direction: column;
        gap: 9px;
        padding: 10px 12px;
        border-radius: 12px;
        background: var(--md-sys-color-surface-container, #1c1b22);
        border: 1px solid var(--md-sys-color-outline-variant, rgba(255,255,255,0.1));
      }
      .sl-tt-effect-settings.is-open {
        display: flex;
      }
      .sl-tt-eff-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .sl-tt-eff-title {
        font-size: 12px;
        font-weight: 700;
        color: var(--md-sys-color-on-surface, #f3edf7);
      }
      .sl-tt-eff-reset {
        border: none;
        background: transparent;
        color: var(--md-sys-color-primary, #d0bcff);
        font-size: 11.5px;
        font-weight: 600;
        cursor: pointer;
        padding: 2px 6px;
        border-radius: 6px;
      }
      .sl-tt-eff-reset:hover {
        background: color-mix(in srgb, var(--md-sys-color-primary, #d0bcff) 14%, transparent);
      }
      .sl-tt-check-label {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 12px;
        cursor: pointer;
        user-select: none;
      }
      .sl-tt-check-label input[type="checkbox"] {
        accent-color: var(--md-sys-color-primary, #d0bcff);
        width: 14px;
        height: 14px;
        cursor: pointer;
      }
      .sl-tt-range-label {
        display: flex;
        flex-direction: column;
        gap: 4px;
        font-size: 11.5px;
        opacity: 0.88;
      }
      .sl-tt-range-label input[type="range"] {
        accent-color: var(--md-sys-color-primary, #d0bcff);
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
        .sl-tt-canvas-stage {
          flex: 0 0 auto;
          height: 390px;
        }
        .sl-tt-effect-grid {
          grid-template-columns: 1fr;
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
            <div class="sl-tt-canvas-stage">
              <div class="sl-tt-canvas-frame" id="sltt-canvas-frame" title="Нажмите для предпросмотра видео">
                <canvas class="sl-tt-canvas" id="sltt-preview-canvas" width="540" height="960"></canvas>
                <div class="sl-tt-canvas-play-badge" id="sltt-canvas-play-badge">
                  <div class="sl-tt-canvas-play-circle">${ICON_PLAY_LG}</div>
                </div>
              </div>
            </div>
            <div class="sl-tt-preview-controls">
              <button type="button" class="sl-tt-preview-play-btn" id="sltt-preview-play-btn" title="Запустить предпросмотр видео">
                ${ICON_PLAY}<span>Предпросмотр</span>
              </button>
              <button type="button" class="sl-tt-preview-icon-btn" id="sltt-preview-restart-btn" title="В начало фрагмента">
                ${ICON_RESTART}
              </button>
              <button type="button" class="sl-tt-preview-icon-btn is-active" id="sltt-preview-sound-btn" title="Звук трека в предпросмотре (вкл/выкл)">
                ${ICON_SOUND_ON}
              </button>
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
              <div class="sl-tt-sec-title">3. Эффект смены текста</div>
              <div class="sl-tt-effect-grid">
                <div class="sl-tt-effect-card is-active" data-effect-card="slide">
                  <button type="button" class="sl-tt-effect-btn is-active" data-effect="slide">
                    <span class="sl-tt-effect-name">Плавный подъём</span>
                    <span class="sl-tt-effect-desc">Скольжение и затухание</span>
                  </button>
                  <button type="button" class="sl-tt-effect-gear" data-effect-gear="slide" title="Настроить эффект" aria-label="Настроить эффект">
                    ${ICON_GEAR}
                  </button>
                </div>
                <div class="sl-tt-effect-card" data-effect-card="blur">
                  <button type="button" class="sl-tt-effect-btn" data-effect="blur">
                    <span class="sl-tt-effect-name">Фокус</span>
                    <span class="sl-tt-effect-desc">Размытие в резкость</span>
                  </button>
                  <button type="button" class="sl-tt-effect-gear" data-effect-gear="blur" title="Настроить эффект" aria-label="Настроить эффект">
                    ${ICON_GEAR}
                  </button>
                </div>
                <div class="sl-tt-effect-card" data-effect-card="words">
                  <button type="button" class="sl-tt-effect-btn" data-effect="words" id="sltt-effect-words-btn">
                    <span class="sl-tt-effect-name">По словам</span>
                    <span class="sl-tt-effect-desc" id="sltt-words-desc">Точное Karaoke по словам</span>
                  </button>
                  <button type="button" class="sl-tt-effect-gear" data-effect-gear="words" title="Настроить эффект" aria-label="Настроить эффект">
                    ${ICON_GEAR}
                  </button>
                </div>
              </div>

              <div class="sl-tt-effect-settings" id="sltt-effect-settings">
                <div class="sl-tt-eff-head">
                  <span class="sl-tt-eff-title" id="sltt-eff-settings-title">Настройки: Плавный подъём</span>
                  <button type="button" class="sl-tt-eff-reset" id="sltt-eff-reset-btn">Сбросить</button>
                </div>

                <div class="sl-tt-row" style="justify-content:space-between;">
                  <label class="sl-tt-check-label">
                    <input type="checkbox" id="sltt-eff-glow-enabled" checked />
                    <span>Подсвечивание текста</span>
                  </label>
                  <div class="sl-tt-row" id="sltt-eff-glow-color-wrap" style="gap:6px;">
                    <div class="sl-tt-seg" style="padding:2px;">
                      <button type="button" class="sl-tt-seg-btn is-active" data-glow-mode="auto" style="padding:4px 8px;font-size:11px;">Акцент</button>
                      <button type="button" class="sl-tt-seg-btn" data-glow-mode="custom" style="padding:4px 8px;font-size:11px;">Свой</button>
                    </div>
                    <input type="color" id="sltt-eff-glow-color" value="#d0bcff" style="width:26px;height:24px;border:none;background:transparent;cursor:pointer;display:none;" title="Цвет подсветки" />
                  </div>
                </div>

                <div class="sl-tt-grid-2">
                  <label class="sl-tt-range-label" id="sltt-eff-glow-strength-wrap">
                    <span>Сила подсветки: <strong id="sltt-eff-glow-strength-val">50%</strong></span>
                    <input type="range" id="sltt-eff-glow-strength" min="0" max="100" value="50" />
                  </label>
                  <label class="sl-tt-range-label">
                    <span>Скорость анимации: <strong id="sltt-eff-speed-val">1.0×</strong></span>
                    <input type="range" id="sltt-eff-speed" min="0.5" max="2" step="0.1" value="1" />
                  </label>
                </div>

                <div id="sltt-eff-opt-slide" class="sl-tt-grid-2" style="align-items:center;">
                  <label class="sl-tt-range-label">
                    <span>Сдвиг строки: <strong id="sltt-eff-slide-dist-val">40px</strong></span>
                    <input type="range" id="sltt-eff-slide-dist" min="10" max="70" value="40" />
                  </label>
                  <label class="sl-tt-check-label">
                    <input type="checkbox" id="sltt-eff-slide-scale" checked />
                    <span>Плавное увеличение</span>
                  </label>
                </div>

                <div id="sltt-eff-opt-blur" class="sl-tt-grid-2" style="display:none;align-items:center;">
                  <label class="sl-tt-range-label">
                    <span>Сила размытия: <strong id="sltt-eff-blur-amount-val">14px</strong></span>
                    <input type="range" id="sltt-eff-blur-amount" min="6" max="28" value="14" />
                  </label>
                  <label class="sl-tt-check-label">
                    <input type="checkbox" id="sltt-eff-blur-exit" checked />
                    <span>Размытие при уходе</span>
                  </label>
                </div>

                <div id="sltt-eff-opt-words" style="display:none;flex-direction:column;gap:8px;">
                  <div class="sl-tt-grid-2">
                    <label class="sl-tt-range-label">
                      <span>Подъём слова: <strong id="sltt-eff-words-lift-val">11px</strong></span>
                      <input type="range" id="sltt-eff-words-lift" min="0" max="20" value="11" />
                    </label>
                    <label class="sl-tt-range-label">
                      <span>Яркость неспетых: <strong id="sltt-eff-words-dim-val">22%</strong></span>
                      <input type="range" id="sltt-eff-words-dim" min="10" max="60" value="22" />
                    </label>
                  </div>
                  <label class="sl-tt-check-label">
                    <input type="checkbox" id="sltt-eff-words-tint" />
                    <span>Окрашивать активное слово в цвет подсветки</span>
                  </label>
                </div>
              </div>
            </div>

            <div class="sl-tt-section">
              <div class="sl-tt-row" style="justify-content:space-between;">
                <span class="sl-tt-sec-title">4. Промежуток (От → До)</span>
                <div class="sl-tt-row" style="gap:6px;">
                  <button type="button" class="sl-tt-btn" id="sltt-use-full-track-btn" style="padding:4px 9px;font-size:11.5px;">Весь трек</button>
                  <button type="button" class="sl-tt-btn" id="sltt-use-onrepeat-btn" style="padding:4px 9px;font-size:11.5px;">Взять из OnRepeat</button>
                </div>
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
              <div class="sl-tt-sec-title">5. Параметры экспорта (.mp4)</div>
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

  function clamp01(v) {
    return Math.max(0, Math.min(1, v));
  }

  function easeOutCubic(t) {
    const x = clamp01(t);
    return 1 - Math.pow(1 - x, 3);
  }

  function easeOutQuart(t) {
    const x = clamp01(t);
    return 1 - Math.pow(1 - x, 4);
  }

  function easeOutBack(t, c1 = 1.70158) {
    const x = clamp01(t);
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  function getKaraokeAvailability() {
    const st = hostCtx?.state;
    if (!st || !st.karaokeEnabled) {
      return { available: false, reason: 'Включите режим Karaoke в плеере' };
    }
    const lyr = st.lyrics;
    if (!lyr || lyr.mode !== 'synced' || !Array.isArray(lyr.lines) || lyr.lines.length === 0) {
      return { available: false, reason: 'Нужен синхронизированный текст' };
    }
    const tr = cfg.showTranslation ? hostCtx?.getPipTranslationLines?.() : null;
    if (tr && tr.mode === 'full') {
      return { available: false, reason: 'Отключите полный перевод для Karaoke' };
    }
    const hasWords = lyr.lines.some((l) => Array.isArray(l?.words) && l.words.length > 0);
    if (!hasWords) {
      return { available: false, reason: 'У этого трека нет пословных таймингов' };
    }
    return { available: true, reason: 'Точное караоке по словам' };
  }

  function getEffectiveLyricEffect() {
    const raw = LYRIC_EFFECTS.has(cfg.lyricEffect) ? cfg.lyricEffect : 'slide';
    if (raw === 'words' && !getKaraokeAvailability().available) {
      return 'slide';
    }
    return raw;
  }

  function wrapKaraokeWords(ctx, curWords, maxWidth, fontSpec, maxLines, fallbackStartSec) {
    ctx.font = fontSpec;
    const spaceW = ctx.measureText(' ').width;
    const tokens = (Array.isArray(curWords) ? curWords : [])
      .map((kw) => ({
        text: String(kw?.text || ''),
        startSec: Number.isFinite(kw?.startSec) ? kw.startSec : fallbackStartSec,
        endSec: Number.isFinite(kw?.endSec) ? kw.endSec : 0,
        spaceAfter: kw?.spaceAfter !== false
      }))
      .filter((tok) => tok.text.length > 0);

    if (!tokens.length) return [];

    const rows = [];
    let current = [];
    let currentW = 0;

    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      const tokW = ctx.measureText(tok.text).width;
      const gapBefore = current.length > 0 && current[current.length - 1].spaceAfter ? spaceW : 0;

      if (current.length > 0 && currentW + gapBefore + tokW > maxWidth) {
        rows.push({ tokens: current, totalW: currentW });
        if (rows.length >= maxLines) {
          current = [];
          break;
        }
        current = [{ ...tok, width: tokW, gapBefore: 0 }];
        currentW = tokW;
      } else {
        current.push({ ...tok, width: tokW, gapBefore });
        currentW += gapBefore + tokW;
      }
    }

    if (current.length > 0 && rows.length < maxLines) {
      rows.push({ tokens: current, totalW: currentW });
    }
    return rows;
  }

  function getEffectSettings() {
    const s = cfg.effectSettings || DEFAULT_EFFECT_SETTINGS;
    return {
      glowEnabled: s.glowEnabled !== false,
      glowStrength: Math.max(0, Math.min(100, Number.isFinite(s.glowStrength) ? s.glowStrength : DEFAULT_EFFECT_SETTINGS.glowStrength)),
      glowColorMode: s.glowColorMode === 'custom' ? 'custom' : 'auto',
      glowCustomColor: /^#[0-9a-f]{6}$/i.test(String(s.glowCustomColor || '')) ? s.glowCustomColor : DEFAULT_EFFECT_SETTINGS.glowCustomColor,
      animSpeed: Math.max(0.5, Math.min(2.0, Number.isFinite(s.animSpeed) ? s.animSpeed : DEFAULT_EFFECT_SETTINGS.animSpeed)),
      slideDistance: Math.max(10, Math.min(70, Number.isFinite(s.slideDistance) ? s.slideDistance : DEFAULT_EFFECT_SETTINGS.slideDistance)),
      slideScale: s.slideScale !== false,
      blurAmount: Math.max(6, Math.min(28, Number.isFinite(s.blurAmount) ? s.blurAmount : DEFAULT_EFFECT_SETTINGS.blurAmount)),
      blurExit: s.blurExit !== false,
      wordsLift: Math.max(0, Math.min(20, Number.isFinite(s.wordsLift) ? s.wordsLift : DEFAULT_EFFECT_SETTINGS.wordsLift)),
      wordsDimAlpha: Math.max(10, Math.min(60, Number.isFinite(s.wordsDimAlpha) ? s.wordsDimAlpha : DEFAULT_EFFECT_SETTINGS.wordsDimAlpha)),
      wordsTintActive: Boolean(s.wordsTintActive)
    };
  }

  function getResolvedGlowColor(pal, effCfg) {
    if (effCfg.glowColorMode === 'custom') return effCfg.glowCustomColor;
    return pal?.accent || '#d0bcff';
  }

  function drawLyricWordByWord(ctx, opts) {
    const {
      karaokeRows,
      w,
      mainRestStartY,
      mainLineH,
      mainFont,
      scale,
      timeSec,
      lineDurSec,
      lineRemainSec,
      hasNextLine,
      glowColor,
      effCfg
    } = opts;

    if (!Array.isArray(karaokeRows) || karaokeRows.length === 0) return;

    ctx.save();
    ctx.font = mainFont;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const speed = effCfg.animSpeed;
    const wordAnimDur = 0.20 / speed;
    const liftPx = effCfg.wordsLift * scale;
    const dimAlpha = effCfg.wordsDimAlpha / 100;
    const glowFactor = effCfg.glowEnabled ? (effCfg.glowStrength / 100) : 0;

    const exitWindow = 0.16 / speed;
    const exitAlpha = (hasNextLine && lineDurSec > 0.5 && lineRemainSec < exitWindow)
      ? (0.45 + 0.55 * clamp01(lineRemainSec / exitWindow))
      : 1;

    for (let r = 0; r < karaokeRows.length; r++) {
      const row = karaokeRows[r];
      const lineY = mainRestStartY + r * mainLineH;
      let cursorX = w / 2 - row.totalW / 2;

      for (let wi = 0; wi < row.tokens.length; wi++) {
        const tok = row.tokens[wi];
        cursorX += tok.gapBefore;
        const wordCenterX = cursorX + tok.width / 2;
        cursorX += tok.width;

        const wAge = timeSec - tok.startSec;
        const wordGlowDur = tok.endSec > tok.startSec + 0.05
          ? Math.max(0.22, Math.min(0.65, tok.endSec - tok.startSec))
          : 0.32;

        ctx.save();
        if (wAge < 0) {
          ctx.translate(wordCenterX, lineY + Math.min(8 * scale, liftPx * 0.72));
          ctx.scale(0.95, 0.95);
          ctx.globalAlpha = dimAlpha * exitAlpha;
          ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
          ctx.shadowBlur = 12 * scale;
          ctx.fillStyle = '#ffffff';
          ctx.fillText(tok.text, 0, 0);
        } else {
          const wt = clamp01(wAge / wordAnimDur);
          const popScale = liftPx > 0 ? (0.90 + 0.10 * easeOutBack(wt, 1.4)) : 1;
          const liftY = (1 - easeOutCubic(wt)) * liftPx;
          const alpha = (0.48 + 0.52 * easeOutCubic(wt)) * exitAlpha;
          const glowT = Math.max(0, 1 - wAge / wordGlowDur);

          ctx.translate(wordCenterX, lineY + liftY);
          if (Math.abs(popScale - 1) > 0.001) ctx.scale(popScale, popScale);
          ctx.globalAlpha = alpha;
          if (glowFactor > 0.01 && glowT > 0.04) {
            ctx.shadowColor = glowColor;
            ctx.shadowBlur = (10 + 34 * glowFactor * (0.45 + 0.55 * glowT)) * scale;
          } else if (glowFactor > 0.01) {
            ctx.shadowColor = glowColor;
            ctx.shadowBlur = (6 + 14 * glowFactor) * scale;
          } else {
            ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
            ctx.shadowBlur = 18 * scale;
          }
          ctx.fillStyle = (effCfg.wordsTintActive && glowT > 0.14) ? glowColor : '#ffffff';
          ctx.fillText(tok.text, 0, 0);
        }
        ctx.restore();
      }
    }

    ctx.restore();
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
    let curObj = null;
    let lineStartSec = cfg.startSec;
    let lineAgeSec = Math.max(0, timeSec - cfg.startSec);
    let lineDurSec = Math.max(1.5, cfg.endSec - cfg.startSec);
    let hasNextLine = false;

    if (lyricsState.mode === 'synced' && Array.isArray(lyricsState.lines) && lyricsState.lines.length > 0) {
      const lines = lyricsState.lines;
      let idx = -1;
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].time <= timeSec) idx = i;
        else break;
      }
      if (idx >= 0) {
        lineStartSec = lines[idx].time;
        lineAgeSec = Math.max(0, timeSec - lineStartSec);
        const nextBoundary = idx + 1 < lines.length ? lines[idx + 1].time : null;
        if (Number.isFinite(nextBoundary) && nextBoundary > lineStartSec + 0.1) {
          lineDurSec = Math.max(0.4, Math.min(12, nextBoundary - lineStartSec));
          hasNextLine = true;
        } else {
          lineDurSec = 3.2;
          hasNextLine = false;
        }
      } else {
        const firstLineTime = lines[0]?.time;
        if (Number.isFinite(firstLineTime) && firstLineTime > cfg.startSec + 0.1) {
          lineDurSec = Math.max(0.4, Math.min(12, firstLineTime - cfg.startSec));
          hasNextLine = true;
        }
      }
      for (let i = idx - 1; i >= 0; i--) {
        if (lines[i]?.text?.trim()) {
          prevLine = tr && tr.mode === 'full' ? (tr.lines[i] || lines[i].text) : lines[i].text;
          break;
        }
      }
      curObj = idx >= 0 ? lines[idx] : null;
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

    const requestedEffect = getEffectiveLyricEffect();
    const lineRemainSec = Math.max(0, lineDurSec - lineAgeSec);

    const centerY = cfg.cardPosition === 'top' ? h * 0.56 : h * 0.45;
    const maxTextW = w - 104 * scale;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const mainFontSize = Math.round(44 * scale);
    const mainLineH = Math.round(56 * scale);
    const mainFont = `800 ${mainFontSize}px ${fontFamily}`;

    const hasCurKaraokeWords = Boolean(
      requestedEffect === 'words' &&
      !(tr && tr.mode === 'full') &&
      Array.isArray(curObj?.words) &&
      curObj.words.length > 0
    );
    const karaokeRows = hasCurKaraokeWords
      ? wrapKaraokeWords(ctx, curObj.words, maxTextW, mainFont, 4, lineStartSec)
      : null;
    const effect = (requestedEffect === 'words' && (!karaokeRows || karaokeRows.length === 0))
      ? 'slide'
      : requestedEffect;

    const wrappedMain = effect === 'words'
      ? []
      : wrapCanvasText(ctx, mainLine, maxTextW, mainFont, 4);
    const mainRowCount = effect === 'words' ? karaokeRows.length : wrappedMain.length;
    const mainBlockH = mainRowCount * mainLineH;
    const mainRestStartY = centerY - mainBlockH / 2 + mainLineH / 2;
    const mainBlockCenterY = mainRestStartY + ((mainRowCount - 1) * mainLineH) / 2;

    const effCfg = getEffectSettings();
    const glowColor = getResolvedGlowColor(pal, effCfg);
    const glowFactor = effCfg.glowEnabled ? (effCfg.glowStrength / 100) : 0;
    const speed = effCfg.animSpeed;

    let mainOffsetY = 0;
    let mainAlpha = 1;
    let mainScale = 1;
    let mainBlurPx = 0;
    const mainShadowColor = glowFactor > 0.01 ? glowColor : 'rgba(0, 0, 0, 0.55)';
    const mainShadowBlur = glowFactor > 0.01
      ? (10 + 36 * glowFactor) * scale
      : 18 * scale;

    let prevOffsetY = 0;
    let prevAlpha = 0.36;
    let nextOffsetY = 0;
    let nextAlpha = 0.38;
    let transOffsetY = 0;
    let transAlpha = 1;
    let transBlurPx = 0;

    if (effect === 'slide') {
      const inEase = easeOutCubic(lineAgeSec / (0.34 / speed));
      const slideDist = effCfg.slideDistance * scale;
      mainOffsetY = (1 - inEase) * slideDist;
      mainAlpha = 0.22 + 0.78 * inEase;
      mainScale = effCfg.slideScale ? (0.94 + 0.06 * inEase) : 1;

      prevOffsetY = (1 - inEase) * (slideDist * 0.82);
      prevAlpha = 0.36 + (1 - inEase) * 0.42;

      nextOffsetY = (1 - inEase) * (slideDist * 0.60);
      nextAlpha = 0.20 + 0.18 * inEase;

      const tEase = easeOutCubic((lineAgeSec - 0.06 / speed) / (0.28 / speed));
      transOffsetY = (1 - tEase) * (slideDist * 0.60);
      transAlpha = 0.15 + 0.85 * tEase;
    } else if (effect === 'blur') {
      const inEase = easeOutQuart(lineAgeSec / (0.40 / speed));
      let blurAcc = (1 - inEase) * (effCfg.blurAmount * scale);
      let alphaAcc = 0.18 + 0.82 * inEase;
      let scaleAcc = 0.90 + 0.10 * inEase;
      let offsetAcc = (1 - inEase) * (14 * scale);

      const exitWindow = 0.22 / speed;
      if (effCfg.blurExit && hasNextLine && lineDurSec > 0.60 && lineRemainSec < exitWindow) {
        const exitT = clamp01(1 - lineRemainSec / exitWindow);
        const exitEase = exitT * exitT;
        blurAcc += exitEase * (effCfg.blurAmount * 0.65 * scale);
        alphaAcc *= 1 - exitEase * 0.55;
        scaleAcc *= 1 + exitEase * 0.035;
        offsetAcc -= exitEase * (10 * scale);
      }

      mainBlurPx = blurAcc;
      mainAlpha = alphaAcc;
      mainScale = scaleAcc;
      mainOffsetY = offsetAcc;

      const pEase = easeOutCubic(lineAgeSec / (0.34 / speed));
      prevOffsetY = (1 - pEase) * (24 * scale);
      prevAlpha = 0.32 + (1 - pEase) * 0.30;
      nextAlpha = 0.36;

      const tEase = easeOutQuart((lineAgeSec - 0.05 / speed) / (0.35 / speed));
      transBlurPx = (1 - tEase) * (effCfg.blurAmount * 0.5 * scale);
      transAlpha = 0.15 + 0.85 * tEase;
      transOffsetY = (1 - tEase) * (10 * scale);
    } else if (effect === 'words') {
      const pEase = easeOutCubic(lineAgeSec / (0.32 / speed));
      prevOffsetY = (1 - pEase) * (26 * scale);
      prevAlpha = 0.34 + (1 - pEase) * 0.34;
      nextOffsetY = (1 - pEase) * (14 * scale);
      nextAlpha = 0.24 + 0.14 * pEase;

      const tEase = easeOutCubic((lineAgeSec - 0.08 / speed) / (0.32 / speed));
      transOffsetY = (1 - tEase) * (12 * scale);
      transAlpha = 0.18 + 0.82 * tEase;
    }

    if (prevLine) {
      ctx.save();
      ctx.globalAlpha = clamp01(prevAlpha);
      ctx.fillStyle = '#f3edf7';
      const pFont = `600 ${Math.round(28 * scale)}px ${fontFamily}`;
      const pWrapped = wrapCanvasText(ctx, prevLine, maxTextW - 24 * scale, pFont, 2);
      const pLineH = Math.round(36 * scale);
      const pBaseY = mainRestStartY - mainLineH * 0.95 - (pWrapped.length - 1) * pLineH + prevOffsetY;
      pWrapped.forEach((l, i) => ctx.fillText(l, w / 2, pBaseY + i * pLineH));
      ctx.restore();
    }

    if (effect === 'words') {
      drawLyricWordByWord(ctx, {
        karaokeRows,
        w,
        mainRestStartY,
        mainLineH,
        mainFont,
        scale,
        timeSec,
        lineDurSec,
        lineRemainSec,
        hasNextLine,
        glowColor,
        effCfg
      });
    } else {
      ctx.save();
      ctx.globalAlpha = clamp01(mainAlpha);
      if (mainBlurPx >= 0.6) {
        ctx.filter = `blur(${mainBlurPx.toFixed(1)}px)`;
      }
      ctx.shadowColor = mainShadowColor;
      ctx.shadowBlur = mainShadowBlur;
      ctx.fillStyle = '#ffffff';
      ctx.font = mainFont;
      ctx.translate(w / 2, mainBlockCenterY + mainOffsetY);
      if (Math.abs(mainScale - 1) > 0.001) ctx.scale(mainScale, mainScale);
      wrappedMain.forEach((l, i) => {
        const ly = (i - (wrappedMain.length - 1) / 2) * mainLineH;
        ctx.fillText(l, 0, ly);
      });
      ctx.restore();
    }

    let afterMainRestY = mainRestStartY + Math.max(0, mainRowCount - 1) * mainLineH;
    if (transLine) {
      ctx.save();
      ctx.globalAlpha = clamp01(transAlpha);
      if (transBlurPx >= 0.6) {
        ctx.filter = `blur(${transBlurPx.toFixed(1)}px)`;
      }
      ctx.fillStyle = pal.accent || '#d0bcff';
      const tFont = `600 ${Math.round(26 * scale)}px ${fontFamily}`;
      const tWrapped = wrapCanvasText(ctx, transLine, maxTextW - 16 * scale, tFont, 2);
      const tLineH = Math.round(34 * scale);
      afterMainRestY += 44 * scale;
      const tBlockCenterY = afterMainRestY + ((tWrapped.length - 1) * tLineH) / 2;
      ctx.translate(w / 2, tBlockCenterY + transOffsetY);
      tWrapped.forEach((l, i) => {
        const ty = (i - (tWrapped.length - 1) / 2) * tLineH;
        ctx.fillText(l, 0, ty);
      });
      afterMainRestY += (tWrapped.length - 1) * tLineH;
      ctx.restore();
    }

    if (nextLine) {
      ctx.save();
      ctx.globalAlpha = clamp01(nextAlpha);
      ctx.fillStyle = '#f3edf7';
      const nFont = `600 ${Math.round(28 * scale)}px ${fontFamily}`;
      const nWrapped = wrapCanvasText(ctx, nextLine, maxTextW - 24 * scale, nFont, 2);
      const nLineH = Math.round(36 * scale);
      const nBaseY = afterMainRestY + 58 * scale + nextOffsetY;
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

  function syncPreviewScrubUI() {
    const scrub = q('sltt-preview-scrub');
    if (!scrub || isPreviewScrubbing) return;
    const dur = Math.max(0.5, cfg.endSec - cfg.startSec);
    const ratio = clamp01((cfg.previewSec - cfg.startSec) / dur);
    scrub.value = String(Math.round(ratio * 1000));
  }

  function updatePreviewButtonsUI() {
    const playBtn = q('sltt-preview-play-btn');
    if (playBtn) {
      playBtn.classList.toggle('is-playing', isPreviewPlaying);
      playBtn.disabled = isExporting;
      playBtn.title = isPreviewPlaying ? 'Поставить предпросмотр на паузу' : 'Запустить предпросмотр видео';
      playBtn.innerHTML = isPreviewPlaying
        ? `${ICON_PAUSE}<span>Пауза</span>`
        : `${ICON_PLAY}<span>Предпросмотр</span>`;
    }
    const badgeCircle = overlayEl?.querySelector('#sltt-canvas-play-badge .sl-tt-canvas-play-circle');
    if (badgeCircle) {
      badgeCircle.innerHTML = isPreviewPlaying ? ICON_PAUSE_LG : ICON_PLAY_LG;
    }
    const restartBtn = q('sltt-preview-restart-btn');
    if (restartBtn) {
      restartBtn.disabled = isExporting;
    }
    const soundBtn = q('sltt-preview-sound-btn');
    if (soundBtn) {
      soundBtn.classList.toggle('is-active', previewWithSound);
      soundBtn.innerHTML = previewWithSound ? ICON_SOUND_ON : ICON_SOUND_OFF;
      soundBtn.title = previewWithSound
        ? 'Звук трека в предпросмотре: вкл'
        : 'Звук трека в предпросмотре: выкл';
    }
  }

  function saveEffectSettings() {
    if (!chrome.storage?.local) return;
    try {
      chrome.storage.local.set({ [EFFECT_SETTINGS_STORAGE_KEY]: getEffectSettings() });
    } catch {
    }
  }

  function syncEffectSettingsUI() {
    if (!overlayEl) return;
    const effective = getEffectiveLyricEffect();
    const s = getEffectSettings();

    const panel = q('sltt-effect-settings');
    if (panel) panel.classList.toggle('is-open', effectSettingsOpen);

    const titleEl = q('sltt-eff-settings-title');
    if (titleEl) titleEl.textContent = `Настройки: ${EFFECT_TITLES[effective] || 'Эффект'}`;

    overlayEl.querySelectorAll('[data-effect-gear]').forEach((g) => {
      g.classList.toggle('is-open', effectSettingsOpen && g.dataset.effectGear === effective);
    });

    const glowCb = q('sltt-eff-glow-enabled');
    if (glowCb) glowCb.checked = s.glowEnabled;

    const glowColorWrap = q('sltt-eff-glow-color-wrap');
    if (glowColorWrap) glowColorWrap.style.display = s.glowEnabled ? 'flex' : 'none';

    const glowStrengthWrap = q('sltt-eff-glow-strength-wrap');
    if (glowStrengthWrap) glowStrengthWrap.style.opacity = s.glowEnabled ? '0.88' : '0.4';

    overlayEl.querySelectorAll('[data-glow-mode]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.glowMode === s.glowColorMode);
    });

    const glowColorInput = q('sltt-eff-glow-color');
    if (glowColorInput) {
      glowColorInput.value = s.glowCustomColor;
      glowColorInput.style.display = s.glowEnabled && s.glowColorMode === 'custom' ? 'inline-block' : 'none';
    }

    const glowStrengthInput = q('sltt-eff-glow-strength');
    if (glowStrengthInput) {
      glowStrengthInput.value = String(s.glowStrength);
      glowStrengthInput.disabled = !s.glowEnabled;
    }
    const glowStrengthVal = q('sltt-eff-glow-strength-val');
    if (glowStrengthVal) glowStrengthVal.textContent = `${s.glowStrength}%`;

    const speedInput = q('sltt-eff-speed');
    if (speedInput) speedInput.value = String(s.animSpeed);
    const speedVal = q('sltt-eff-speed-val');
    if (speedVal) speedVal.textContent = `${s.animSpeed.toFixed(1)}×`;

    const optSlide = q('sltt-eff-opt-slide');
    const optBlur = q('sltt-eff-opt-blur');
    const optWords = q('sltt-eff-opt-words');
    if (optSlide) optSlide.style.display = effective === 'slide' ? 'grid' : 'none';
    if (optBlur) optBlur.style.display = effective === 'blur' ? 'grid' : 'none';
    if (optWords) optWords.style.display = effective === 'words' ? 'flex' : 'none';

    if (q('sltt-eff-slide-dist')) q('sltt-eff-slide-dist').value = String(s.slideDistance);
    if (q('sltt-eff-slide-dist-val')) q('sltt-eff-slide-dist-val').textContent = `${s.slideDistance}px`;
    if (q('sltt-eff-slide-scale')) q('sltt-eff-slide-scale').checked = s.slideScale;

    if (q('sltt-eff-blur-amount')) q('sltt-eff-blur-amount').value = String(s.blurAmount);
    if (q('sltt-eff-blur-amount-val')) q('sltt-eff-blur-amount-val').textContent = `${s.blurAmount}px`;
    if (q('sltt-eff-blur-exit')) q('sltt-eff-blur-exit').checked = s.blurExit;

    if (q('sltt-eff-words-lift')) q('sltt-eff-words-lift').value = String(s.wordsLift);
    if (q('sltt-eff-words-lift-val')) q('sltt-eff-words-lift-val').textContent = `${s.wordsLift}px`;
    if (q('sltt-eff-words-dim')) q('sltt-eff-words-dim').value = String(s.wordsDimAlpha);
    if (q('sltt-eff-words-dim-val')) q('sltt-eff-words-dim-val').textContent = `${s.wordsDimAlpha}%`;
    if (q('sltt-eff-words-tint')) q('sltt-eff-words-tint').checked = s.wordsTintActive;
  }

  function syncLyricEffectUI() {
    if (!overlayEl) return;
    const karaoke = getKaraokeAvailability();
    const effective = getEffectiveLyricEffect();
    overlayEl.querySelectorAll('[data-effect-card]').forEach((card) => {
      card.classList.toggle('is-active', card.dataset.effectCard === effective);
    });
    overlayEl.querySelectorAll('[data-effect]').forEach((b) => {
      const isWordsBtn = b.dataset.effect === 'words';
      if (isWordsBtn) {
        b.disabled = !karaoke.available;
        b.classList.toggle('is-disabled', !karaoke.available);
        b.title = karaoke.available
          ? 'Пословное караоке по точным таймингам'
          : `Недоступно: ${karaoke.reason}`;
      }
      b.classList.toggle('is-active', b.dataset.effect === effective);
    });
    const wordsDesc = q('sltt-words-desc');
    if (wordsDesc) {
      wordsDesc.textContent = karaoke.reason;
    }
    syncEffectSettingsUI();
  }

  function setLyricEffect(effectName, persist = true) {
    if (effectName === 'words') {
      const karaoke = getKaraokeAvailability();
      if (!karaoke.available) {
        syncLyricEffectUI();
        hostCtx?.showLyricsToast?.(`Эффект «По словам» недоступен: ${karaoke.reason}`);
        return;
      }
    }
    const next = LYRIC_EFFECTS.has(effectName) ? effectName : 'slide';
    cfg.lyricEffect = next;
    syncLyricEffectUI();
    if (persist && chrome.storage?.local) {
      try {
        chrome.storage.local.set({ [EFFECT_STORAGE_KEY]: next });
      } catch {
      }
    }
    renderPreview();
  }

  function loadSavedLyricEffect() {
    syncLyricEffectUI();
    if (!chrome.storage?.local) return;
    try {
      chrome.storage.local.get([EFFECT_STORAGE_KEY, EFFECT_SETTINGS_STORAGE_KEY], (res) => {
        const saved = res && res[EFFECT_STORAGE_KEY];
        if (LYRIC_EFFECTS.has(saved)) {
          cfg.lyricEffect = saved;
        } else if (!LYRIC_EFFECTS.has(cfg.lyricEffect)) {
          cfg.lyricEffect = 'slide';
        }
        const savedSettings = res && res[EFFECT_SETTINGS_STORAGE_KEY];
        if (savedSettings && typeof savedSettings === 'object') {
          cfg.effectSettings = { ...DEFAULT_EFFECT_SETTINGS, ...savedSettings };
        }
        syncLyricEffectUI();
        if (isModalOpen) renderPreview();
      });
    } catch {
    }
  }

  function stopPreviewPlayback({ pauseSoundCloud = true } = {}) {
    isPreviewPlaying = false;
    isPreviewScrubbing = false;
    if (previewRafId) {
      cancelAnimationFrame(previewRafId);
      previewRafId = 0;
    }
    if (pauseSoundCloud && previewStartedScPlayback && hostCtx?.state?.track?.isPlaying) {
      try {
        hostCtx.togglePlayPause?.();
      } catch {
      }
    }
    previewStartedScPlayback = false;
    updatePreviewButtonsUI();
  }

  function syncAudioToPreviewSec(startIfPaused = false) {
    if (!previewWithSound || !hostCtx) return;
    try {
      hostCtx.seekToSeconds?.(cfg.previewSec);
      previewLastSeekPerf = performance.now();
      if (startIfPaused && !hostCtx.state?.track?.isPlaying) {
        hostCtx.togglePlayPause?.();
        previewStartedScPlayback = true;
      }
    } catch {
    }
  }

  function tickPreviewPlayback(now) {
    if (!isPreviewPlaying || !isModalOpen || isExporting) {
      previewRafId = 0;
      return;
    }

    const dur = Math.max(0.5, cfg.endSec - cfg.startSec);
    if (!isPreviewScrubbing) {
      const dt = Math.min(0.1, Math.max(0, (now - previewLastPerf) / 1000));
      cfg.previewSec += dt;

      if (previewWithSound && now - previewLastSeekPerf > 380 && hostCtx?.state?.track?.isPlaying && hostCtx?.getInterpolatedCurrentTime) {
        const scTime = hostCtx.getInterpolatedCurrentTime();
        if (Number.isFinite(scTime) && scTime >= cfg.startSec - 0.35 && scTime <= cfg.endSec + 0.35) {
          const drift = scTime - cfg.previewSec;
          if (Math.abs(drift) >= 1.2) {
            cfg.previewSec = scTime;
          } else if (Math.abs(drift) > 0.06) {
            cfg.previewSec += drift * 0.18;
          }
        }
      }

      if (cfg.previewSec >= cfg.endSec || cfg.previewSec < cfg.startSec - 0.1) {
        cfg.previewSec = cfg.startSec;
        if (previewWithSound && dur >= 0.5) {
          syncAudioToPreviewSec(false);
        }
      }

      syncPreviewScrubUI();
      renderPreview();
    }

    previewLastPerf = now;
    previewRafId = requestAnimationFrame(tickPreviewPlayback);
  }

  function startPreviewPlayback() {
    if (isExporting || !isModalOpen) return;
    if (isPreviewPlaying) return;

    if (cfg.previewSec < cfg.startSec || cfg.previewSec >= cfg.endSec - 0.05) {
      cfg.previewSec = cfg.startSec;
    }

    isPreviewPlaying = true;
    isPreviewScrubbing = false;
    previewLastPerf = performance.now();

    if (previewWithSound) {
      syncAudioToPreviewSec(true);
    }

    syncPreviewScrubUI();
    updatePreviewButtonsUI();
    renderPreview();
    previewRafId = requestAnimationFrame(tickPreviewPlayback);
  }

  function togglePreviewPlayback() {
    if (isExporting) return;
    if (isPreviewPlaying) {
      stopPreviewPlayback({ pauseSoundCloud: true });
    } else {
      startPreviewPlayback();
    }
  }

  function restartPreviewFromStart() {
    if (isExporting) return;
    cfg.previewSec = cfg.startSec;
    previewLastPerf = performance.now();
    syncPreviewScrubUI();
    if (isPreviewPlaying && previewWithSound) {
      syncAudioToPreviewSec(false);
    }
    renderPreview();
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
        const trackDur = Number(hostCtx.state.track.duration) || 0;
        const lastLineEnd = lyr.lines[cfg.endLineIdx].time + 6;
        cfg.endSec = nextAfter
          ? nextAfter.time
          : (trackDur > cfg.startSec + 0.5 ? trackDur : lastLineEnd);
        cfg.previewSec = cfg.startSec;
        previewLastPerf = performance.now();
        if (q('sltt-start-input')) q('sltt-start-input').value = hostCtx.formatTimePrecise(cfg.startSec);
        if (q('sltt-end-input')) q('sltt-end-input').value = hostCtx.formatTimePrecise(cfg.endSec);
        if (q('sltt-preview-scrub')) q('sltt-preview-scrub').value = '0';
        if (isPreviewPlaying && previewWithSound) {
          syncAudioToPreviewSec(false);
        }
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
    if (!Number.isFinite(clipDuration) || clipDuration < 0.5) {
      hostCtx?.showLyricsToast('Укажите корректный промежуток (минимум 0.5с)');
      return;
    }

    stopPreviewPlayback({ pauseSoundCloud: true });
    isExporting = true;
    cancelRequested = false;
    updatePreviewButtonsUI();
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
      updatePreviewButtonsUI();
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

    overlayEl.querySelectorAll('[data-effect]').forEach((btn) => {
      btn.addEventListener('click', () => {
        setLyricEffect(btn.dataset.effect, true);
      });
    });

    overlayEl.querySelectorAll('[data-effect-gear]').forEach((gearBtn) => {
      gearBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        effectSettingsOpen = !effectSettingsOpen;
        syncEffectSettingsUI();
      });
    });

    const updateEffSetting = (patch) => {
      cfg.effectSettings = { ...getEffectSettings(), ...patch };
      syncEffectSettingsUI();
      saveEffectSettings();
      renderPreview();
    };

    q('sltt-eff-reset-btn')?.addEventListener('click', () => {
      cfg.effectSettings = { ...DEFAULT_EFFECT_SETTINGS };
      syncEffectSettingsUI();
      saveEffectSettings();
      renderPreview();
    });

    q('sltt-eff-glow-enabled')?.addEventListener('change', (e) => {
      updateEffSetting({ glowEnabled: Boolean(e.target.checked) });
    });
    overlayEl.querySelectorAll('[data-glow-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        updateEffSetting({ glowColorMode: btn.dataset.glowMode === 'custom' ? 'custom' : 'auto' });
      });
    });
    q('sltt-eff-glow-color')?.addEventListener('input', (e) => {
      updateEffSetting({ glowCustomColor: e.target.value });
    });
    q('sltt-eff-glow-strength')?.addEventListener('input', (e) => {
      updateEffSetting({ glowStrength: Number(e.target.value) || 0 });
    });
    q('sltt-eff-speed')?.addEventListener('input', (e) => {
      updateEffSetting({ animSpeed: Number(e.target.value) || 1 });
    });

    q('sltt-eff-slide-dist')?.addEventListener('input', (e) => {
      updateEffSetting({ slideDistance: Number(e.target.value) || 40 });
    });
    q('sltt-eff-slide-scale')?.addEventListener('change', (e) => {
      updateEffSetting({ slideScale: Boolean(e.target.checked) });
    });

    q('sltt-eff-blur-amount')?.addEventListener('input', (e) => {
      updateEffSetting({ blurAmount: Number(e.target.value) || 14 });
    });
    q('sltt-eff-blur-exit')?.addEventListener('change', (e) => {
      updateEffSetting({ blurExit: Boolean(e.target.checked) });
    });

    q('sltt-eff-words-lift')?.addEventListener('input', (e) => {
      updateEffSetting({ wordsLift: Number(e.target.value) || 0 });
    });
    q('sltt-eff-words-dim')?.addEventListener('input', (e) => {
      updateEffSetting({ wordsDimAlpha: Number(e.target.value) || 22 });
    });
    q('sltt-eff-words-tint')?.addEventListener('change', (e) => {
      updateEffSetting({ wordsTintActive: Boolean(e.target.checked) });
    });

    q('sltt-preview-play-btn')?.addEventListener('click', togglePreviewPlayback);
    q('sltt-canvas-frame')?.addEventListener('click', togglePreviewPlayback);
    q('sltt-preview-restart-btn')?.addEventListener('click', restartPreviewFromStart);
    q('sltt-preview-sound-btn')?.addEventListener('click', () => {
      previewWithSound = !previewWithSound;
      if (isPreviewPlaying) {
        if (!previewWithSound) {
          if (previewStartedScPlayback && hostCtx?.state?.track?.isPlaying) {
            try { hostCtx.togglePlayPause?.(); } catch {}
          }
          previewStartedScPlayback = false;
        } else {
          syncAudioToPreviewSec(true);
        }
      }
      updatePreviewButtonsUI();
    });

    const syncRangeFromInputs = () => {
      const s = hostCtx.parseFlexibleTime(q('sltt-start-input')?.value);
      const e = hostCtx.parseFlexibleTime(q('sltt-end-input')?.value);
      if (Number.isFinite(s) && s >= 0) cfg.startSec = s;
      if (Number.isFinite(e) && e > cfg.startSec + 0.5) cfg.endSec = e;
      cfg.previewSec = Math.max(cfg.startSec, Math.min(cfg.endSec, cfg.previewSec));
      cfg.startLineIdx = -1;
      cfg.endLineIdx = -1;
      previewLastPerf = performance.now();
      syncPreviewScrubUI();
      if (isPreviewPlaying && previewWithSound) {
        syncAudioToPreviewSec(false);
      }
      renderLyricsPicker();
      renderPreview();
    };
    q('sltt-start-input')?.addEventListener('change', syncRangeFromInputs);
    q('sltt-end-input')?.addEventListener('change', syncRangeFromInputs);

    q('sltt-use-full-track-btn')?.addEventListener('click', () => {
      const dur = Number(hostCtx?.state?.track?.duration) || 0;
      if (dur <= 0.5) {
        hostCtx?.showLyricsToast('Длительность трека пока неизвестна');
        return;
      }
      cfg.startSec = 0;
      cfg.endSec = dur;
      cfg.startLineIdx = -1;
      cfg.endLineIdx = -1;
      cfg.previewSec = 0;
      previewLastPerf = performance.now();
      if (q('sltt-start-input')) q('sltt-start-input').value = hostCtx.formatTimePrecise(cfg.startSec);
      if (q('sltt-end-input')) q('sltt-end-input').value = hostCtx.formatTimePrecise(cfg.endSec);
      if (q('sltt-preview-scrub')) q('sltt-preview-scrub').value = '0';
      if (isPreviewPlaying && previewWithSound) {
        syncAudioToPreviewSec(false);
      }
      renderLyricsPicker();
      renderPreview();
    });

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
      previewLastPerf = performance.now();
      if (q('sltt-start-input')) q('sltt-start-input').value = hostCtx.formatTimePrecise(cfg.startSec);
      if (q('sltt-end-input')) q('sltt-end-input').value = hostCtx.formatTimePrecise(cfg.endSec);
      if (q('sltt-preview-scrub')) q('sltt-preview-scrub').value = '0';
      if (isPreviewPlaying && previewWithSound) {
        syncAudioToPreviewSec(false);
      }
      renderLyricsPicker();
      renderPreview();
      hostCtx?.showLyricsToast('Промежуток подставлен из OnRepeat');
    });

    const scrubEl = q('sltt-preview-scrub');
    const beginScrub = () => {
      isPreviewScrubbing = true;
    };
    const finishScrub = () => {
      if (!isPreviewScrubbing) return;
      isPreviewScrubbing = false;
      previewLastPerf = performance.now();
      if (isPreviewPlaying && previewWithSound) {
        syncAudioToPreviewSec(false);
      }
    };
    scrubEl?.addEventListener('pointerdown', beginScrub);
    scrubEl?.addEventListener('mousedown', beginScrub);
    scrubEl?.addEventListener('touchstart', beginScrub, { passive: true });
    scrubEl?.addEventListener('input', (e) => {
      const ratio = Number(e.target.value) / 1000;
      cfg.previewSec = cfg.startSec + ratio * Math.max(0.5, cfg.endSec - cfg.startSec);
      previewLastPerf = performance.now();
      renderPreview();
    });
    scrubEl?.addEventListener('change', finishScrub);
    scrubEl?.addEventListener('pointerup', finishScrub);
    scrubEl?.addEventListener('mouseup', finishScrub);
    scrubEl?.addEventListener('touchend', finishScrub);
    scrubEl?.addEventListener('blur', finishScrub);
    window.addEventListener('pointerup', finishScrub);
    window.addEventListener('pointercancel', finishScrub);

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
    stopPreviewPlayback({ pauseSoundCloud: false });
    effectSettingsOpen = false;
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
      cfg.startSec = 0;
      cfg.endSec = dur;
      cfg.startLineIdx = -1;
      cfg.endLineIdx = -1;
    }
    cfg.previewSec = cfg.startSec;

    if (q('sltt-title-input')) q('sltt-title-input').value = cfg.title;
    if (q('sltt-artist-input')) q('sltt-artist-input').value = cfg.artist;
    if (q('sltt-start-input')) q('sltt-start-input').value = ctx.formatTimePrecise(cfg.startSec);
    if (q('sltt-end-input')) q('sltt-end-input').value = ctx.formatTimePrecise(cfg.endSec);
    if (q('sltt-preview-scrub')) q('sltt-preview-scrub').value = '0';

    loadSavedLyricEffect();
    updatePreviewButtonsUI();
    setStatus('Готово к локальной сборке .mp4', 0);
    renderLyricsPicker();
    renderPreview();
    autoLoadTrackCoverAndBg();
  }

  function close() {
    if (isExporting) return;
    stopPreviewPlayback({ pauseSoundCloud: true });
    isModalOpen = false;
    if (overlayEl) overlayEl.classList.remove('is-open');
  }

  window.SoundLyricsTiktok2Lyrics = {
    open,
    close,
    isOpen: () => isModalOpen
  };
})();
