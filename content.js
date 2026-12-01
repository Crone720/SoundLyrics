(() => {
  'use strict';

  const HOST_ID = 'sc-lyrics-modal-host';
  const BTN_ID = 'sc-lyrics-toggle-btn';

  const ICON_NOTES = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/></svg>`;
  const ICON_PLAY = `<svg viewBox="0 0 24 24"><path d="M8 5.14v14l11-7-11-7z"/></svg>`;
  const ICON_PAUSE = `<svg viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>`;
  const ICON_PREV = `<svg viewBox="0 0 24 24"><path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/></svg>`;
  const ICON_NEXT = `<svg viewBox="0 0 24 24"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg>`;
  const ICON_CLOSE = `<svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>`;
  const ICON_SEARCH = `<svg viewBox="0 0 24 24"><path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>`;
  const ICON_REFRESH = `<svg viewBox="0 0 24 24"><path d="M17.65 6.35A7.958 7.958 0 0 0 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0 1 12 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/></svg>`;
  const ICON_SYNC = `<svg viewBox="0 0 24 24"><path d="M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46A7.93 7.93 0 0 0 20 12c0-4.42-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6 0-1.01.25-1.97.7-2.8L5.24 7.74A7.93 7.93 0 0 0 4 12c0 4.42 3.58 8 8 8v3l4-4-4-4v3z"/></svg>`;
  const ICON_AUTOCORRECT = `<svg viewBox="0 0 24 24"><path d="M7.5 5.6L10 7 8.6 4.5 10 2 7.5 3.4 5 2l1.4 2.5L5 7zm12 9.8L17 14l1.4 2.5L17 19l2.5-1.4L22 19l-1.4-2.5L22 14zM22 2l-2.5 1.4L17 2l1.4 2.5L17 7l2.5-1.4L22 7l-1.4-2.5zm-7.63 5.29a.996.996 0 0 0-1.41 0L1.29 18.96a.996.996 0 0 0 0 1.41l2.34 2.34c.39.39 1.02.39 1.41 0L16.7 11.05a.996.996 0 0 0 0-1.41l-2.33-2.35zm-1.03 5.49l-2.12-2.12 2.44-2.44 2.12 2.12-2.44 2.44z"/></svg>`;
  const ICON_DIAGNOSTICS = `<svg viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z"/></svg>`;
  const ICON_THEME = `<svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 1 0 9 9c0-.46-.04-.92-.1-1.36a5.389 5.389 0 0 1-4.4 2.26 5.403 5.403 0 0 1-3.14-9.8c-.44-.06-.9-.1-1.36-.1z"/></svg>`;
  const ICON_QUEUE = `<svg viewBox="0 0 24 24"><path d="M15 6H3v2h12V6zm0 4H3v2h12v-2zM3 16h8v-2H3v2zM17 6v8.18c-.31-.11-.65-.18-1-.18-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3V8h3V6h-5z"/></svg>`;
  const ICON_ALT = `<svg viewBox="0 0 24 24"><path d="M6.99 11L3 15l3.99 4v-3H14v-2H6.99v-3zM21 9l-3.99-4v3H10v2h7.01v3L21 9z"/></svg>`;
  const ICON_VINYL_DISC = `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="49" fill="#141418"/><circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,0.09)" stroke-width="1"/><circle cx="50" cy="50" r="34" fill="none" stroke="rgba(255,255,255,0.07)" stroke-width="1"/><circle cx="50" cy="50" r="26" fill="none" stroke="rgba(255,255,255,0.09)" stroke-width="1"/><path d="M50 8 A42 42 0 0 1 88 34" fill="none" stroke="rgba(255,255,255,0.24)" stroke-width="2.2" stroke-linecap="round"/><path d="M50 92 A42 42 0 0 1 12 66" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="1.8" stroke-linecap="round"/><circle cx="50" cy="50" r="17" fill="var(--sl-vinyl-label-color, #D0BCFF)"/><circle cx="50" cy="50" r="14" fill="none" stroke="rgba(0,0,0,0.22)" stroke-width="1"/><circle cx="50" cy="50" r="4.5" fill="#141418"/></svg>`;
  const ICON_HEART_OUTLINE = `<svg viewBox="0 0 24 24"><path d="M16.5 3c-1.74 0-3.41.81-4.5 2.09C10.91 3.81 9.24 3 7.5 3 4.42 3 2 5.42 2 8.5c0 3.78 3.4 6.86 8.55 11.54L12 21.35l1.45-1.32C18.6 15.36 22 12.28 22 8.5 22 5.42 19.58 3 16.5 3zm-4.4 15.55l-.1.1-.1-.1C7.14 14.24 4 11.39 4 8.5 4 6.5 5.5 5 7.5 5c1.54 0 3.04.99 3.57 2.36h1.87C13.46 5.99 14.96 5 16.5 5c2 0 3.5 1.5 3.5 3.5 0 2.89-3.14 5.74-7.9 10.05z"/></svg>`;
  const ICON_HEART_FILLED = `<svg viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`;
  const ICON_ARROW_BACK = `<svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>`;
  const ICON_SETTINGS = `<svg viewBox="0 0 24 24"><path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.49.49 0 0 0-.59.22L2.74 8.87a.49.49 0 0 0 .12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6A3.6 3.6 0 1 1 12 8.4a3.6 3.6 0 0 1 0 7.2z"/></svg>`;
  const ICON_SIDEBAR_COLLAPSE = `<svg viewBox="0 0 24 24"><path d="M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z"/></svg>`;
  const ICON_MORE_ACTIONS = `<svg viewBox="0 0 24 24"><path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/></svg>`;
  const ICON_COPY = `<svg viewBox="0 0 24 24"><path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg>`;
  const ICON_DOWNLOAD = `<svg viewBox="0 0 24 24"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>`;
  const ICON_VOLUME_HIGH = `<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 7.97v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>`;
  const ICON_VOLUME_LOW = `<svg viewBox="0 0 24 24"><path d="M18.5 12A4.5 4.5 0 0 0 16 7.97v8.05c1.48-.73 2.5-2.25 2.5-4.02zM5 9v6h4l5 5V4L9 9H5z"/></svg>`;
  const ICON_VOLUME_MUTE = `<svg viewBox="0 0 24 24"><path d="M16.5 12A4.5 4.5 0 0 0 14 7.97v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51A8.796 8.796 0 0 0 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3 3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06a8.99 8.99 0 0 0 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4 9.91 6.09 12 8.18V4z"/></svg>`;
  const ICON_TELEGRAM = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>`;
  const DEFAULT_TELEGRAM_API_BASE = 'https://scapi.runs-at.dev';
  const DEFAULT_TELEGRAM_BOT_USERNAME = 'soundlyrics_ai';
  const TELEGRAM_BOT_CONNECT_URL = `https://t.me/${DEFAULT_TELEGRAM_BOT_USERNAME}?start=connect`;
  const FALLBACK_TRANSLATE_ICON_SVG = `<svg viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><g class="trans-layer-outline"><path d="M8.65 13.3H2.15C1.4 13.3.78 12.68.78 11.93V5.07C.78 4.32 1.4 3.7 2.15 3.7h6.9c.75 0 1.37.62 1.37 1.37v3.58" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/><path d="M4.75 5.1h1.52l2.13 6.3H6.96l-.48-1.55H4.53l-.48 1.55H2.6L4.75 5.1zm.2 3.55h1.1l-.55-1.78-.55 1.78z" fill="currentColor" fill-rule="evenodd"/><rect x="8.65" y="8.65" width="9.7" height="9.7" rx="1.65" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M17.25 13v-1.08h-3.17V9.75h-1.16v2.17H9.75V13h1.28c.11.85.56 1.85 1.28 2.62-.87.36-1.89.62-2.31.62-.01.02.22.97.2 1.46.84 0 2.21-.5 3.28-1.15 1.09.65 2.48 1.15 3.34 1.15-.02-.49.2-1.44.2-1.46-.43 0-1.49-.27-2.38-.63.7-.77 1.14-1.77 1.25-2.61h1.36zm-3.81 1.93c-.5-.46-.85-1.13-1.01-1.93h2.09c-.17.8-.51 1.47-1 1.93l-.04.03s-.03-.02-.04-.03z" fill="currentColor" fill-rule="evenodd"/></g><g class="trans-layer-filled"><path d="M11 7H9.49c-.63 0-1.25.3-1.59.7L7 5H4.13l-2.39 7h1.69l.74-2H7v4H2c-1.1 0-2-.9-2-2V5c0-1.1.9-2 2-2h7c1.1 0 2 .9 2 2v2zM6.51 9H4.49l1-2.93zM10 8h7c1.1 0 2 .9 2 2v7c0 1.1-.9 2-2 2h-7c-1.1 0-2-.9-2-2v-7c0-1.1.9-2 2-2zm7.25 5v-1.08h-3.17V9.75h-1.16v2.17H9.75V13h1.28c.11.85.56 1.85 1.28 2.62-.87.36-1.89.62-2.31.62-.01.02.22.97.2 1.46.84 0 2.21-.5 3.28-1.15 1.09.65 2.48 1.15 3.34 1.15-.02-.49.2-1.44.2-1.46-.43 0-1.49-.27-2.38-.63.7-.77 1.14-1.77 1.25-2.61h1.36zm-3.81 1.93c-.5-.46-.85-1.13-1.01-1.93h2.09c-.17.8-.51 1.47-1 1.93l-.04.03s-.03-.02-.04-.03z" fill="currentColor"/></g></svg>`;

  const SyncEngine = window.SoundLyricsSyncEngine;
  const LyricsSearch = window.SoundLyricsSearch;

  const CHOSEN_LYRICS_STORAGE_KEY = 'scLyricsChosenMap';

  const state = {
    isOpen: false,
    settingsOpen: false,
    devDiagnosticsEnabled: false,
    useLiriQoFallback: true,
    adblockEnabled: true,
    searchSource: 'all',
    translationEnabled: false,
    translationLang: 'auto',
    translationMode: 'under',
    translationActive: false,
    romanizeEnabled: false,
    karaokeEnabled: true,
    discordEnabled: false,
    discordClientId: '1573300461900144702',
    discordShowListenBtn: true,
    discordShowProjectBtn: true,
    discordShowTimestamps: true,
    discordShowLyricLine: false,
    discordConnected: false,
    discordError: '',
    discordTutorialSeen: false,
    discordTutorialOpen: false,
    discordTutorialStep: 0,
    telegramToken: '',
    telegramConnected: false,
    telegramUsername: '',
    telegramApiBase: DEFAULT_TELEGRAM_API_BASE,
    telegramBotUsername: DEFAULT_TELEGRAM_BOT_USERNAME,
    telegramConnecting: false,
    telegramSending: false,
    telegramError: '',
    telegramMenuOpen: false,
    customApiOpen: false,
    customApiChecking: false,
    customApiPendingUrl: '',
    customApiStatusText: '',
    customApiStatusKind: '',
    searchTutorialSeen: false,
    searchTutorialOpen: false,
    lastSearchQuery: '',
    lastSearchTrackKey: '',
    lastUpdateInfo: null,
    queueHidden: false,
    lyricsFontSize: 'medium',
    actionsMenuOpen: false,
    coverMode: false,
    customOverlayOpen: false,
    customBgData: '',
    customFontData: '',
    customTheme: {
      paletteEnabled: false,
      paletteHue: 265,
      paletteSat: 78,
      textColorEnabled: false,
      textHue: 265,
      textSat: 85,
      textLightness: 78,
      fontPreset: 'system',
      customFontName: '',
      bgSizeMode: 'cover',
      bgScale: 100,
      bgPosX: 50,
      bgPosY: 50,
      bgOpacity: 35,
      bgBlur: 6,
      vinylEnabled: true,
      vinylColorEnabled: false,
      vinylHue: 28,
      vinylSat: 88,
      vinylLightness: 58
    },
    theme: 'dark',
    autoScroll: true,
    autoCorrect: true,
    diagnosticsOpen: false,
    debugLogging: false,
    manualOffsetSec: 0,
    userScrolledRecently: false,
    searchOpen: false,
    volume: 1,
    muted: false,
    trackKey: '',
    track: {
      title: '',
      artist: '',
      trackUrl: '',
      artwork: '',
      artworkThumb: '',
      duration: 0,
      currentTime: 0,
      isPlaying: false,
      timePassedText: '0:00',
      durationText: '0:00'
    },
    lyrics: {
      status: 'idle',
      mode: 'none',
      rawLines: [],
      lines: [],
      plainText: '',
      activeIndex: -1,
      meta: null,
      allCandidates: [],
      searchMeta: null,
      scPublisherArtist: '',
      identity: { verified: false, reason: 'initial' },
      alternatives: [],
      alternativesOpen: false,
      alternativesLoading: false,
      alternativesFetched: false,
      selectedIds: [],
      userSelected: false,
      translation: null,
      translationLoading: false,
      translationError: '',
      romanization: null,
      romanizationLoading: false,
      warp: null,
      diagnostics: null,
      syncStage: 0,
      error: ''
    },
    queue: [],
    queueSyncing: false,
    showQueueHistory: false
  };

  let shadowRoot = null;
  let els = {};
  let syncTimer = null;
  let karaokeRafId = null;
  let lyricsScrollRafId = null;
  let scrollTimeout = null;
  let searchDebounceTimer = null;
  let liriqoDebounceTimer = null;
  let toastTimer = null;
  let searchSeq = 0;
  let altSeq = 0;
  let translationSeq = 0;
  let romanizationSeq = 0;
  let volumeAdjustingUntil = 0;
  let lastDomTimeVal = -1;
  let lastDomTickPerf = 0;
  let lastAccurateClockVal = -1;
  let lastAccurateClockPerf = 0;

  function isExtensionContextValid() {
    try {
      return Boolean(typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id);
    } catch {
      return false;
    }
  }

function cleanSongTitleForSearch(raw) {
    if (!raw) return '';
    if (LyricsSearch && typeof LyricsSearch.parseTrackMetadata === 'function') {
      const parsed = LyricsSearch.parseTrackMetadata('', raw);
      if (parsed && parsed.mainTitle) return parsed.mainTitle;
    }
    return String(raw)
      .replace(/\[[^\]]*\]|\([^)]*\)/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

function debugLog(...args) {
    if (state.debugLogging) {
      console.debug('[SoundLyrics Sync]', ...args);
    }
  }

  function refreshIdentityVerification() {
    if (!LyricsSearch || !state.lyrics.meta) {
      state.lyrics.identity = { verified: false, reason: 'missing-record' };
      updateAlternativesUI();
      return;
    }

    const searchMeta =
      state.lyrics.searchMeta ||
      LyricsSearch.parseTrackMetadata(
        state.track.artist,
        state.track.title,
        state.lyrics.scPublisherArtist || ''
      );

    const allCands = state.lyrics.allCandidates || [];
    const ranked = allCands.length > 0
      ? LyricsSearch.rankCandidates(allCands, searchMeta, state.track.duration, SyncEngine)
      : [];

    state.lyrics.identity = LyricsSearch.verifyStrictTrackIdentity({
      record: state.lyrics.meta,
      meta: searchMeta,
      rankedList: ranked,
      scTrack: state.track,
      allCandidates: allCands,
      syncDiagnostics: state.lyrics.diagnostics,
      syncEngine: SyncEngine
    });

    if (
      state.lyrics.identity?.verified &&
      state.lyrics.alternativesOpen &&
      !state.lyrics.alternativesFetched
    ) {
      state.lyrics.alternativesOpen = false;
    }

    updateAlternativesUI();
  }

  function applySyncResult(result, stage = 0, refinedScTrack = null) {
    if (!result) return;
    if (refinedScTrack?.duration > 5 && (!state.track.duration || Math.abs(refinedScTrack.duration - state.track.duration) > 0.5)) {
      state.track.duration = refinedScTrack.duration;
    }

    state.lyrics.lines = result.lines || [];
    state.lyrics.warp = result;
    state.lyrics.diagnostics = result.diagnostics || null;
    state.lyrics.syncStage = stage;

    if (state.debugLogging && result.diagnostics?.logs) {
      debugLog(`Stage ${stage} result:`, result.diagnostics);
    }

    renderSyncedLinesDOM();
    updateAutoCorrectUI();
    renderDiagnosticsPanel();
    refreshIdentityVerification();
    updateActiveLyricLine(false);
  }

  function runLocalParametricFallbackSync() {
    if (!SyncEngine || state.lyrics.mode !== 'synced' || state.lyrics.rawLines.length === 0) return;
    const result = SyncEngine.synchronizeLyrics({
      rawLines: state.lyrics.rawLines,
      lyricsMeta: state.lyrics.meta,
      allCandidates: state.lyrics.allCandidates,
      scTrack: state.track,
      signals: {},
      options: {
        autoCorrect: state.autoCorrect,
        manualOffsetSec: state.manualOffsetSec,
        debug: state.debugLogging
      }
    });
    applySyncResult(result, 0);
  }

  function triggerProgressiveSync() {
    if (state.lyrics.mode !== 'synced' || state.lyrics.rawLines.length === 0) return;
    const requestKey = state.trackKey;

    runLocalParametricFallbackSync();

    chrome.runtime.sendMessage(
      {
        type: 'RUN_AUDIO_SYNC',
        payload: {
          requestKey,
          rawLines: state.lyrics.rawLines,
          lyricsMeta: state.lyrics.meta,
          allCandidates: state.lyrics.allCandidates,
          scTrack: {
            title: state.track.title,
            artist: state.track.artist,
            trackUrl: state.track.trackUrl,
            duration: state.track.duration
          },
          options: {
            autoCorrect: state.autoCorrect,
            manualOffsetSec: state.manualOffsetSec,
            debug: state.debugLogging
          }
        }
      },
      (resp) => {
        if (state.trackKey !== requestKey || chrome.runtime.lastError) return;
        if (resp?.ok && resp.result) {
          applySyncResult(resp.result, resp.stage || 1, resp.scTrack);
        }
      }
    );
  }

  function recomputeLyricsTimeline() {
    if (state.lyrics.mode !== 'synced' || state.lyrics.rawLines.length === 0) return;
    const requestKey = state.trackKey;

    chrome.runtime.sendMessage(
      {
        type: 'RECOMPUTE_SYNC',
        payload: {
          rawLines: state.lyrics.rawLines,
          lyricsMeta: state.lyrics.meta,
          allCandidates: state.lyrics.allCandidates,
          scTrack: {
            title: state.track.title,
            artist: state.track.artist,
            trackUrl: state.track.trackUrl,
            duration: state.track.duration
          },
          options: {
            autoCorrect: state.autoCorrect,
            manualOffsetSec: state.manualOffsetSec,
            debug: state.debugLogging
          }
        }
      },
      (resp) => {
        if (state.trackKey !== requestKey) return;
        if (!chrome.runtime.lastError && resp?.ok && resp.result) {
          applySyncResult(resp.result, state.lyrics.syncStage);
        } else {
          runLocalParametricFallbackSync();
        }
      }
    );
  }

function extractBgUrl(rootEl) {
    if (!rootEl) return { hiRes: '', thumb: '' };

    const toResult = (rawUrl) => {
      if (!rawUrl || rawUrl === 'none') return { hiRes: '', thumb: '' };
      return {
        thumb: rawUrl,
        hiRes: rawUrl.replace(/t\d+x\d+/g, 't500x500')
      };
    };

    if (rootEl.tagName === 'IMG' && (rootEl.currentSrc || rootEl.src)) {
      return toResult(rootEl.currentSrc || rootEl.src);
    }
    const imgs = rootEl.querySelectorAll ? rootEl.querySelectorAll('img') : [];
    for (const img of imgs) {
      const src = img.currentSrc || img.src || img.getAttribute('src');
      if (src) return toResult(src);
    }

    const candidates = [
      rootEl,
      ...(rootEl.querySelectorAll
        ? rootEl.querySelectorAll('[style*="background-image"], .sc-artwork, .image__full, span')
        : [])
    ];

    for (const el of candidates) {
      const bg = el.style?.backgroundImage || getComputedStyle(el).backgroundImage || '';
      if (!bg || bg === 'none') continue;
      const m = bg.match(/url\((?:["']|&quot;)?(https?:\/\/[^"')]+)(?:["']|&quot;)?\)/i);
      if (m && m[1]) {
        return toResult(m[1]);
      }
    }

    return { hiRes: '', thumb: '' };
  }

  function parseTimeStr(str) {
    if (!str) return 0;
    const parts = str.trim().split(':').map(Number);
    if (parts.some(Number.isNaN)) return 0;
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    return parts[0] || 0;
  }

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const s = Math.floor(sec);
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = s % 60;
    if (hrs > 0) {
      return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    return `${mins}:${String(secs).padStart(2, '0')}`;
  }

  function readTrackFromDOM() {
    const titleEl = document.querySelector('.playbackSoundBadge__titleLink') ||
                    document.querySelector('.playControls [class*="titleLink"]');
    const artistEl = document.querySelector('.playbackSoundBadge__lightLink') ||
                     document.querySelector('.playControls [class*="lightLink"]');
    const artContainer =
      document.querySelector('.playbackSoundBadge__avatar') ||
      document.querySelector('.playbackSoundBadge') ||
      document.querySelector('.playControls__soundBadge');
    const playBtn = document.querySelector('.playControl');
    const progressEl = document.querySelector('.playbackTimeline__progressWrapper');
    const passedEl = document.querySelector('.playbackTimeline__timePassed span[aria-hidden="true"]') ||
                     document.querySelector('.playbackTimeline__timePassed');
    const durationEl = document.querySelector('.playbackTimeline__duration span[aria-hidden="true"]') ||
                       document.querySelector('.playbackTimeline__duration');

    const title = (
      titleEl?.getAttribute('title') ||
      titleEl?.querySelector('span[aria-hidden="true"]')?.textContent ||
      titleEl?.textContent ||
      ''
    ).trim();

    const rawHref = titleEl?.getAttribute('href') || '';
    const trackUrl = rawHref
      ? (rawHref.startsWith('http') ? rawHref : `https://soundcloud.com${rawHref}`)
      : '';

    const artist = (
      artistEl?.getAttribute('title') ||
      artistEl?.textContent ||
      ''
    ).trim();

    const art = extractBgUrl(artContainer);
    const isPlaying = Boolean(playBtn && playBtn.classList.contains('playing'));

    const timePassedText = (passedEl?.textContent || '0:00').trim();
    const durationText = (durationEl?.textContent || '0:00').trim();

    let domTime = Number(progressEl?.getAttribute('aria-valuenow'));
    if (!Number.isFinite(domTime)) domTime = parseTimeStr(timePassedText);

    const nowPerf = performance.now();
    if (Math.abs(domTime - lastDomTimeVal) > 0.05 || !isPlaying) {
      lastDomTimeVal = domTime;
      lastDomTickPerf = nowPerf;
    }

    const currentTime = isPlaying
      ? domTime + Math.min(0.95, Math.max(0, (nowPerf - lastDomTickPerf) / 1000))
      : domTime;

    let duration = Number(progressEl?.getAttribute('aria-valuemax'));
    if (!Number.isFinite(duration) || duration <= 0) duration = parseTimeStr(durationText);

    return {
      title,
      artist,
      trackUrl,
      artwork: art.hiRes || art.thumb,
      artworkThumb: art.thumb || art.hiRes,
      isPlaying,
      currentTime,
      duration,
      timePassedText,
      durationText
    };
  }

  let bridgeSeq = 0;

  function callBridge(cmd, payload = {}) {
    const reqId = ++bridgeSeq;
    let result = { ok: false };
    const onRes = (ev) => {
      if (ev?.detail?.reqId === reqId) {
        result = ev.detail.response || { ok: false };
      }
    };
    window.addEventListener('sc-lyrics-res', onRes);
    try {
      window.dispatchEvent(new CustomEvent('sc-lyrics-cmd', { detail: { reqId, cmd, payload } }));
    } finally {
      window.removeEventListener('sc-lyrics-res', onRes);
    }
    return result;
  }

  function applyAdblockState(enabled, { notifyBackground = false } = {}) {
    const isEnabled = enabled !== false;
    state.adblockEnabled = isEnabled;
    if (document.documentElement) {
      document.documentElement.classList.toggle('sc-lyrics-adblock-on', isEnabled);
    }
    callBridge('SET_ADBLOCK', { enabled: isEnabled });
    if (notifyBackground && isExtensionContextValid() && chrome.runtime?.sendMessage) {
      try {
        chrome.runtime.sendMessage({ type: 'SET_ADBLOCK_ENABLED', payload: { enabled: isEnabled } }, () => {
          void chrome.runtime.lastError;
        });
      } catch {
      }
    }
  }

  function getInterpolatedCurrentTime() {
    if (lastAccurateClockVal >= 0) {
      if (!state.track.isPlaying) return lastAccurateClockVal;
      return lastAccurateClockVal + Math.min(0.65, Math.max(0, (performance.now() - lastAccurateClockPerf) / 1000));
    }
    return state.track.currentTime || 0;
  }

  function seekToSeconds(seconds) {
    const clamped = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
    lastDomTimeVal = clamped;
    lastDomTickPerf = performance.now();
    lastAccurateClockVal = clamped;
    lastAccurateClockPerf = lastDomTickPerf;
    state.track.currentTime = clamped;

    const bridged = callBridge('SEEK_SECONDS', { seconds: clamped });
    if (bridged && bridged.ok) return;

    const progressEl = document.querySelector('.playbackTimeline__progressWrapper');
    if (!progressEl) return;
    const max = Number(progressEl.getAttribute('aria-valuemax')) || state.track.duration;
    if (!max || max <= 0) return;

    const ratio = Math.max(0, Math.min(1, seconds / max));
    const rect = progressEl.getBoundingClientRect();
    if (!rect.width) return;

    const clientX = rect.left + ratio * rect.width;
    const clientY = rect.top + rect.height / 2;

    const eventInit = {
      bubbles: true,
      cancelable: true,
      view: window,
      clientX,
      clientY
    };

    progressEl.dispatchEvent(new MouseEvent('mousedown', eventInit));
    progressEl.dispatchEvent(new MouseEvent('mousemove', eventInit));
    progressEl.dispatchEvent(new MouseEvent('mouseup', eventInit));
  }

  function findQueueToggleButton() {
    return (
      document.querySelector('.playbackSoundBadge__showQueue') ||
      document.querySelector('.playControls [class*="showQueue"]') ||
      document.querySelector('.playControls button[title*="Next up" i]') ||
      document.querySelector('.playControls button[aria-label*="Next up" i]') ||
      document.querySelector('.playControls button[title*="queue" i]') ||
      document.querySelector('.playControls button[aria-label*="queue" i]')
    );
  }

  function getNativeQueueNodes() {
    const exact = Array.from(
      document.querySelectorAll('.queue__itemsWrapper .queueItemView, .queue .queueItemView')
    );
    const raw = exact.length > 0
      ? exact
      : Array.from(document.querySelectorAll('.queue [class*="queueItemView"]:not([class*="__"])'));

    return raw.filter((el) => {
      let parent = el.parentElement;
      while (parent && !parent.classList.contains('queue')) {
        if (parent.classList.contains('queueItemView') || /\bqueueItemView\b/.test(parent.className || '')) {
          return false;
        }
        parent = parent.parentElement;
      }
      return true;
    });
  }

  function getVisualTopOffset(item) {
    const wrapper = item.closest('.queue__itemWrapper') || item;
    const tr = wrapper.style?.transform || getComputedStyle(wrapper).transform || '';
    const m3d = tr.match(/matrix\([^,]+,[^,]+,[^,]+,[^,]+,[^,]+,\s*(-?[\d.]+)\)/);
    if (m3d) return parseFloat(m3d[1]);
    const ty = tr.match(/translate(?:3d|Y)\((?:[^,]+,\s*)?(-?[\d.]+)px/i);
    if (ty) return parseFloat(ty[1]);
    return wrapper.getBoundingClientRect().top;
  }

  function readNativeQueueItems() {
    const nodes = getNativeQueueNodes();
    const mapped = nodes.map((item, domIndex) => {
      const titleEl =
        item.querySelector('.queueItemView__title a') ||
        item.querySelector('[class*="queueItemView__title"] a') ||
        item.querySelector('.queueItemView__title') ||
        item.querySelector('[class*="title"]');
      const artistEl =
        item.querySelector('.queueItemView__username a') ||
        item.querySelector('[class*="queueItemView__username"] a') ||
        item.querySelector('.queueItemView__username') ||
        item.querySelector('[class*="username"]');
      const artEl =
        item.querySelector('.queueItemView__artwork') ||
        item.querySelector('[class*="artwork"]') ||
        item;

      const title = (titleEl?.getAttribute('title') || titleEl?.textContent || '').trim();
      const artist = (artistEl?.getAttribute('title') || artistEl?.textContent || '').trim();
      const art = extractBgUrl(artEl);
      const isCurrent = item.classList.contains('m-active') ||
                        (title && state.track.title && title.toLowerCase() === state.track.title.toLowerCase());
      const isHistory = !isCurrent && item.classList.contains('m-dimmed');
      const isUpcoming = !isCurrent && !isHistory;

      return {
        source: 'native-queue',
        index: domIndex,
        visualY: getVisualTopOffset(item),
        title,
        artist,
        artwork: art.thumb || art.hiRes,
        isCurrent,
        isHistory,
        isUpcoming,
        isActive: isCurrent
      };
    }).filter((x) => x.title);

    mapped.sort((a, b) => a.visualY - b.visualY);

    const deduped = [];
    const seen = new Map();
    for (const entry of mapped) {
      const key = `${entry.title.toLowerCase()}::${entry.visualY.toFixed(0)}`;
      if (seen.has(key)) continue;
      seen.set(key, true);
      deduped.push(entry);
    }
    return deduped;
  }

  function readPageFallbackItems() {
    const rowSelectors = [
      '.soundList__item',
      '.trackList__item',
      '.compactTrackList__item',
      '.systemPlaylistTrackList__item',
      '.historicalPlays__item',
      '.searchList__item',
      '.userStreamItem'
    ].join(', ');

    const rows = Array.from(document.querySelectorAll(rowSelectors)).slice(0, 40);
    const list = [];

    rows.forEach((row, idx) => {
      const titleEl =
        row.querySelector('.soundTitle__title span') ||
        row.querySelector('.soundTitle__title') ||
        row.querySelector('.trackItem__trackTitle') ||
        row.querySelector('.compactTrackListItem__trackTitle');
      const artistEl =
        row.querySelector('.soundTitle__usernameText') ||
        row.querySelector('.soundTitle__username') ||
        row.querySelector('.trackItem__username') ||
        row.querySelector('.compactTrackListItem__user');
      const artEl =
        row.querySelector('.sound__coverArt') ||
        row.querySelector('.trackItem__image') ||
        row.querySelector('.sc-artwork') ||
        row;

      const title = (titleEl?.getAttribute('title') || titleEl?.textContent || '').trim();
      if (!title) return;
      const artist = (artistEl?.getAttribute('title') || artistEl?.textContent || '').trim();
      const art = extractBgUrl(artEl);
      const isActive =
        row.classList.contains('playing') ||
        row.classList.contains('active') ||
        Boolean(row.querySelector('.sc-button-play.sc-button-pause')) ||
        (state.track.title && title.toLowerCase() === state.track.title.toLowerCase());

      list.push({
        source: 'page-list',
        index: idx,
        domNode: row,
        title,
        artist,
        artwork: art.thumb || art.hiRes,
        isActive
      });
    });

    return list;
  }

  async function syncQueue(forceRefresh = false) {
    if (state.queueSyncing) return;

    const bridged = callBridge('GET_QUEUE');
    if (bridged && bridged.ok && Array.isArray(bridged.items) && bridged.items.length > 0) {
      state.queue = bridged.items.map((x) => ({
        ...x,
        isActive: Boolean(x.isCurrent)
      }));
      renderQueue();
      return;
    }

    let items = readNativeQueueItems();

    if (items.length === 0 || forceRefresh) {
      const isQueueVisible = Boolean(document.querySelector('.queue.m-visible'));
      const queueBtn = findQueueToggleButton();

      if (!isQueueVisible && queueBtn) {
        state.queueSyncing = true;
        document.body.classList.add('sc-lyrics-silent-queue');
        try {
          queueBtn.click();

          for (let attempt = 0; attempt < 12; attempt++) {
            await new Promise((r) => setTimeout(r, 70));
            const scrollable = document.querySelector('.queue__scrollable, .queue__panel, .queue');
            if (scrollable) {
              scrollable.dispatchEvent(new Event('scroll', { bubbles: true }));
            }
            items = readNativeQueueItems();
            if (items.length > 0) break;
          }

          if (document.querySelector('.queue.m-visible')) {
            queueBtn.click();
          }
        } finally {
          setTimeout(() => {
            document.body.classList.remove('sc-lyrics-silent-queue');
            state.queueSyncing = false;
          }, 80);
        }
      }
    }

    if (items.length === 0) {
      items = readPageFallbackItems().map((x) => ({
        ...x,
        isCurrent: x.isActive,
        isHistory: false,
        isUpcoming: !x.isActive
      }));
    }

    if (state.track.title) {
      const hasCurrent = items.some(
        (x) => x.isActive || x.isCurrent || x.title.toLowerCase() === state.track.title.toLowerCase()
      );
      if (!hasCurrent) {
        items.unshift({
          source: 'current',
          index: -1,
          title: state.track.title,
          artist: state.track.artist,
          artwork: state.track.artworkThumb || state.track.artwork,
          isCurrent: true,
          isHistory: false,
          isUpcoming: false,
          isActive: true
        });
      }
    }

    state.queue = items;
    renderQueue();
  }

  async function playQueueItem(item) {
    if (!item) return;

    if (item.source === 'sc-internal-queue' && typeof item.queueIndex === 'number') {
      const res = callBridge('PLAY_QUEUE_INDEX', { queueIndex: item.queueIndex });
      if (res && res.ok) {
        setTimeout(() => syncQueue(false), 180);
        return;
      }
    }

    if (item.source === 'current') {
      document.querySelector('.playControl')?.click();
      return;
    }

    if (item.source === 'page-list' && item.domNode) {
      const playBtn =
        item.domNode.querySelector('.sc-button-play') ||
        item.domNode.querySelector('.trackItem__play') ||
        item.domNode.querySelector('.compactTrackListItem__playButton') ||
        item.domNode;
      playBtn.click();
      setTimeout(() => syncQueue(false), 300);
      return;
    }

    const wasVisible = Boolean(document.querySelector('.queue.m-visible'));
    const queueBtn = findQueueToggleButton();

    if (!wasVisible && queueBtn) {
      document.body.classList.add('sc-lyrics-silent-queue');
      queueBtn.click();
      for (let i = 0; i < 10; i++) {
        await new Promise((r) => setTimeout(r, 60));
        if (getNativeQueueNodes().length > item.index) {
          break;
        }
      }
    }

    const nodes = getNativeQueueNodes();
    const targetNode = nodes[item.index];
    if (targetNode) {
      targetNode.click();
    }

    if (!wasVisible && queueBtn && document.querySelector('.queue.m-visible')) {
      setTimeout(() => {
        queueBtn.click();
        setTimeout(() => document.body.classList.remove('sc-lyrics-silent-queue'), 60);
      }, 90);
    } else {
      document.body.classList.remove('sc-lyrics-silent-queue');
    }

    setTimeout(() => syncQueue(true), 350);
  }

function getChosenStorageTrackId() {
    if (state.track.trackUrl) {
      return state.track.trackUrl.split('?')[0].split('#')[0];
    }
    return state.trackKey;
  }

  function serializeRecordForStorage(record) {
    if (!record) return null;
    return {
      id: record.id,
      trackName: record.trackName || '',
      artistName: record.artistName || '',
      albumName: record.albumName || '',
      duration: record.duration || 0,
      instrumental: Boolean(record.instrumental),
      syncedLyrics: record.syncedLyrics || '',
      plainLyrics: record.plainLyrics || '',
      timedLines: Array.isArray(record.timedLines) ? record.timedLines : [],
      romanization: record.romanization || '',
      source: record.source || 'lrclib',
      provider: record.provider || '',
      upstreamProvider: record.upstreamProvider || '',
      syncLevel: record.syncLevel || '',
      hasWordTiming: Boolean(record.hasWordTiming),
      sourceLabel: record.sourceLabel || '',
      savedAt: Date.now()
    };
  }

  function saveChosenRecordForTrack(record) {
    const idKey = getChosenStorageTrackId();
    if (!idKey || !record || !chrome.storage?.local) return;
    chrome.storage.local.get([CHOSEN_LYRICS_STORAGE_KEY], (res) => {
      const map = (res && res[CHOSEN_LYRICS_STORAGE_KEY]) || {};
      map[idKey] = serializeRecordForStorage(record);
      const entries = Object.entries(map);
      if (entries.length > 100) {
        entries.sort((a, b) => (b[1]?.savedAt || 0) - (a[1]?.savedAt || 0));
        const pruned = Object.fromEntries(entries.slice(0, 100));
        chrome.storage.local.set({ [CHOSEN_LYRICS_STORAGE_KEY]: pruned });
      } else {
        chrome.storage.local.set({ [CHOSEN_LYRICS_STORAGE_KEY]: map });
      }
    });
  }

  function applyLyricsRecord(record, candidatesOrOpts = []) {
    const opts = Array.isArray(candidatesOrOpts)
      ? { allCandidates: candidatesOrOpts }
      : (candidatesOrOpts || {});

    const allCandidates = opts.allCandidates || [];
    const searchMeta = opts.searchMeta !== undefined ? opts.searchMeta : state.lyrics.searchMeta;
    const scPublisherArtist = opts.scPublisherArtist !== undefined ? opts.scPublisherArtist : state.lyrics.scPublisherArtist;
    const alternatives = opts.alternatives !== undefined ? opts.alternatives : [];
    const userSelected = Boolean(opts.userSelected);
    const identity = opts.identity || { verified: false, reason: 'pending' };
    const selectedIds = Array.isArray(opts.selectedIds)
      ? [...opts.selectedIds]
      : [...state.lyrics.selectedIds];

    if (record && record.id != null && !selectedIds.includes(String(record.id))) {
      selectedIds.push(String(record.id));
    }

    state.manualOffsetSec = 0;

    if (!record) {
      state.lyrics = {
        status: 'not_found',
        mode: 'none',
        rawLines: [],
        lines: [],
        plainText: '',
        activeIndex: -1,
        meta: null,
        allCandidates,
        searchMeta: searchMeta || null,
        scPublisherArtist: scPublisherArtist || '',
        identity: { verified: false, reason: 'not-found' },
        alternatives: alternatives.slice(0, 3),
        alternativesOpen: false,
        alternativesLoading: false,
        alternativesFetched: false,
        selectedIds,
        userSelected: false,
        translation: null,
        translationLoading: false,
        translationError: '',
        romanization: null,
        romanizationLoading: false,
        warp: null,
        diagnostics: null,
        syncStage: 0,
        error: ''
      };
      translationSeq++;
      romanizationSeq++;
      renderTranslateButtonUI();
      renderLyrics();
      return;
    }

    if (record.instrumental) {
      state.lyrics = {
        status: 'loaded',
        mode: 'instrumental',
        rawLines: [],
        lines: [],
        plainText: '',
        activeIndex: -1,
        meta: record,
        allCandidates,
        searchMeta: searchMeta || null,
        scPublisherArtist: scPublisherArtist || '',
        identity,
        alternatives: alternatives.slice(0, 3),
        alternativesOpen: false,
        alternativesLoading: false,
        alternativesFetched: false,
        selectedIds,
        userSelected,
        translation: null,
        translationLoading: false,
        translationError: '',
        romanization: null,
        romanizationLoading: false,
        warp: null,
        diagnostics: null,
        syncStage: 0,
        error: ''
      };
      translationSeq++;
      romanizationSeq++;
      refreshIdentityVerification();
      renderTranslateButtonUI();
      renderLyrics();
      return;
    }

    if (record.syncedLyrics) {
      let parsed = SyncEngine ? SyncEngine.parseLRC(record.syncedLyrics) : [];
      if (parsed.length > 0) {
        if (SyncEngine?.attachWordTimings && Array.isArray(record.timedLines) && record.timedLines.length > 0) {
          parsed = SyncEngine.attachWordTimings(parsed, record.timedLines);
        }
        state.lyrics = {
          status: 'loaded',
          mode: 'synced',
          rawLines: parsed,
          lines: parsed.map((l) => ({ ...l })),
          plainText: record.plainLyrics || '',
          activeIndex: -1,
          meta: record,
          allCandidates,
          searchMeta: searchMeta || null,
          scPublisherArtist: scPublisherArtist || '',
          identity,
          alternatives: alternatives.slice(0, 3),
          alternativesOpen: false,
          alternativesLoading: false,
          alternativesFetched: false,
          selectedIds,
          userSelected,
          translation: null,
          translationLoading: false,
          translationError: '',
          romanization: null,
          romanizationLoading: false,
          warp: null,
          diagnostics: null,
          syncStage: 0,
          error: ''
        };
        translationSeq++;
        romanizationSeq++;
        refreshIdentityVerification();
        renderTranslateButtonUI();
        renderLyrics();
        triggerProgressiveSync();
        updateActiveLyricLine(true);
        syncTranslationForCurrentTrack();
        syncRomanizationForCurrentTrack();
        return;
      }
    }

    if (record.plainLyrics) {
      state.lyrics = {
        status: 'loaded',
        mode: 'plain',
        rawLines: [],
        lines: [],
        plainText: record.plainLyrics,
        activeIndex: -1,
        meta: record,
        allCandidates,
        searchMeta: searchMeta || null,
        scPublisherArtist: scPublisherArtist || '',
        identity,
        alternatives: alternatives.slice(0, 3),
        alternativesOpen: false,
        alternativesLoading: false,
        alternativesFetched: false,
        selectedIds,
        userSelected,
        translation: null,
        translationLoading: false,
        translationError: '',
        romanization: null,
        romanizationLoading: false,
        warp: null,
        diagnostics: null,
        syncStage: 0,
        error: ''
      };
      translationSeq++;
      romanizationSeq++;
      refreshIdentityVerification();
      renderTranslateButtonUI();
      renderLyrics();
      syncTranslationForCurrentTrack();
      syncRomanizationForCurrentTrack();
      return;
    }

    applyLyricsRecord(null, { allCandidates, searchMeta, scPublisherArtist, alternatives, selectedIds });
  }

  function requestAlternativeLyrics() {
    if (!state.track.title) {
      state.lyrics.alternativesOpen = true;
      state.lyrics.alternativesLoading = false;
      updateAlternativesUI('Сначала включите трек на SoundCloud.');
      return;
    }

    if (state.lyrics.alternativesOpen && !state.lyrics.alternativesLoading) {
      state.lyrics.alternativesOpen = false;
      updateAlternativesUI();
      return;
    }

    const requestKey = state.trackKey;
    const seq = ++altSeq;
    const excludeIds = Array.from(
      new Set(
        [...(state.lyrics.selectedIds || []), state.lyrics.meta?.id]
          .filter((id) => id != null)
          .map(String)
      )
    );

    state.lyrics.alternativesOpen = true;
    state.lyrics.alternativesLoading = true;
    state.lyrics.alternativesFetched = true;
    updateAlternativesUI();

    chrome.runtime.sendMessage(
      {
        type: 'LRCLIB_FIND_ALTERNATIVES',
        payload: {
          artist: state.track.artist,
          title: state.track.title,
          duration: state.track.duration,
          trackUrl: state.track.trackUrl,
          publisherArtist: state.lyrics.scPublisherArtist || '',
          excludeIds,
          currentSyncedLyrics: state.lyrics.meta?.syncedLyrics || '',
          currentPlainLyrics: state.lyrics.meta?.plainLyrics || '',
          currentHasWordTiming: Boolean(state.lyrics.meta?.hasWordTiming),
          enableLiriQo: state.useLiriQoFallback
        }
      },
      (response) => {
        if (state.trackKey !== requestKey || seq !== altSeq) return;
        state.lyrics.alternativesLoading = false;

        if (chrome.runtime.lastError || !response || !response.ok) {
          state.lyrics.alternatives = [];
          updateAlternativesUI(response?.error || 'Не удалось загрузить альтернативные варианты');
          return;
        }

        if (Array.isArray(response.allCandidates) && response.allCandidates.length > 0) {
          state.lyrics.allCandidates = response.allCandidates;
        }
        if (response.meta) {
          state.lyrics.searchMeta = response.meta;
        }
        const curId = state.lyrics.meta?.id != null ? String(state.lyrics.meta.id) : '';
        const selectedSet = new Set((state.lyrics.selectedIds || []).map(String));
        state.lyrics.alternatives = (response.alternatives || [])
          .filter((a) => {
            if (!a) return false;
            const aid = a.id != null ? String(a.id) : '';
            if (curId && aid === curId) return false;
            if (aid && selectedSet.has(aid)) return false;
            return true;
          })
          .slice(0, 3);
        updateAlternativesUI();
      }
    );
  }

  function selectAlternativeRecord(record) {
    if (!record) return;
    const prevId = state.lyrics.meta?.id;
    const nextSelected = [...(state.lyrics.selectedIds || [])].map(String);
    if (prevId != null && !nextSelected.includes(String(prevId))) {
      nextSelected.push(String(prevId));
    }
    if (record.id != null && !nextSelected.includes(String(record.id))) {
      nextSelected.push(String(record.id));
    }

    const remainingAlts = (state.lyrics.alternatives || [])
      .filter((a) => !nextSelected.includes(String(a.id)))
      .slice(0, 3);

    saveChosenRecordForTrack(record);
    state.lyrics.alternativesOpen = false;
    state.lyrics.alternativesLoading = false;
    state.searchOpen = false;
    els.searchBar?.classList.remove('is-open');
    els.searchToggleBtn?.classList.remove('is-active');

    applyLyricsRecord(record, {
      allCandidates: state.lyrics.allCandidates,
      searchMeta: state.lyrics.searchMeta,
      scPublisherArtist: state.lyrics.scPublisherArtist,
      alternatives: remainingAlts,
      selectedIds: nextSelected,
      userSelected: true
    });
  }

  function fetchLyricsForCurrentTrack() {
    const { artist, title, duration, trackUrl } = state.track;
    if (!title) {
      state.lyrics.status = 'idle';
      renderLyrics();
      return;
    }

    const requestKey = state.trackKey;
    const storageTrackId = getChosenStorageTrackId();
    state.manualOffsetSec = 0;
    state.lyrics = {
      status: 'loading',
      mode: 'none',
      rawLines: [],
      lines: [],
      plainText: '',
      activeIndex: -1,
      meta: null,
      allCandidates: [],
      searchMeta: null,
      scPublisherArtist: '',
      identity: { verified: false, reason: 'loading' },
      alternatives: [],
      alternativesOpen: false,
      alternativesLoading: false,
      alternativesFetched: false,
      selectedIds: [],
      userSelected: false,
      translation: null,
      translationLoading: false,
      translationError: '',
      warp: null,
      diagnostics: null,
      syncStage: 0,
      error: ''
    };
    translationSeq++;
    renderTranslateButtonUI();
    renderLyrics();

    const finishWithFindResponse = (savedRecord, response) => {
      if (state.trackKey !== requestKey) return;
      if (chrome.runtime.lastError) {
        if (!savedRecord) {
          state.lyrics.status = 'error';
          state.lyrics.error = chrome.runtime.lastError.message;
          renderLyrics();
        }
        return;
      }
      if (!response || !response.ok) {
        if (!savedRecord) {
          state.lyrics.status = 'error';
          state.lyrics.error = response?.error || 'Не удалось загрузить текст';
          renderLyrics();
        }
        return;
      }

      if (savedRecord) {
        state.lyrics.allCandidates = response.allCandidates || [];
        state.lyrics.searchMeta = response.meta || null;
        state.lyrics.scPublisherArtist = response.scPublisherArtist || '';
        state.lyrics.alternatives = (response.alternatives || [])
          .filter((a) => String(a.id) !== String(savedRecord.id))
          .slice(0, 3);
        refreshIdentityVerification();
        recomputeLyricsTimeline();
        return;
      }

      applyLyricsRecord(response.record, {
        allCandidates: response.allCandidates || [],
        alternatives: response.alternatives || [],
        searchMeta: response.meta || null,
        identity: response.identity || { verified: false, reason: 'unverified' },
        scPublisherArtist: response.scPublisherArtist || '',
        selectedIds: response.record?.id != null ? [String(response.record.id)] : []
      });
    };

    const runBackendFind = (savedRecord) => {
      chrome.runtime.sendMessage(
        {
          type: 'LRCLIB_FIND',
          payload: { artist, title, duration, trackUrl, enableLiriQo: state.useLiriQoFallback }
        },
        (response) => finishWithFindResponse(savedRecord, response)
      );
    };

    if (chrome.storage?.local && storageTrackId) {
      chrome.storage.local.get([CHOSEN_LYRICS_STORAGE_KEY], (res) => {
        if (state.trackKey !== requestKey) return;
        const map = (res && res[CHOSEN_LYRICS_STORAGE_KEY]) || {};
        const saved = map[storageTrackId];
        if (saved && (saved.syncedLyrics || saved.plainLyrics || saved.instrumental)) {
          applyLyricsRecord(saved, {
            selectedIds: saved.id != null ? [String(saved.id)] : [],
            userSelected: true
          });
          runBackendFind(saved);
        } else {
          runBackendFind(null);
        }
      });
    } else {
      runBackendFind(null);
    }
  }

function showLyricsToast(message, actionLabel = '', onAction = null) {
    if (!els.toast || !els.toastMsg) return;
    clearTimeout(toastTimer);
    els.toastMsg.textContent = message;
    if (actionLabel && typeof onAction === 'function' && els.toastAction) {
      els.toastAction.textContent = actionLabel;
      els.toastAction.style.display = 'inline-flex';
      els.toastAction.onclick = () => {
        clearTimeout(toastTimer);
        els.toast.classList.remove('is-visible');
        onAction();
      };
    } else if (els.toastAction) {
      els.toastAction.style.display = 'none';
      els.toastAction.onclick = null;
    }
    els.toast.classList.add('is-visible');
    toastTimer = setTimeout(() => {
      els.toast?.classList.remove('is-visible');
    }, 3600);
  }

  let updateBannerInfo = null;
  let updateCheckInFlight = false;
  let dismissedUpdateVersion = '';

  function hideUpdateBanner(rememberDismiss = false) {
    if (rememberDismiss && updateBannerInfo && !updateBannerInfo.isPreview && updateBannerInfo.remoteVersion) {
      dismissedUpdateVersion = updateBannerInfo.remoteVersion;
      chrome.storage?.local?.set({ scLyricsDismissedUpdateVersion: dismissedUpdateVersion });
    }
    els.updateBanner?.classList.remove('is-visible');
  }

  function showUpdateBanner(info) {
    if (!els.updateBanner || !els.updateBannerText || !els.updateOpenBtn || !info) return;
    updateBannerInfo = info;
    const remoteVer = info.remoteVersion || 'новая';
    const curVer = info.currentVersion || chrome.runtime?.getManifest?.()?.version || '1.0.0';
    const prefix = info.isPreview ? 'Тест · ' : '';
    els.updateBannerText.textContent = `${prefix}Доступна версия ${remoteVer} (текущая ${curVer})`;
    els.updateOpenBtn.onclick = () => {
      const targetUrl = info.releasesUrl || 'https://github.com/Crone720/SoundLyrics/releases';
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
      hideUpdateBanner(true);
    };
    if (els.updateCloseBtn) {
      els.updateCloseBtn.onclick = () => hideUpdateBanner(true);
    }
    els.updateBanner.classList.add('is-visible');
  }

  const DISCORD_PAUSE_TIMEOUT_MS = 5 * 60 * 1000;
  let discordToastTimer = null;
  let discordErrorToastDismissed = false;
  let lastDiscordSentSig = '';
  let lastDiscordSentAt = 0;
  let lastDiscordSentTime = 0;
  let discordHasPlayedInSession = false;
  let discordWasPlaying = false;
  let discordPausedAt = 0;
  let discordPausedUrl = '';

  function renderLastUpdateUI() {
    const curVer = chrome.runtime?.getManifest?.()?.version || '1.0.1';
    if (!els.settingLastUpdateSub) return;
    const info = state.lastUpdateInfo;
    if (!info) {
      els.settingLastUpdateSub.textContent = `Версия ${curVer} · Ещё не проверялось`;
      if (els.settingLastUpdateAction) els.settingLastUpdateAction.textContent = 'Проверить';
      return;
    }
    if (!info.ok) {
      els.settingLastUpdateSub.textContent = `Версия ${curVer} · Не удалось проверить`;
      if (els.settingLastUpdateAction) els.settingLastUpdateAction.textContent = 'Повторить';
      return;
    }
    if (info.hasUpdate) {
      els.settingLastUpdateSub.textContent = `Версия ${curVer} → Доступна ${info.remoteVersion}`;
      if (els.settingLastUpdateAction) els.settingLastUpdateAction.textContent = 'Релизы';
    } else {
      const checkedLabel = info.checkedAt
        ? new Date(info.checkedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : '';
      els.settingLastUpdateSub.textContent = checkedLabel
        ? `Версия ${curVer} · Актуально (${checkedLabel})`
        : `Версия ${curVer} · Актуально`;
      if (els.settingLastUpdateAction) els.settingLastUpdateAction.textContent = 'Проверить';
    }
  }

  function hideDiscordStatusToast(markDismissed = true) {
    clearTimeout(discordToastTimer);
    els.discordToast?.classList.remove('is-visible');
    if (markDismissed && !state.discordConnected) {
      discordErrorToastDismissed = true;
    }
  }

  function showDiscordStatusToast({ connected, error = '' }) {
    if (!els.discordToast || !els.discordToastIcon || !els.discordToastText) return;
    if (!state.discordEnabled) {
      hideDiscordStatusToast(false);
      return;
    }
    if (!connected && discordErrorToastDismissed) {
      return;
    }
    clearTimeout(discordToastTimer);

    els.discordToastIcon.classList.toggle('is-ok', Boolean(connected));
    els.discordToastIcon.classList.toggle('is-err', !connected);
    els.discordToastIcon.innerHTML = connected
      ? '<svg viewBox="0 0 24 24"><path d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>'
      : '<svg viewBox="0 0 24 24"><path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>';
    els.discordToastText.textContent = connected
      ? 'Подключено к Discord'
      : 'Не удалось подключиться к Discord';
    if (els.discordToastRetryBtn) {
      els.discordToastRetryBtn.style.display = connected ? 'none' : 'inline-flex';
      els.discordToastRetryBtn.title = error || 'Повторить подключение к Discord';
    }

    els.discordToast.classList.add('is-visible');
    if (connected) {
      discordToastTimer = setTimeout(() => {
        els.discordToast?.classList.remove('is-visible');
      }, 4200);
    }
  }

  function renderDiscordSettingsUI() {
    if (!els.settingDiscordStatusBadge) return;
    if (!state.discordEnabled) {
      els.settingDiscordStatusBadge.textContent = 'Выключено';
      els.settingDiscordStatusBadge.classList.remove('is-ok', 'is-err');
      if (els.settingDiscordRetryBtn) els.settingDiscordRetryBtn.style.display = 'none';
      return;
    }
    els.settingDiscordStatusBadge.classList.toggle('is-ok', Boolean(state.discordConnected));
    els.settingDiscordStatusBadge.classList.toggle('is-err', !state.discordConnected);
    els.settingDiscordStatusBadge.textContent = state.discordConnected
      ? 'Подключено к Discord'
      : (state.discordError || 'Не удалось подключиться к Discord');
    if (els.settingDiscordRetryBtn) {
      els.settingDiscordRetryBtn.style.display = state.discordConnected ? 'none' : 'inline-flex';
    }
  }

  function handleDiscordStatusResponse(res, showPopup = false) {
    if (!res) return;
    const prevConnected = state.discordConnected;
    state.discordConnected = Boolean(res.connected);
    state.discordError = res.error || '';
    if (state.discordConnected) {
      discordErrorToastDismissed = false;
    }
    renderDiscordSettingsUI();
    if (!state.discordEnabled || !state.isOpen) return;
    if (state.discordConnected) {
      if (showPopup || prevConnected !== state.discordConnected) {
        showDiscordStatusToast({ connected: true, error: '' });
      }
    } else if (!discordErrorToastDismissed && (showPopup || prevConnected !== state.discordConnected)) {
      showDiscordStatusToast({ connected: false, error: state.discordError });
    }
  }

  function connectAndSyncDiscordRpc(force = false, showPopup = true) {
    if (!state.discordEnabled || !chrome.runtime?.sendMessage) return;
    chrome.runtime.sendMessage(
      {
        type: 'DISCORD_RPC_CONNECT',
        payload: { clientId: state.discordClientId, force }
      },
      (res) => {
        if (chrome.runtime.lastError) {
          handleDiscordStatusResponse({ connected: false, error: 'Не удалось подключиться к Discord' }, showPopup);
          return;
        }
        handleDiscordStatusResponse(res, showPopup);
        if (res?.connected) {
          syncDiscordActivityIfNeeded(true);
        }
      }
    );
  }

  function getCurrentDiscordLyricLine() {
    if (!state.discordShowLyricLine) return '';
    if (state.lyrics.mode !== 'synced' || !Array.isArray(state.lyrics.lines) || state.lyrics.lines.length === 0) {
      return '';
    }
    const cur = state.track.isPlaying ? getInterpolatedCurrentTime() : (state.track.currentTime || 0);
    const lines = state.lyrics.lines;
    let idx = -1;
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].time <= cur) idx = i;
      else break;
    }
    if (idx < 0) return '';
    const line = lines[idx];
    if (!line || !line.text) return '♪ •••';
    return String(line.text).trim().slice(0, 128);
  }

  const DEFAULT_SOUNDCLOUD_ICON_URL = 'https://raw.githubusercontent.com/Crone720/SoundLyrics/main/icons/soundcloud_md3.png';
  const SC_RESERVED_ROOTS = new Set([
    'discover', 'feed', 'stream', 'you', 'upload', 'notifications', 'messages',
    'settings', 'search', 'charts', 'people', 'pages', 'terms-of-use', 'pro',
    'go', 'mobile', 'jobs', 'imprint', 'signin', 'signup', 'logout'
  ]);
  let discordLeftPausePage = false;

  function getCleanDomText(el) {
    if (!el) return '';
    try {
      const clone = el.cloneNode(true);
      clone.querySelectorAll('.sc-visuallyhidden, .verifiedBadge, svg, button').forEach((n) => n.remove());
      return String(clone.textContent || '').replace(/\s+/g, ' ').trim();
    } catch {
      return String(el.textContent || '').replace(/\s+/g, ' ').trim();
    }
  }

  function formatSlugTitle(slug) {
    try {
      return decodeURIComponent(String(slug || '')).replace(/[-_]+/g, ' ').trim();
    } catch {
      return String(slug || '').replace(/[-_]+/g, ' ').trim();
    }
  }

  function getOwnSoundCloudSlug() {
    const direct = document.querySelector('a.header__userNavUsernameButton[href]');
    const candidates = direct ? [direct] : Array.from(document.querySelectorAll('.header__userNav a[href^="/"]'));
    for (const a of candidates) {
      const href = String(a.getAttribute('href') || '').trim();
      const m = href.match(/^\/([^/?#]+)\/?$/);
      if (m && m[1] && !SC_RESERVED_ROOTS.has(m[1].toLowerCase())) {
        return m[1].toLowerCase();
      }
    }
    return '';
  }

  function getProfileDisplayName(fallbackSlug) {
    const profileEl = document.querySelector(
      'h1.profileHeaderInfo__userName, .profileHeaderInfo__userName, .userInfoBar__title a, .fullListenHero .soundTitle__usernameText, .listenInfo .soundTitle__usernameText'
    );
    const domName = getCleanDomText(profileEl);
    if (domName) return domName;
    return formatSlugTitle(fallbackSlug) || fallbackSlug || 'пользователя';
  }

  function getHeroTitle(fallbackSlug) {
    const titleEl = document.querySelector('.fullListenHero .soundTitle__title span, .fullListenHero h1.soundTitle__title, h1.soundTitle__title span');
    const domTitle = getCleanDomText(titleEl);
    if (domTitle) return domTitle;
    return formatSlugTitle(fallbackSlug) || 'SoundCloud';
  }

  function extractArtworkUrlFromElement(el) {
    if (!el) return '';
    if (el.tagName === 'IMG' && el.src && /^https?:\/\//i.test(el.src)) {
      return el.src;
    }
    const checkBg = (node) => {
      if (!node) return '';
      if (node.tagName === 'IMG' && node.src && /^https?:\/\//i.test(node.src)) {
        return node.src;
      }
      const bg = node.style?.backgroundImage || window.getComputedStyle(node)?.backgroundImage || '';
      const m = bg.match(/url\(["']?(https?:\/\/[^"')]+)["']?\)/i);
      return m && m[1] ? m[1] : '';
    };
    const direct = checkBg(el);
    if (direct) return direct;
    const nested = el.querySelectorAll('.sc-artwork, .image__full, img[src], [style*="background-image"]');
    for (const child of nested) {
      const found = checkBg(child);
      if (found) return found;
    }
    return '';
  }

  function getPageActivityImage(selectors = []) {
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      const url = extractArtworkUrlFromElement(el);
      if (url) return url;
    }
    return DEFAULT_SOUNDCLOUD_ICON_URL;
  }

  function getSoundCloudPageActivity() {
    const pathname = String(window.location.pathname || '/');
    const search = String(window.location.search || '');
    const pageUrl = `${window.location.origin}${pathname}${search}`;
    const parts = pathname.split('/').filter(Boolean);
    const root = (parts[0] || '').toLowerCase();
    const profileImgSelectors = ['.profileHeaderInfo__avatar .sc-artwork', '.userAvatar .sc-artwork'];
    const heroImgSelectors = ['.fullListenHero .sc-artwork', '.listenArtworkWrapper .sc-artwork'];
    const ownImgSelectors = ['.header__userNavAvatar .sc-artwork', '.header__userNavItem .sc-artwork'];

    const makeResult = (details, stateText = 'SoundCloud', imgSelectors = []) => ({
      details,
      state: stateText,
      url: pageUrl,
      image: getPageActivityImage(imgSelectors)
    });

    if (parts.length === 0 || root === 'discover' || root === 'feed' || root === 'stream') {
      return makeResult('На главной странице');
    }

    if (root === 'you') {
      const sub = (parts[1] || '').toLowerCase();
      if (sub === 'likes') return makeResult('Смотрит свои лайки', 'SoundCloud', ownImgSelectors);
      if (sub === 'sets' || sub === 'albums') return makeResult('Смотрит свои плейлисты', 'SoundCloud', ownImgSelectors);
      if (sub === 'following' || sub === 'followers') return makeResult('Смотрит свои подписки', 'SoundCloud', ownImgSelectors);
      if (sub === 'history') return makeResult('Смотрит историю прослушивания', 'SoundCloud', ownImgSelectors);
      return makeResult('Смотрит свою библиотеку', 'SoundCloud', ownImgSelectors);
    }

    if (root === 'search') {
      const q = new URLSearchParams(search).get('q');
      if (q && q.trim()) {
        return makeResult('Ищет на SoundCloud', q.trim().slice(0, 128));
      }
      return makeResult('В поиске SoundCloud');
    }

    if (root === 'upload') return makeResult('Загружает трек');
    if (root === 'notifications') return makeResult('Смотрит уведомления');
    if (root === 'messages') return makeResult('В сообщениях');
    if (root === 'settings') return makeResult('В настройках');
    if (root === 'charts') return makeResult('Смотрит чарты');

    if (!SC_RESERVED_ROOTS.has(root)) {
      const ownSlug = getOwnSoundCloudSlug();
      const isOwn = Boolean(ownSlug && root === ownSlug);
      const userName = getProfileDisplayName(parts[0]);
      const sub = (parts[1] || '').toLowerCase();

      if (parts.length === 1 || ['tracks', 'popular-tracks', 'albums', 'reposts', 'followers', 'following', 'comments'].includes(sub)) {
        return makeResult(
          isOwn ? 'Смотрит свой профиль' : `Смотрит профиль ${userName}`,
          'SoundCloud',
          profileImgSelectors
        );
      }

      if (sub === 'likes') {
        return makeResult(
          isOwn ? 'Смотрит свои лайки' : `Смотрит лайки ${userName}`,
          'SoundCloud',
          profileImgSelectors
        );
      }

      if (sub === 'sets') {
        if (parts[2]) {
          const playlistTitle = getHeroTitle(parts[2]);
          return makeResult(`Смотрит плейлист ${playlistTitle}`, userName || 'SoundCloud', heroImgSelectors);
        }
        return makeResult(
          isOwn ? 'Смотрит свои плейлисты' : `Смотрит плейлисты ${userName}`,
          'SoundCloud',
          profileImgSelectors
        );
      }

      const trackPageTitle = getHeroTitle(parts[1]);
      return makeResult(`Смотрит трек ${trackPageTitle}`, userName || 'SoundCloud', heroImgSelectors);
    }

    return makeResult('На SoundCloud');
  }

  function resolveDiscordActivityMode(nowMs) {
    const currentUrl = `${window.location.origin}${window.location.pathname}${window.location.search}`;
    const hasTrack = Boolean(state.track?.title);
    const isPlaying = Boolean(hasTrack && state.track.isPlaying);

    if (isPlaying) {
      discordHasPlayedInSession = true;
      discordWasPlaying = true;
      discordPausedAt = 0;
      discordPausedUrl = '';
      discordLeftPausePage = false;
      return 'track';
    }

    if (discordHasPlayedInSession && hasTrack) {
      if (discordWasPlaying) {
        discordWasPlaying = false;
        discordPausedAt = nowMs;
        discordPausedUrl = currentUrl;
        discordLeftPausePage = false;
      }
      if (currentUrl !== discordPausedUrl) {
        discordLeftPausePage = true;
      }
      if (!discordLeftPausePage && nowMs - discordPausedAt < DISCORD_PAUSE_TIMEOUT_MS) {
        return 'track';
      }
    }

    return 'browsing';
  }

  const playlistArtworkCache = new Map();
  const playlistArtworkPending = new Set();

  function fetchPlaylistArtworkFallback(playlistUrl) {
    if (!playlistUrl || playlistArtworkCache.has(playlistUrl) || playlistArtworkPending.has(playlistUrl)) return;
    playlistArtworkPending.add(playlistUrl);
    fetch(`https://soundcloud.com/oembed?format=json&url=${encodeURIComponent(playlistUrl)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const thumb = String(data?.thumbnail_url || '').trim();
        if (/^https?:\/\//i.test(thumb)) {
          playlistArtworkCache.set(playlistUrl, thumb);
          if (state.discordEnabled) {
            syncDiscordActivityIfNeeded(true);
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        playlistArtworkPending.delete(playlistUrl);
      });
  }

  function getCurrentPlaylistContext() {
    const pathname = String(window.location.pathname || '/');
    const parts = pathname.split('/').filter(Boolean);
    const playlistImgSelectors = [
      '.fullHero__artwork .sc-artwork',
      '.fullListenHero .sc-artwork',
      '.listenArtworkWrapper .sc-artwork',
      '.fullListenHero .image__full',
      '.sound__artwork .sc-artwork'
    ];

    if (parts.length >= 3 && parts[1].toLowerCase() === 'sets' && !SC_RESERVED_ROOTS.has(parts[0].toLowerCase())) {
      const title = getHeroTitle(parts[2]);
      const url = `${window.location.origin}${pathname}`;
      let image = getPageActivityImage(playlistImgSelectors);
      if (image === DEFAULT_SOUNDCLOUD_ICON_URL) {
        const ogImg = document.querySelector('meta[property="og:image"]')?.getAttribute('content') || '';
        if (/^https?:\/\/.*sndcdn\.com\/artworks/i.test(ogImg)) {
          image = ogImg;
        } else if (playlistArtworkCache.has(url)) {
          image = playlistArtworkCache.get(url);
        } else {
          fetchPlaylistArtworkFallback(url);
        }
      }
      if (image !== DEFAULT_SOUNDCLOUD_ICON_URL) {
        playlistArtworkCache.set(url, image);
      }
      return { title, image, url };
    }
    const ctxLink = document.querySelector(
      '.playbackSoundBadge__titleContextContainer a[href*="/sets/"], .queue__title a[href*="/sets/"]'
    );
    if (ctxLink) {
      const title = getCleanDomText(ctxLink) || 'Плейлист';
      const href = ctxLink.getAttribute('href') || '';
      const url = (href.startsWith('http') ? href : `${window.location.origin}${href}`).split('?')[0];
      let image = playlistArtworkCache.get(url) || getPageActivityImage(['.queue__item.m-active .sc-artwork', ...playlistImgSelectors]);
      if (image === DEFAULT_SOUNDCLOUD_ICON_URL) {
        fetchPlaylistArtworkFallback(url);
      } else {
        playlistArtworkCache.set(url, image);
      }
      return { title, image, url };
    }
    return null;
  }

  function getTrackLikeButtonOnPage() {
    return document.querySelector('.playControls .playbackSoundBadge__like, .playControls .sc-button-like');
  }

  function getPlaylistLikeButtonOnPage() {
    const pathname = String(window.location.pathname || '/');
    const parts = pathname.split('/').filter(Boolean);
    if (parts.length >= 3 && parts[1].toLowerCase() === 'sets' && !SC_RESERVED_ROOTS.has(parts[0].toLowerCase())) {
      return document.querySelector('.fullListenHero .sc-button-like, .listenEngagement .sc-button-like, .soundActions .sc-button-like');
    }
    return null;
  }

  function isSoundCloudLikeSelected(btn) {
    if (!btn) return false;
    return btn.classList.contains('sc-button-selected') || btn.getAttribute('aria-pressed') === 'true';
  }

  function syncLikeButtonsUI() {
    const trackBtn = getTrackLikeButtonOnPage();
    const trackLiked = isSoundCloudLikeSelected(trackBtn);
    const trackAvailable = Boolean(trackBtn && state.track?.title);

    const updateHeartBtn = (btn, liked, available) => {
      if (!btn) return;
      btn.style.display = available ? 'inline-flex' : 'none';
      btn.classList.toggle('is-liked', liked);
      btn.innerHTML = liked ? ICON_HEART_FILLED : ICON_HEART_OUTLINE;
      btn.setAttribute('aria-pressed', liked ? 'true' : 'false');
    };

    updateHeartBtn(els.coverLikeTrackBtn, trackLiked, trackAvailable);
    updateHeartBtn(els.bpLikeTrackBtn, trackLiked, trackAvailable);

    const plBtn = getPlaylistLikeButtonOnPage();
    const plLiked = isSoundCloudLikeSelected(plBtn);
    const plAvailable = Boolean(plBtn);

    const updatePlaylistBtn = (btn) => {
      if (!btn) return;
      btn.style.display = plAvailable ? 'inline-flex' : 'none';
      btn.classList.toggle('is-liked', plLiked);
      btn.setAttribute('aria-pressed', plLiked ? 'true' : 'false');
      const iconSpan = btn.querySelector('.sl-pl-like-icon');
      if (iconSpan) iconSpan.innerHTML = plLiked ? ICON_HEART_FILLED : ICON_HEART_OUTLINE;
    };

    updatePlaylistBtn(els.coverLikePlaylistBtn);
    updatePlaylistBtn(els.bpLikePlaylistBtn);
  }

  function toggleSoundCloudLike(kind) {
    const targetBtn = kind === 'playlist' ? getPlaylistLikeButtonOnPage() : getTrackLikeButtonOnPage();
    if (!targetBtn) return;
    targetBtn.click();
    setTimeout(syncLikeButtonsUI, 120);
    setTimeout(syncLikeButtonsUI, 450);
  }

  function syncDiscordActivityIfNeeded(forceSend = false) {
    if (!state.discordEnabled || !isExtensionContextValid() || !chrome.runtime?.sendMessage) return;

    const nowMs = Date.now();
    if (!state.discordConnected && !forceSend && nowMs - lastDiscordSentAt < 15000) return;

    const mode = resolveDiscordActivityMode(nowMs);
    const curSec = Math.round(state.track?.currentTime || 0);
    const lyricLine = mode === 'track' ? getCurrentDiscordLyricLine() : '';
    const pageActivity = mode === 'browsing' ? getSoundCloudPageActivity() : null;
    const playlist = mode === 'track' ? getCurrentPlaylistContext() : null;

    const sig = mode === 'track'
      ? `track|${state.trackKey}|${state.track.isPlaying ? 1 : 0}|${state.discordShowListenBtn ? 1 : 0}|${state.discordShowProjectBtn ? 1 : 0}|${state.discordShowTimestamps ? 1 : 0}|${state.discordShowLyricLine ? 1 : 0}|${lyricLine}|${playlist?.url || ''}|${playlist?.image || ''}`
      : `browsing|${pageActivity.details}|${pageActivity.state}|${pageActivity.url}|${pageActivity.image || ''}|${state.discordShowListenBtn ? 1 : 0}|${state.discordShowProjectBtn ? 1 : 0}`;

    const timeDrift = mode === 'track' ? Math.abs(curSec - lastDiscordSentTime) : 0;
    const elapsedSinceSend = nowMs - lastDiscordSentAt;

    if (!forceSend && state.discordConnected && sig === lastDiscordSentSig && timeDrift <= 3 && elapsedSinceSend < 25000) {
      return;
    }
    if (!forceSend && state.discordConnected && sig !== lastDiscordSentSig && elapsedSinceSend < 850 && (lyricLine || mode === 'browsing')) {
      return;
    }

    lastDiscordSentSig = sig;
    lastDiscordSentAt = nowMs;
    lastDiscordSentTime = curSec;

    try {
      chrome.runtime.sendMessage(
        {
          type: 'DISCORD_RPC_UPDATE',
          payload: {
            clientId: state.discordClientId,
            mode,
            pageActivity,
            playlist,
            track: state.track,
            showListenBtn: state.discordShowListenBtn,
            showProjectBtn: state.discordShowProjectBtn,
            showTimestamps: state.discordShowTimestamps,
            showLyricLine: state.discordShowLyricLine,
            lyricLine
          }
        },
        (res) => {
          if (!isExtensionContextValid() || chrome.runtime.lastError) return;
          if (res && typeof res.connected === 'boolean') {
            if (res.connected !== state.discordConnected) {
              handleDiscordStatusResponse(res, state.isOpen);
            } else {
              state.discordError = res.error || '';
              renderDiscordSettingsUI();
            }
          }
        }
      );
    } catch {
    }
  }

  function disconnectDiscordRpc() {
    state.discordConnected = false;
    state.discordError = '';
    lastDiscordSentSig = '';
    hideDiscordStatusToast();
    renderDiscordSettingsUI();
    if (chrome.runtime?.sendMessage) {
      chrome.runtime.sendMessage({ type: 'DISCORD_RPC_DISCONNECT' }, () => {});
    }
  }

  const DISCORD_TUTORIAL_STEPS = [
    {
      title: '1. Откройте папку discord_rpc',
      desc: 'Перейдите в папку с установленным расширением SoundLyrics и откройте вложенную папку discord_rpc. Внутри неё находится файл install.bat.',
      svg: `<svg viewBox="0 0 360 140" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="16" y="16" width="136" height="108" rx="14" fill="var(--md-sys-color-surface-container)" stroke="var(--md-sys-color-outline-variant)"/>
        <path d="M32 38h28l8 8h68v62H32V38z" fill="var(--md-sys-color-surface-container-highest)"/>
        <text x="42" y="64" fill="var(--md-sys-color-on-surface)" font-size="11" font-weight="600">SoundLyrics/</text>
        <rect x="42" y="74" width="84" height="24" rx="7" fill="var(--md-sys-color-primary-container)"/>
        <text x="52" y="90" fill="var(--md-sys-color-on-primary-container)" font-size="11" font-weight="600">discord_rpc/</text>
        <path d="M162 70h28m0 0-7-7m7 7-7 7" stroke="var(--md-sys-color-primary)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="200" y="24" width="144" height="92" rx="14" fill="var(--md-sys-color-surface-container)" stroke="var(--md-sys-color-outline-variant)"/>
        <rect x="214" y="42" width="116" height="32" rx="9" fill="var(--md-sys-color-primary)" opacity="0.18" stroke="var(--md-sys-color-primary)"/>
        <rect x="223" y="50" width="14" height="16" rx="3" fill="var(--md-sys-color-primary)"/>
        <text x="245" y="62" fill="var(--md-sys-color-primary)" font-size="12" font-weight="700">install.bat</text>
        <text x="216" y="96" fill="var(--md-sys-color-on-surface-variant)" font-size="10">soundlyrics_rpc.cs</text>
      </svg>`
    },
    {
      title: '2. Запустите install.bat один раз',
      desc: 'Дважды кликните по install.bat. Он сам соберёт soundlyrics_rpc.exe, найдёт ID расширения в Chrome / Edge / Brave, добавит автозагрузку Windows и закроется.',
      svg: `<svg viewBox="0 0 360 140" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="18" y="22" width="110" height="96" rx="14" fill="var(--md-sys-color-surface-container)" stroke="var(--md-sys-color-outline-variant)"/>
        <rect x="30" y="34" width="86" height="20" rx="6" fill="var(--md-sys-color-primary-container)"/>
        <text x="42" y="48" fill="var(--md-sys-color-on-primary-container)" font-size="11" font-weight="700">install.bat</text>
        <text x="30" y="74" fill="var(--md-sys-color-on-surface-variant)" font-size="10">1. Сборка .exe</text>
        <text x="30" y="90" fill="var(--md-sys-color-on-surface-variant)" font-size="10">2. Поиск ID</text>
        <text x="30" y="106" fill="var(--md-sys-color-on-surface-variant)" font-size="10">3. Автозагрузка</text>
        <path d="M138 70h26m0 0-7-7m7 7-7 7" stroke="var(--md-sys-color-primary)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="174" y="22" width="168" height="96" rx="14" fill="var(--md-sys-color-surface-container)" stroke="#16A34A"/>
        <circle cx="204" cy="54" r="14" fill="#16A34A"/>
        <path d="M198 54l4 4 8-8" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
        <text x="226" y="51" fill="var(--md-sys-color-on-surface)" font-size="11" font-weight="700">Installed!</text>
        <text x="226" y="65" fill="#4ADE80" font-size="10">Chrome · Edge · Brave</text>
        <rect x="190" y="82" width="136" height="22" rx="7" fill="var(--md-sys-color-surface-container-highest)"/>
        <text x="200" y="97" fill="var(--md-sys-color-on-surface-variant)" font-size="10">soundlyrics_rpc.exe ✓</text>
      </svg>`
    },
    {
      title: '3. Обновите расширение и вкладку',
      desc: 'Откройте chrome://extensions или edge://extensions, нажмите значок обновления ↻ на карточке SoundLyrics, затем обновите вкладку SoundCloud клавишей F5.',
      svg: `<svg viewBox="0 0 360 140" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="18" y="22" width="150" height="96" rx="14" fill="var(--md-sys-color-surface-container)" stroke="var(--md-sys-color-outline-variant)"/>
        <text x="32" y="48" fill="var(--md-sys-color-on-surface)" font-size="12" font-weight="700">SoundLyrics 1.0.1</text>
        <text x="32" y="65" fill="var(--md-sys-color-on-surface-variant)" font-size="10">Extensions</text>
        <circle cx="142" cy="90" r="15" fill="var(--md-sys-color-primary)"/>
        <g transform="translate(132, 80) scale(0.833)">
          <path d="M17.65 6.35A7.958 7.958 0 0 0 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0 1 12 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z" fill="var(--md-sys-color-on-primary)"/>
        </g>
        <text x="32" y="94" fill="var(--md-sys-color-primary)" font-size="10" font-weight="600">Обновить ↻</text>
        <path d="M178 70h26m0 0-7-7m7 7-7 7" stroke="var(--md-sys-color-primary)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="214" y="22" width="128" height="96" rx="14" fill="var(--md-sys-color-surface-container)" stroke="var(--md-sys-color-outline-variant)"/>
        <rect x="248" y="42" width="60" height="34" rx="8" fill="var(--md-sys-color-primary-container)" stroke="var(--md-sys-color-primary)"/>
        <text x="270" y="64" fill="var(--md-sys-color-on-primary-container)" font-size="14" font-weight="700">F5</text>
        <text x="234" y="98" fill="var(--md-sys-color-on-surface-variant)" font-size="10">SoundCloud вкладка</text>
      </svg>`
    },
    {
      title: '4. Откройте Discord — всё готово!',
      desc: 'Запустите Discord Desktop. Статус трека, прогресс-бар и кнопки появятся автоматически (даже без открытия панели). Если Discord открыт позже — нажмите «Обновить».',
      svg: `<svg viewBox="0 0 360 140" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="22" y="16" width="316" height="108" rx="16" fill="var(--md-sys-color-surface-container)" stroke="#16A34A"/>
        <rect x="36" y="30" width="52" height="52" rx="12" fill="var(--md-sys-color-primary-container)"/>
        <g transform="translate(47, 41) scale(1.25)">
          <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z" fill="var(--md-sys-color-on-primary-container)"/>
        </g>
        <text x="100" y="42" fill="var(--md-sys-color-on-surface)" font-size="11" font-weight="700">Слушает SoundLyricsRPC</text>
        <text x="100" y="57" fill="var(--md-sys-color-on-surface-variant)" font-size="10">Track Title — Artist</text>
        <rect x="100" y="67" width="140" height="4" rx="2" fill="var(--md-sys-color-outline-variant)"/>
        <rect x="100" y="67" width="76" height="4" rx="2" fill="var(--md-sys-color-primary)"/>
        <rect x="100" y="84" width="124" height="22" rx="7" fill="var(--md-sys-color-surface-container-highest)"/>
        <text x="162" y="98.5" text-anchor="middle" fill="var(--md-sys-color-on-surface)" font-size="9" font-weight="600">Слушать на SoundCloud</text>
        <rect x="232" y="84" width="76" height="22" rx="7" fill="var(--md-sys-color-surface-container-highest)"/>
        <text x="270" y="98.5" text-anchor="middle" fill="var(--md-sys-color-on-surface)" font-size="9" font-weight="600">SoundLyrics</text>
        <circle cx="314" cy="34" r="10" fill="#16A34A"/>
        <path d="M309.5 34l3 3 6-6" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`
    }
  ];

  function renderDiscordTutorialStep() {
    if (!els.discordTutOverlay) return;
    const total = DISCORD_TUTORIAL_STEPS.length;
    const stepIdx = Math.max(0, Math.min(total - 1, state.discordTutorialStep || 0));
    const step = DISCORD_TUTORIAL_STEPS[stepIdx];
    if (els.discordTutIllus) els.discordTutIllus.innerHTML = step.svg;
    if (els.discordTutTitle) els.discordTutTitle.textContent = step.title;
    if (els.discordTutDesc) els.discordTutDesc.textContent = step.desc;
    if (els.discordTutCounter) els.discordTutCounter.textContent = `Шаг ${stepIdx + 1} из ${total}`;
    if (els.discordTutPrev) els.discordTutPrev.disabled = stepIdx === 0;
    if (els.discordTutNext) {
      els.discordTutNext.textContent = stepIdx === total - 1 ? 'Готово · Подключить' : 'Далее →';
    }
    if (els.discordTutStepper) {
      const pills = els.discordTutStepper.querySelectorAll('.discord-tut-pill');
      pills.forEach((pill, i) => {
        pill.classList.toggle('is-active', i === stepIdx);
        pill.classList.toggle('is-done', i < stepIdx);
      });
    }
  }

  function openDiscordTutorial(startStep = 0) {
    state.discordTutorialStep = startStep;
    state.discordTutorialOpen = true;
    state.discordTutorialSeen = true;
    if (isExtensionContextValid() && chrome.storage?.local) {
      chrome.storage.local.set({ scLyricsDiscordTutorialSeen: true });
    }
    renderDiscordTutorialStep();
    els.discordTutOverlay?.classList.add('is-open');
  }

  function closeDiscordTutorial(tryConnect = false) {
    if (!state.discordTutorialOpen) return;
    state.discordTutorialOpen = false;
    els.discordTutOverlay?.classList.remove('is-open');
    if (tryConnect && state.discordEnabled) {
      connectAndSyncDiscordRpc(true, true);
    }
  }

  function openSearchTutorial() {
    state.searchTutorialOpen = true;
    state.searchTutorialSeen = true;
    if (isExtensionContextValid() && chrome.storage?.local) {
      chrome.storage.local.set({ scLyricsSearchTutorialSeen: true });
    }
    els.searchTutOverlay?.classList.add('is-open');
  }

  function closeSearchTutorial() {
    if (!state.searchTutorialOpen) return;
    state.searchTutorialOpen = false;
    els.searchTutOverlay?.classList.remove('is-open');
    if (state.searchOpen) {
      els.searchInput?.focus();
    }
  }

  let customThemeSaveTimer = null;
  let customFontLoadedData = '';

  function clampNum(val, min, max) {
    return Math.max(min, Math.min(max, Number(val) || 0));
  }

  function hslToHex(h, s, l) {
    const hue = ((h % 360) + 360) % 360;
    const sat = clampNum(s, 0, 100) / 100;
    const lig = clampNum(l, 0, 100) / 100;
    const c = (1 - Math.abs(2 * lig - 1)) * sat;
    const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
    const m = lig - c / 2;
    let r = 0; let g = 0; let b = 0;
    if (hue < 60) { r = c; g = x; }
    else if (hue < 120) { r = x; g = c; }
    else if (hue < 180) { g = c; b = x; }
    else if (hue < 240) { g = x; b = c; }
    else if (hue < 300) { r = x; b = c; }
    else { r = c; b = x; }
    const toHex = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
  }

  function generateMd3PaletteFromHsl(hue, sat, isLight) {
    const h = ((hue % 360) + 360) % 360;
    const s = clampNum(sat, 12, 100);
    if (isLight) {
      return {
        primary: hslToHex(h, clampNum(s, 45, 90), 42),
        onPrimary: '#FFFFFF',
        primaryContainer: hslToHex(h, clampNum(s, 50, 95), 90),
        onPrimaryContainer: hslToHex(h, clampNum(s, 48, 90), 18),
        secondaryContainer: hslToHex(h, clampNum(s * 0.55, 20, 65), 90),
        onSecondaryContainer: hslToHex(h, clampNum(s * 0.5, 18, 50), 16),
        surface: hslToHex(h, clampNum(s * 0.28, 8, 36), 98),
        surfaceContainerLow: hslToHex(h, clampNum(s * 0.28, 8, 34), 96),
        surfaceContainer: hslToHex(h, clampNum(s * 0.26, 8, 32), 94),
        surfaceContainerHigh: hslToHex(h, clampNum(s * 0.25, 8, 30), 91),
        surfaceContainerHighest: hslToHex(h, clampNum(s * 0.24, 8, 28), 88),
        outlineVariant: hslToHex(h, clampNum(s * 0.18, 6, 20), 80)
      };
    }
    return {
      primary: hslToHex(h, clampNum(s, 45, 95), 80),
      onPrimary: hslToHex(h, clampNum(s, 40, 85), 22),
      primaryContainer: hslToHex(h, clampNum(s, 35, 72), 32),
      onPrimaryContainer: hslToHex(h, clampNum(s, 50, 95), 90),
      secondaryContainer: hslToHex(h, clampNum(s * 0.45, 14, 42), 30),
      onSecondaryContainer: hslToHex(h, clampNum(s * 0.55, 24, 70), 90),
      surface: hslToHex(h, clampNum(s * 0.24, 6, 18), 8),
      surfaceContainerLow: hslToHex(h, clampNum(s * 0.24, 6, 18), 11),
      surfaceContainer: hslToHex(h, clampNum(s * 0.24, 6, 18), 13),
      surfaceContainerHigh: hslToHex(h, clampNum(s * 0.24, 6, 18), 17),
      surfaceContainerHighest: hslToHex(h, clampNum(s * 0.24, 6, 18), 22),
      outlineVariant: hslToHex(h, clampNum(s * 0.2, 6, 16), 29)
    };
  }

  async function loadAndRegisterCustomFont(dataUrl) {
    if (!dataUrl || dataUrl === customFontLoadedData) return;
    try {
      const face = new FontFace('SoundLyricsCustomFont', `url("${dataUrl}")`);
      const loaded = await face.load();
      document.fonts.add(loaded);
      customFontLoadedData = dataUrl;
    } catch {
    }
  }

  function compressBackgroundImageFile(file) {
    return new Promise((resolve, reject) => {
      const isGif = file.type === 'image/gif' || /\.gif$/i.test(file.name || '');
      if (isGif && file.size > 7 * 1024 * 1024) {
        reject(new Error('GIF слишком большой (макс. 7 МБ)'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Не удалось прочитать файл'));
      reader.onload = () => {
        if (isGif) {
          resolve(String(reader.result || ''));
          return;
        }
        const img = new Image();
        img.onerror = () => reject(new Error('Некорректный формат изображения'));
        img.onload = () => {
          const maxDim = 1920;
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (w > maxDim || h > maxDim) {
            const ratio = Math.min(maxDim / w, maxDim / h);
            w = Math.max(1, Math.round(w * ratio));
            h = Math.max(1, Math.round(h * ratio));
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          let out = canvas.toDataURL('image/webp', 0.86);
          if (!out.startsWith('data:image/webp')) {
            out = canvas.toDataURL('image/jpeg', 0.86);
          }
          resolve(out);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function resolveCustomFontStack(ct) {
    if (ct.fontPreset === 'custom' && state.customFontData) {
      return '"SoundLyricsCustomFont", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    }
    if (ct.fontPreset === 'serif') return 'Georgia, "Times New Roman", serif';
    if (ct.fontPreset === 'mono') return '"JetBrains Mono", "Cascadia Code", Consolas, monospace';
    if (ct.fontPreset === 'inter') return '"Inter", "Segoe UI", Roboto, sans-serif';
    return '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  }

  function scheduleSaveCustomTheme() {
    clearTimeout(customThemeSaveTimer);
    customThemeSaveTimer = setTimeout(() => {
      if (isExtensionContextValid() && chrome.storage?.local) {
        chrome.storage.local.set({ scLyricsCustomTheme: state.customTheme });
      }
    }, 180);
  }

  function applyCustomizationToUI() {
    if (!els?.root) return;
    const ct = state.customTheme;
    const isLight = state.theme === 'light';
    const rootStyle = els.root.style;

    const md3Vars = [
      '--md-sys-color-primary',
      '--md-sys-color-on-primary',
      '--md-sys-color-primary-container',
      '--md-sys-color-on-primary-container',
      '--md-sys-color-secondary-container',
      '--md-sys-color-on-secondary-container',
      '--md-sys-color-surface',
      '--md-sys-color-surface-container-low',
      '--md-sys-color-surface-container',
      '--md-sys-color-surface-container-high',
      '--md-sys-color-surface-container-highest',
      '--md-sys-color-outline-variant'
    ];

    if (ct.paletteEnabled) {
      const pal = generateMd3PaletteFromHsl(ct.paletteHue, ct.paletteSat, isLight);
      rootStyle.setProperty('--md-sys-color-primary', pal.primary);
      rootStyle.setProperty('--md-sys-color-on-primary', pal.onPrimary);
      rootStyle.setProperty('--md-sys-color-primary-container', pal.primaryContainer);
      rootStyle.setProperty('--md-sys-color-on-primary-container', pal.onPrimaryContainer);
      rootStyle.setProperty('--md-sys-color-secondary-container', pal.secondaryContainer);
      rootStyle.setProperty('--md-sys-color-on-secondary-container', pal.onSecondaryContainer);
      rootStyle.setProperty('--md-sys-color-surface', pal.surface);
      rootStyle.setProperty('--md-sys-color-surface-container-low', pal.surfaceContainerLow);
      rootStyle.setProperty('--md-sys-color-surface-container', pal.surfaceContainer);
      rootStyle.setProperty('--md-sys-color-surface-container-high', pal.surfaceContainerHigh);
      rootStyle.setProperty('--md-sys-color-surface-container-highest', pal.surfaceContainerHighest);
      rootStyle.setProperty('--md-sys-color-outline-variant', pal.outlineVariant);
    } else {
      md3Vars.forEach((v) => rootStyle.removeProperty(v));
    }

    if (ct.textColorEnabled) {
      const activeHex = hslToHex(ct.textHue, ct.textSat, isLight ? clampNum(ct.textLightness, 22, 56) : clampNum(ct.textLightness, 55, 92));
      const idleHex = hslToHex(ct.textHue, clampNum(ct.textSat * 0.45, 8, 55), isLight ? 36 : 78);
      rootStyle.setProperty('--sl-lyric-active-color', activeHex);
      rootStyle.setProperty('--sl-lyric-idle-color', idleHex);
    } else {
      rootStyle.removeProperty('--sl-lyric-active-color');
      rootStyle.removeProperty('--sl-lyric-idle-color');
    }

    rootStyle.setProperty('--sl-font-family', resolveCustomFontStack(ct));

    const hasBg = Boolean(state.customBgData);
    els.root.classList.toggle('has-custom-bg', hasBg);
    const applyBgLayer = (layerEl) => {
      if (!layerEl) return;
      if (!hasBg) {
        layerEl.style.backgroundImage = '';
        layerEl.style.opacity = '0';
        return;
      }
      layerEl.style.backgroundImage = `url("${state.customBgData}")`;
      layerEl.style.backgroundPosition = `${clampNum(ct.bgPosX, 0, 100)}% ${clampNum(ct.bgPosY, 0, 100)}%`;
      layerEl.style.backgroundSize = ct.bgSizeMode === 'custom'
        ? `${clampNum(ct.bgScale, 50, 260)}% auto`
        : (ct.bgSizeMode === 'contain' ? 'contain' : 'cover');
      layerEl.style.opacity = String(clampNum(ct.bgOpacity, 0, 100) / 100);
      layerEl.style.filter = ct.bgBlur > 0 ? `blur(${clampNum(ct.bgBlur, 0, 24)}px)` : 'none';
      layerEl.style.transform = ct.bgBlur > 0 ? 'scale(1.06)' : 'none';
    };

    applyBgLayer(els.customBgLayer);
    applyBgLayer(els.customPreviewBg);
    if (els.customPreviewStage) {
      els.customPreviewStage.classList.toggle('has-custom-bg', hasBg);
    }
    if (els.customTextWheelWrap) {
      els.customTextWheelWrap.style.display = ct.textColorEnabled ? 'flex' : 'none';
    }
    if (els.customBgControls) {
      els.customBgControls.style.display = hasBg ? 'flex' : 'none';
    }
    if (els.customBgScaleRow) {
      els.customBgScaleRow.style.display = ct.bgSizeMode === 'custom' ? 'flex' : 'none';
    }
    if (els.customFontCustomBtn) {
      els.customFontCustomBtn.style.display = state.customFontData ? 'inline-flex' : 'none';
      els.customFontCustomBtn.textContent = ct.customFontName ? `Свой (${ct.customFontName.slice(0, 14)})` : 'Свой шрифт';
    }
    if (els.customFontClearBtn) {
      els.customFontClearBtn.style.display = state.customFontData ? 'inline-flex' : 'none';
    }
    if (els.customBgClearBtn) {
      els.customBgClearBtn.style.display = hasBg ? 'inline-flex' : 'none';
    }
    if (els.customThemeHex) {
      els.customThemeHex.textContent = ct.paletteEnabled
        ? hslToHex(ct.paletteHue, ct.paletteSat, isLight ? 45 : 75)
        : 'Стандартная MD3';
    }
    if (els.customTextHex) {
      els.customTextHex.textContent = ct.textColorEnabled
        ? hslToHex(ct.textHue, ct.textSat, isLight ? 42 : ct.textLightness)
        : 'От темы';
    }

    const activeThemeHex = ct.paletteEnabled
      ? hslToHex(ct.paletteHue, ct.paletteSat, isLight ? 42 : 80)
      : (isLight ? '#6750A4' : '#D0BCFF');
    const vinylLabelHex = ct.vinylColorEnabled
      ? hslToHex(ct.vinylHue, ct.vinylSat, clampNum(ct.vinylLightness ?? 58, 30, 88))
      : activeThemeHex;
    rootStyle.setProperty('--sl-vinyl-label-color', vinylLabelHex);
    document.documentElement.style.setProperty('--sl-vinyl-label-color', vinylLabelHex);

    if (els.customVinylWheelWrap) {
      els.customVinylWheelWrap.style.display = ct.vinylColorEnabled ? 'flex' : 'none';
    }
    if (els.customVinylHex) {
      els.customVinylHex.textContent = ct.vinylColorEnabled ? vinylLabelHex : 'От темы';
    }
    const vinylVisible = ct.vinylEnabled !== false;
    els.bpVinylDisc?.classList.toggle('is-hidden', !vinylVisible);
    els.coverVinylDisc?.classList.toggle('is-hidden', !vinylVisible);
    els.coverArtWrap?.classList.toggle('no-vinyl', !vinylVisible);
    els.customPreviewVinyl?.classList.toggle('is-hidden', !vinylVisible);
    syncSiteVinylDisc();
  }

  function syncSiteVinylDisc() {
    const avatar = document.querySelector('.playControls .playbackSoundBadge__avatar');
    if (!avatar) return;

    let disc = avatar.querySelector('.sl-site-vinyl');
    if (!disc) {
      avatar.classList.add('sl-has-vinyl');
      disc = document.createElement('span');
      disc.className = 'sl-site-vinyl';
      disc.innerHTML = ICON_VINYL_DISC;
      avatar.appendChild(disc);
    }

    const visible = state.customTheme?.vinylEnabled !== false;
    disc.classList.toggle('is-hidden', !visible);
    disc.classList.toggle('is-spinning', Boolean(visible && state.track?.isPlaying));
  }

  function openCustomizationModal() {
    state.customOverlayOpen = true;
    els.customOverlay?.classList.add('is-open');
    syncCustomizationControlsUI();
    applyCustomizationToUI();
  }

  function closeCustomizationModal() {
    if (!state.customOverlayOpen) return;
    state.customOverlayOpen = false;
    els.customOverlay?.classList.remove('is-open');
  }

  function syncCustomizationControlsUI() {
    const ct = state.customTheme;
    if (els.customThemeEnableSwitch) els.customThemeEnableSwitch.classList.toggle('is-on', Boolean(ct.paletteEnabled));
    if (els.customTextEnableSwitch) els.customTextEnableSwitch.classList.toggle('is-on', Boolean(ct.textColorEnabled));
    if (els.customVinylEnableSwitch) els.customVinylEnableSwitch.classList.toggle('is-on', ct.vinylEnabled !== false);
    if (els.customVinylColorSwitch) els.customVinylColorSwitch.classList.toggle('is-on', Boolean(ct.vinylColorEnabled));
    if (els.customVinylLightness) els.customVinylLightness.value = String(ct.vinylLightness ?? 58);
    if (els.customBgSizeSelect) els.customBgSizeSelect.value = ct.bgSizeMode || 'cover';
    if (els.customBgScaleInput) els.customBgScaleInput.value = String(ct.bgScale ?? 100);
    if (els.customBgPosXInput) els.customBgPosXInput.value = String(ct.bgPosX ?? 50);
    if (els.customBgPosYInput) els.customBgPosYInput.value = String(ct.bgPosY ?? 50);
    if (els.customBgOpacityInput) els.customBgOpacityInput.value = String(ct.bgOpacity ?? 35);
    if (els.customBgBlurInput) els.customBgBlurInput.value = String(ct.bgBlur ?? 6);
    if (els.customBgScaleVal) els.customBgScaleVal.textContent = `${ct.bgScale ?? 100}%`;
    if (els.customBgPosXVal) els.customBgPosXVal.textContent = `${ct.bgPosX ?? 50}%`;
    if (els.customBgPosYVal) els.customBgPosYVal.textContent = `${ct.bgPosY ?? 50}%`;
    if (els.customBgOpacityVal) els.customBgOpacityVal.textContent = `${ct.bgOpacity ?? 35}%`;
    if (els.customBgBlurVal) els.customBgBlurVal.textContent = `${ct.bgBlur ?? 6}px`;
    if (els.customBgUrlInput) {
      els.customBgUrlInput.value = /^https?:\/\//i.test(state.customBgData || '') ? state.customBgData : '';
    }
    els.customFontChips?.querySelectorAll('[data-font]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.font === (ct.fontPreset || 'system'));
    });
    els._updateThemeWheelIndicator?.();
    els._updateTextWheelIndicator?.();
    els._updateVinylWheelIndicator?.();
  }

  function checkForExtensionUpdate(force = false) {
    if (updateCheckInFlight || !isExtensionContextValid() || !chrome.runtime?.sendMessage) return;
    updateCheckInFlight = true;
    try {
      chrome.runtime.sendMessage({ type: 'CHECK_UPDATE', payload: { force } }, (res) => {
        updateCheckInFlight = false;
        if (!isExtensionContextValid() || chrome.runtime.lastError || !res) {
          state.lastUpdateInfo = { ok: false, hasUpdate: false };
          renderLastUpdateUI();
          return;
        }
        state.lastUpdateInfo = res;
        renderLastUpdateUI();
        if (!res.ok || !res.hasUpdate) return;
        if (!state.isOpen) return;
        if (!force && res.remoteVersion && res.remoteVersion === dismissedUpdateVersion) return;
        showUpdateBanner(res);
      });
    } catch {
      updateCheckInFlight = false;
    }
  }

  function inferAutoTargetLangForCurrentLyrics() {
    let text = '';
    if (state.lyrics.mode === 'synced') {
      text = (state.lyrics.rawLines || []).map((l) => l.text || '').join('\n');
    } else {
      text = state.lyrics.plainText || '';
    }
    const cyr = (text.match(/[\u0400-\u04FF]/g) || []).length;
    const lat = (text.match(/[A-Za-z]/g) || []).length;
    const total = (text.match(/\p{L}/gu) || []).length || (cyr + lat);
    if (cyr > 0 && (cyr >= lat || cyr / Math.max(1, total) >= 0.35)) {
      return 'en';
    }
    return 'ru';
  }

  function getEffectiveTargetLang() {
    if (state.translationLang === 'ru' || state.translationLang === 'en') {
      return state.translationLang;
    }
    return inferAutoTargetLangForCurrentLyrics();
  }

  function hasValidTranslationForCurrentLang() {
    const tr = state.lyrics.translation;
    const effective = getEffectiveTargetLang();
    return Boolean(
      tr &&
      tr.targetLang === effective &&
      Array.isArray(tr.translatedLines) &&
      tr.translatedLines.length > 0
    );
  }

  function renderTranslateButtonUI() {
    if (!els.translateBtn) return;
    const isLoading = Boolean(state.lyrics.translationLoading);
    const isActive = Boolean(state.translationEnabled && state.translationActive && hasValidTranslationForCurrentLang());
    const effective = getEffectiveTargetLang();
    const langLabel = state.translationLang === 'auto'
      ? `Авто → ${effective.toUpperCase()}`
      : effective.toUpperCase();

    els.translateBtn.classList.toggle('is-trans-active', isActive);
    els.translateBtn.classList.toggle('is-trans-loading', isLoading);

    if (isLoading) {
      els.translateBtn.title = 'Переводим текст...';
    } else if (!state.translationEnabled) {
      els.translateBtn.title = 'Перевод отключён (нажмите или включите в Настройках)';
    } else if (isActive) {
      els.translateBtn.title = `Перевод (${langLabel}) включён — нажмите, чтобы показать оригинал`;
    } else {
      els.translateBtn.title = `Перевести текст (${langLabel})`;
    }
  }

  function refreshDisplayedLyricsContent() {
    renderTranslateButtonUI();
    updateActionsMenuUI();
    if (!els.lyricsScroll || state.lyrics.status !== 'loaded') return;
    if (state.lyrics.mode === 'synced') {
      renderSyncedLinesDOM();
      updateActiveLyricLine(false);
    } else if (state.lyrics.mode === 'plain') {
      renderPlainLyricsDOM();
    }
    ensureKaraokeRaf();
  }

  function hasRomanizationCandidate() {
    const rec = state.lyrics.meta;
    if (!rec) return false;
    if (rec.romanization && String(rec.romanization).trim()) return true;
    if (Array.isArray(state.lyrics.rawLines) && state.lyrics.rawLines.some((l) => Boolean(l?.romanization))) {
      return true;
    }
    const sample =
      state.lyrics.mode === 'synced'
        ? state.lyrics.rawLines.map((l) => l.text || '').join('\n')
        : state.lyrics.plainText || '';
    if (LyricsSearch && typeof LyricsSearch.hasJapaneseOrKoreanScript === 'function') {
      return Boolean(LyricsSearch.hasJapaneseOrKoreanScript(sample).isJpOrKr);
    }
    return /[\u3040-\u30FF\uAC00-\uD7AF\u3130-\u318F]/.test(sample);
  }

  function syncRomanizationForCurrentTrack() {
    if (!state.romanizeEnabled) return;
    if (state.lyrics.status !== 'loaded') return;
    if (state.lyrics.mode !== 'synced' && state.lyrics.mode !== 'plain') return;
    if (!hasRomanizationCandidate()) return;

    const requestTrackKey = state.trackKey;
    const seq = ++romanizationSeq;
    state.lyrics.romanizationLoading = true;

    const payload = {
      mode: state.lyrics.mode,
      rawLines: state.lyrics.rawLines,
      lrcText: state.lyrics.meta?.syncedLyrics || '',
      plainText: state.lyrics.plainText || '',
      upstreamRomanization: state.lyrics.meta?.romanization || '',
      cacheOnly: false
    };

    chrome.runtime.sendMessage({ type: 'ROMANIZE_LYRICS', payload }, (res) => {
      if (state.trackKey !== requestTrackKey || seq !== romanizationSeq) return;
      state.lyrics.romanizationLoading = false;
      if (chrome.runtime.lastError || !res || !res.ok || res.cacheMiss || res.notApplicable) return;
      state.lyrics.romanization = res;
      refreshDisplayedLyricsContent();
    });
  }

  function updateActionsMenuUI() {
    if (!els.actionsBtn) return;
    const hasLyrics =
      state.lyrics.status === 'loaded' &&
      (state.lyrics.mode === 'synced' || state.lyrics.mode === 'plain');
    els.actionsBtn.classList.toggle('is-active', Boolean(state.actionsMenuOpen));
    els.actionsBtn.classList.toggle('is-disabled', !hasLyrics);
  }

  function sanitizeFilename(name) {
    return String(name || 'lyrics')
      .replace(/[<>:"/\\|?*\x00-\x1F]+/g, '_')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 120) || 'lyrics';
  }

  function formatLrcTimestampSec(sec) {
    const safe = Math.max(0, Number(sec) || 0);
    const mins = Math.floor(safe / 60);
    const rem = safe - mins * 60;
    const secsInt = Math.floor(rem);
    const cs = Math.min(99, Math.round((rem - secsInt) * 100));
    return `[${String(mins).padStart(2, '0')}:${String(secsInt).padStart(2, '0')}.${String(cs).padStart(2, '0')}]`;
  }

  async function copyTextToClipboard(text) {
    if (!text) return false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return Boolean(ok);
    } catch {
      return false;
    }
  }

  function downloadTextFile(filename, content) {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      a.remove();
      URL.revokeObjectURL(url);
    }, 1500);
  }

  function buildPlainCopyText() {
    const showTransFull = Boolean(
      state.translationEnabled &&
      state.translationActive &&
      state.translationMode === 'full' &&
      hasValidTranslationForCurrentLang()
    );
    if (state.lyrics.mode === 'plain') {
      if (showTransFull) {
        return state.lyrics.translation.translatedPlainText ||
          (state.lyrics.translation.translatedLines || []).join('\n');
      }
      return state.lyrics.plainText || '';
    }
    if (state.lyrics.mode === 'synced') {
      if (showTransFull) {
        const trans = state.lyrics.translation.translatedLines || [];
        return state.lyrics.rawLines
          .map((l, idx) => (l.text ? (trans[idx] || l.text) : ''))
          .filter(Boolean)
          .join('\n');
      }
      return state.lyrics.rawLines
        .map((l) => l.text || '')
        .filter(Boolean)
        .join('\n');
    }
    return '';
  }

  function ensureLrcMetadataHeader(lrcBody) {
    const body = String(lrcBody || '').trim();
    if (!body) return '';
    const lines = [];
    const artist = state.lyrics.meta?.artistName || state.track.artist || '';
    const title = state.lyrics.meta?.trackName || state.track.title || '';
    if (title && !/^\[ti:/im.test(body)) lines.push(`[ti:${title}]`);
    if (artist && !/^\[ar:/im.test(body)) lines.push(`[ar:${artist}]`);
    if (lines.length === 0) return body;
    return `${lines.join('\n')}\n${body}`;
  }

  function buildLrcExportText({ translated = false } = {}) {
    if (!translated) {
      if (state.lyrics.meta?.syncedLyrics) {
        return ensureLrcMetadataHeader(state.lyrics.meta.syncedLyrics);
      }
      if (state.lyrics.mode === 'synced' && state.lyrics.rawLines.length > 0) {
        const body = state.lyrics.rawLines
          .map((l) => `${formatLrcTimestampSec(l.rawTime)}${l.text || ''}`)
          .join('\n');
        return ensureLrcMetadataHeader(body);
      }
      return ensureLrcMetadataHeader(state.lyrics.plainText || '');
    }

    const tr = state.lyrics.translation;
    if (!tr) return '';
    if (state.lyrics.mode === 'synced') {
      if (tr.translatedLrc && tr.translatedLrc.trim()) {
        return ensureLrcMetadataHeader(tr.translatedLrc);
      }
      const transLines = tr.translatedLines || [];
      const body = state.lyrics.rawLines
        .map((l, idx) => `${formatLrcTimestampSec(l.rawTime)}${l.text ? (transLines[idx] || l.text) : ''}`)
        .join('\n');
      return ensureLrcMetadataHeader(body);
    }
    return ensureLrcMetadataHeader(tr.translatedPlainText || (tr.translatedLines || []).join('\n'));
  }

  async function handleCopyAllLyrics() {
    if (state.lyrics.status !== 'loaded' || (state.lyrics.mode !== 'synced' && state.lyrics.mode !== 'plain')) {
      showLyricsToast('Текст ещё не загружен');
      return;
    }
    const text = buildPlainCopyText().trim();
    if (!text) {
      showLyricsToast('Нет текста для копирования');
      return;
    }
    const ok = await copyTextToClipboard(text);
    showLyricsToast(ok ? 'Весь текст скопирован' : 'Не удалось скопировать текст');
  }

  function buildExportFilename(suffix = '') {
    const artist = state.lyrics.meta?.artistName || state.track.artist || '';
    const title = state.lyrics.meta?.trackName || state.track.title || 'lyrics';
    const base = artist ? `${artist} - ${title}` : title;
    return `${sanitizeFilename(base + suffix)}.lrc`;
  }

  function handleExportOriginalLrc() {
    if (state.lyrics.status !== 'loaded' || (state.lyrics.mode !== 'synced' && state.lyrics.mode !== 'plain')) {
      showLyricsToast('Текст ещё не загружен');
      return;
    }
    const content = buildLrcExportText({ translated: false });
    if (!content) {
      showLyricsToast('Нет текста для экспорта');
      return;
    }
    downloadTextFile(buildExportFilename(''), content);
    showLyricsToast(
      state.lyrics.mode === 'synced'
        ? 'Оригинал (.lrc) скачан'
        : 'Текст (.lrc) скачан без таймкодов'
    );
  }

  function handleExportTranslatedLrc() {
    if (state.lyrics.status !== 'loaded' || (state.lyrics.mode !== 'synced' && state.lyrics.mode !== 'plain')) {
      showLyricsToast('Текст ещё не загружен');
      return;
    }

    const triggerDownload = () => {
      const content = buildLrcExportText({ translated: true });
      if (!content) {
        showLyricsToast('Не удалось сформировать перевод (.lrc)');
        return;
      }
      const langTag = state.lyrics.translation?.targetLang
        ? ` [${state.lyrics.translation.targetLang.toUpperCase()}]`
        : '';
      downloadTextFile(buildExportFilename(langTag), content);
      showLyricsToast('Перевод (.lrc) скачан');
    };

    if (hasValidTranslationForCurrentLang()) {
      triggerDownload();
      return;
    }

    const requestTrackKey = state.trackKey;
    const requestLang =
      state.translationLang === 'ru' || state.translationLang === 'en'
        ? state.translationLang
        : 'auto';
    showLyricsToast('Подготавливаем перевод для экспорта...');

    chrome.runtime.sendMessage(
      {
        type: 'TRANSLATE_LYRICS',
        payload: {
          mode: state.lyrics.mode,
          rawLines: state.lyrics.rawLines,
          lrcText: state.lyrics.meta?.syncedLyrics || '',
          plainText: state.lyrics.plainText,
          targetLang: requestLang,
          meta: {
            artistName: state.track.artist,
            primaryArtist: state.lyrics.searchMeta?.primaryArtist,
            publisherArtist: state.lyrics.scPublisherArtist,
            featArtists: state.lyrics.searchMeta?.featArtists,
            trackName: state.track.title
          },
          cacheOnly: false
        }
      },
      (res) => {
        if (state.trackKey !== requestTrackKey) return;
        if (chrome.runtime.lastError || !res || !res.ok) {
          showLyricsToast(res?.error || 'Не удалось перевести текст для экспорта');
          return;
        }
        state.lyrics.translation = res;
        state.lyrics.translationError = '';
        triggerDownload();
      }
    );
  }

  function syncTranslationForCurrentTrack() {
    if (!state.translationEnabled) return;
    if (state.lyrics.status !== 'loaded') return;
    if (state.lyrics.mode !== 'synced' && state.lyrics.mode !== 'plain') return;
    requestTranslationForCurrentLyrics({
      cacheOnly: !state.translationActive,
      activateOnSuccess: false,
      silent: true
    });
  }

  function requestTranslationForCurrentLyrics({
    cacheOnly = false,
    activateOnSuccess = false,
    silent = false
  } = {}) {
    if (state.lyrics.status !== 'loaded' || (state.lyrics.mode !== 'synced' && state.lyrics.mode !== 'plain')) {
      return;
    }

    const requestTrackKey = state.trackKey;
    const requestLang =
      state.translationLang === 'ru' || state.translationLang === 'en'
        ? state.translationLang
        : 'auto';
    const seq = ++translationSeq;

    if (!cacheOnly) {
      state.lyrics.translationLoading = true;
      state.lyrics.translationError = '';
      renderTranslateButtonUI();
    }

    const payload = {
      mode: state.lyrics.mode,
      rawLines: state.lyrics.rawLines,
      lrcText: state.lyrics.meta?.syncedLyrics || '',
      plainText: state.lyrics.plainText,
      targetLang: requestLang,
      meta: {
        artistName: state.track.artist,
        primaryArtist: state.lyrics.searchMeta?.primaryArtist,
        publisherArtist: state.lyrics.scPublisherArtist,
        featArtists: state.lyrics.searchMeta?.featArtists,
        trackName: state.track.title
      },
      cacheOnly
    };

    chrome.runtime.sendMessage({ type: 'TRANSLATE_LYRICS', payload }, (res) => {
      if (state.trackKey !== requestTrackKey || seq !== translationSeq || state.translationLang !== requestLang) {
        return;
      }
      state.lyrics.translationLoading = false;

      if (chrome.runtime.lastError || !res || !res.ok) {
        const errText = chrome.runtime.lastError?.message || res?.error || 'Не удалось выполнить перевод';
        state.lyrics.translationError = errText;
        renderTranslateButtonUI();
        if (!silent && !cacheOnly) {
          showLyricsToast(errText);
        }
        return;
      }

      if (res.cacheMiss) {
        renderTranslateButtonUI();
        return;
      }

      state.lyrics.translation = res;
      state.lyrics.translationError = '';
      if (activateOnSuccess) {
        state.translationActive = true;
        chrome.storage?.local?.set({ scLyricsTranslateActive: true });
      }
      refreshDisplayedLyricsContent();
    });
  }

  function onTranslateButtonClick() {
    if (state.lyrics.status === 'idle' || state.lyrics.status === 'not_found' || state.lyrics.status === 'error') {
      showLyricsToast('Текст ещё не загружен');
      return;
    }
    if (state.lyrics.status === 'loading') {
      showLyricsToast('Дождитесь окончания загрузки текста');
      return;
    }
    if (state.lyrics.mode === 'instrumental') {
      showLyricsToast('У инструментального трека нет текста для перевода');
      return;
    }
    if (!state.translationEnabled) {
      showLyricsToast('Функция перевода выключена в настройках', 'Настройки', () => {
        if (!state.settingsOpen) {
          els.settingsBtn?.click();
        }
      });
      return;
    }
    if (state.lyrics.translationLoading) {
      return;
    }

    if (state.translationActive) {
      state.translationActive = false;
      chrome.storage?.local?.set({ scLyricsTranslateActive: false });
      refreshDisplayedLyricsContent();
      return;
    }

    if (hasValidTranslationForCurrentLang()) {
      state.translationActive = true;
      chrome.storage?.local?.set({ scLyricsTranslateActive: true });
      refreshDisplayedLyricsContent();
      return;
    }

    requestTranslationForCurrentLyrics({ cacheOnly: false, activateOnSuccess: true, silent: false });
  }

  function hasWordKaraokeActive() {
    if (!state.karaokeEnabled || state.lyrics.mode !== 'synced' || !Array.isArray(state.lyrics.lines) || state.lyrics.lines.length === 0) {
      return false;
    }
    const showFullTrans = Boolean(
      state.translationEnabled &&
      state.translationActive &&
      state.translationMode === 'full' &&
      hasValidTranslationForCurrentLang()
    );
    if (showFullTrans) return false;
    return state.lyrics.lines.some((l) => Array.isArray(l?.words) && l.words.length > 0);
  }

  function stopKaraokeRaf() {
    if (karaokeRafId != null) {
      cancelAnimationFrame(karaokeRafId);
      karaokeRafId = null;
    }
  }

  function ensureKaraokeRaf() {
    const shouldRun = Boolean(
      state.isOpen &&
      state.track.isPlaying &&
      hasWordKaraokeActive()
    );
    if (!shouldRun) {
      stopKaraokeRaf();
      return;
    }
    if (karaokeRafId != null) return;
    const step = () => {
      karaokeRafId = null;
      if (!state.isOpen || !state.track.isPlaying || !hasWordKaraokeActive()) return;
      updateActiveLyricLine(false);
      karaokeRafId = requestAnimationFrame(step);
    };
    karaokeRafId = requestAnimationFrame(step);
  }

  function updateKaraokeWordProgress(lineEl, lineObj, nowSec) {
    if (!state.karaokeEnabled || !lineEl || !lineObj || !Array.isArray(lineObj.words) || lineObj.words.length === 0) return;
    const wordEls = lineEl.querySelectorAll('.lyric-word');
    if (wordEls.length === 0) return;
    for (let i = 0; i < wordEls.length; i++) {
      const span = wordEls[i];
      const w = lineObj.words[i];
      if (!w) continue;
      const done = nowSec >= w.startSec;
      if (span.classList.contains('is-word-done') !== done) {
        span.classList.toggle('is-word-done', done);
      }
    }
  }

  function stopLyricsScrollRaf() {
    if (lyricsScrollRafId != null) {
      cancelAnimationFrame(lyricsScrollRafId);
      lyricsScrollRafId = null;
    }
  }

  function smoothScrollLyricsToLine(lineEl, instant = false) {
    const container = els.lyricsScroll;
    if (!container || !lineEl) return;
    const maxScroll = Math.max(0, container.scrollHeight - container.clientHeight);
    const rawTarget = lineEl.offsetTop + lineEl.offsetHeight / 2 - container.clientHeight / 2;
    const targetTop = Math.max(0, Math.min(maxScroll, rawTarget));

    if (instant || Math.abs(targetTop - container.scrollTop) < 1) {
      stopLyricsScrollRaf();
      container.scrollTop = targetTop;
      return;
    }

    stopLyricsScrollRaf();
    const startTop = container.scrollTop;
    const delta = targetTop - startTop;
    const durationMs = 300;
    const startTime = performance.now();

    const step = (now) => {
      if (!state.isOpen || state.userScrolledRecently || !state.autoScroll) {
        lyricsScrollRafId = null;
        return;
      }
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      container.scrollTop = startTop + delta * eased;
      if (t < 1) {
        lyricsScrollRafId = requestAnimationFrame(step);
      } else {
        lyricsScrollRafId = null;
      }
    };

    lyricsScrollRafId = requestAnimationFrame(step);
  }

  function updateActiveLyricLine(forceScroll = false) {
    if (state.lyrics.mode !== 'synced' || state.lyrics.lines.length === 0) return;

    const current = state.track.isPlaying ? getInterpolatedCurrentTime() : state.track.currentTime;
    const lines = state.lyrics.lines;
    let newIndex = -1;

    for (let i = 0; i < lines.length; i++) {
      if (lines[i].time <= current) {
        newIndex = i;
      } else {
        break;
      }
    }

    if (!shadowRoot || !els.lyricsScroll) return;
    els.lyricsScroll.classList.toggle('is-paused', !state.track.isPlaying);

    const lineEls = shadowRoot.querySelectorAll('.lyric-line');

    if (newIndex !== state.lyrics.activeIndex || forceScroll) {
      state.lyrics.activeIndex = newIndex;

      lineEls.forEach((el, idx) => {
        const isActive = idx === newIndex;
        const isPast = newIndex >= 0 && idx < newIndex;
        el.classList.toggle('is-active', isActive);
        el.classList.toggle('is-past', isPast);
        if (!isActive) {
          el.classList.remove('has-countdown');
          const words = el.querySelectorAll('.lyric-word');
          for (let wIdx = 0; wIdx < words.length; wIdx++) {
            words[wIdx].classList.toggle('is-word-done', isPast);
          }
        }
      });

      if (state.autoScroll && !state.userScrolledRecently && newIndex >= 0 && lineEls[newIndex]) {
        smoothScrollLyricsToLine(lineEls[newIndex], forceScroll);
      }
    }

    if (newIndex >= 0 && lineEls[newIndex]) {
      const curLine = lines[newIndex];
      const curEl = lineEls[newIndex];
      if (!curLine.text) {
        let nextVocal = null;
        for (let j = newIndex + 1; j < lines.length; j++) {
          if (lines[j].text && lines[j].text.trim().length > 0) {
            nextVocal = lines[j];
            break;
          }
        }
        const remaining = nextVocal ? nextVocal.time - current : -1;
        const gapDuration = nextVocal ? nextVocal.time - curLine.time : 0;

        if (nextVocal && gapDuration >= 2.5 && remaining > 0.02 && remaining <= 5.0) {
          const secInt = Math.max(1, Math.min(5, Math.ceil(remaining)));
          const numEl = curEl.querySelector('.gap-count-num');
          const fillEl = curEl.querySelector('.gap-countdown-fill');
          curEl.classList.add('has-countdown');
          if (numEl && numEl.textContent !== String(secInt)) {
            numEl.textContent = String(secInt);
            numEl.classList.remove('is-tick');
            void numEl.offsetWidth;
            numEl.classList.add('is-tick');
          }
          if (fillEl) {
            const ratio = Math.max(0, Math.min(1, remaining / 5.0));
            fillEl.style.transform = `scaleX(${ratio.toFixed(3)})`;
          }
        } else {
          curEl.classList.remove('has-countdown');
        }
      } else {
        updateKaraokeWordProgress(curEl, curLine, current);
      }
    }
  }

function getModalStyles() {
    return `
      :host {
        all: initial;
        font-family: 'Google Sans', 'Roboto', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      }

      .md3-root {
        font-family: var(--sl-font-family, 'Google Sans', 'Roboto', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif);
        --md-sys-color-surface: #141218;
        --md-sys-color-surface-container-low: #1D1B20;
        --md-sys-color-surface-container: #211F26;
        --md-sys-color-surface-container-high: #2B2930;
        --md-sys-color-surface-container-highest: #36343B;
        --md-sys-color-on-surface: #E6E0E9;
        --md-sys-color-on-surface-variant: #CAC4D0;
        --md-sys-color-outline: #938F99;
        --md-sys-color-outline-variant: #49454F;
        --md-sys-color-primary: #D0BCFF;
        --md-sys-color-on-primary: #381E72;
        --md-sys-color-primary-container: #4F378B;
        --md-sys-color-on-primary-container: #EADDFF;
        --md-sys-color-secondary-container: #4A4458;
        --md-sys-color-on-secondary-container: #E8DEF8;
        --md-sys-color-tertiary-container: #633B48;
        --md-sys-color-on-tertiary-container: #FFD8E4;
        --md-sys-color-scrim: rgba(0, 0, 0, 0.64);
        --md-shadow: 0 24px 48px rgba(0, 0, 0, 0.55), 0 8px 16px rgba(0, 0, 0, 0.35);
      }

      .md3-root.theme-light {
        --md-sys-color-surface: #FEF7FF;
        --md-sys-color-surface-container-low: #F7F2FA;
        --md-sys-color-surface-container: #F3EDF7;
        --md-sys-color-surface-container-high: #ECE6F0;
        --md-sys-color-surface-container-highest: #E6E0E9;
        --md-sys-color-on-surface: #1D1B20;
        --md-sys-color-on-surface-variant: #49454F;
        --md-sys-color-outline: #79747E;
        --md-sys-color-outline-variant: #CAC4D0;
        --md-sys-color-primary: #6750A4;
        --md-sys-color-on-primary: #FFFFFF;
        --md-sys-color-primary-container: #EADDFF;
        --md-sys-color-on-primary-container: #21005D;
        --md-sys-color-secondary-container: #E8DEF8;
        --md-sys-color-on-secondary-container: #1D192B;
        --md-sys-color-tertiary-container: #FFD8E4;
        --md-sys-color-on-tertiary-container: #31111D;
        --md-sys-color-scrim: rgba(29, 27, 32, 0.45);
        --md-shadow: 0 24px 48px rgba(0, 0, 0, 0.22), 0 8px 16px rgba(0, 0, 0, 0.12);
      }

      * {
        box-sizing: border-box;
      }

      .md3-scrim {
        position: fixed;
        inset: 0;
        z-index: 2147483647;
        background: var(--md-sys-color-scrim);
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 24px;
        opacity: 0;
        pointer-events: none;
        transition: opacity 240ms cubic-bezier(0.2, 0, 0, 1);
      }

      .md3-scrim.is-open {
        opacity: 1;
        pointer-events: auto;
      }

      .md3-dialog {
        position: relative;
        width: min(1140px, 94vw);
        height: min(770px, 88vh);
        background: var(--md-sys-color-surface);
        color: var(--md-sys-color-on-surface);
        border-radius: 28px;
        border: 1px solid var(--md-sys-color-outline-variant);
        box-shadow: var(--md-shadow);
        display: flex;
        flex-direction: column;
        overflow: hidden;
        transform: scale(0.95) translateY(12px);
        transition: transform 280ms cubic-bezier(0.2, 0, 0, 1);
      }

      .md3-scrim.is-open .md3-dialog {
        transform: scale(1) translateY(0);
      }

      .sl-custom-bg-layer {
        position: absolute;
        inset: 0;
        z-index: 0;
        pointer-events: none;
        background-repeat: no-repeat;
        background-position: 50% 50%;
        background-size: cover;
        opacity: 0;
        transition: opacity 160ms ease;
      }

      .md3-body {
        flex: 1;
        min-height: 0;
        display: grid;
        grid-template-columns: 320px 0px 1fr;
        position: relative;
        z-index: 1;
        transition: grid-template-columns 340ms cubic-bezier(0.2, 0, 0, 1);
      }

      .md3-root.has-custom-bg .lyrics-pane {
        background: color-mix(in srgb, var(--md-sys-color-surface) 74%, transparent);
      }

      .md3-root.has-custom-bg .queue-pane {
        background: color-mix(in srgb, var(--md-sys-color-surface-container-low) 80%, transparent);
      }

      .md3-root.has-custom-bg .bottom-panel {
        background: color-mix(in srgb, var(--md-sys-color-surface-container) 84%, transparent);
        backdrop-filter: blur(12px);
      }

      .queue-pane {
        background: var(--md-sys-color-surface-container-low);
        border-right: 1px solid var(--md-sys-color-outline-variant);
        display: flex;
        flex-direction: column;
        min-height: 0;
        min-width: 0;
        overflow: hidden;
        transition: opacity 180ms ease;
      }

      .md3-dialog.is-focus-mode .md3-body {
        grid-template-columns: 0px 0px 1fr;
      }

      .md3-dialog.is-focus-mode .queue-pane {
        opacity: 0;
        border-right-color: transparent;
        pointer-events: none;
      }

      .pane-actions {
        display: inline-flex;
        align-items: center;
        gap: 2px;
        flex-shrink: 0;
      }

      .queue-expand-btn {
        display: none;
        flex-shrink: 0;
      }

      .md3-dialog.is-focus-mode .queue-expand-btn {
        display: inline-flex;
      }

      .pane-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 18px 20px 14px;
        gap: 10px;
        flex-shrink: 0;
      }

      .pane-title-group {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
      }

      .pane-title {
        font-size: 16px;
        font-weight: 600;
        letter-spacing: 0.1px;
        margin: 0;
        color: var(--md-sys-color-on-surface);
      }

      .md3-badge {
        font-size: 12px;
        font-weight: 500;
        padding: 2px 9px;
        border-radius: 9999px;
        background: var(--md-sys-color-secondary-container);
        color: var(--md-sys-color-on-secondary-container);
        white-space: nowrap;
      }

      .queue-list {
        flex: 1;
        overflow-y: auto;
        overscroll-behavior: contain;
        padding: 4px 12px 16px;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }

      .queue-section-label {
        font-size: 11px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        color: var(--md-sys-color-on-surface-variant);
        padding: 8px 10px 4px;
        opacity: 0.85;
      }

      .queue-history-toggle {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 6px 12px;
        margin: 2px 0 4px;
        border-radius: 9999px;
        border: 1px solid var(--md-sys-color-outline-variant);
        background: var(--md-sys-color-surface-container);
        color: var(--md-sys-color-on-surface-variant);
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
        width: 100%;
        transition: background-color 160ms ease;
      }

      .queue-history-toggle:hover {
        background: var(--md-sys-color-surface-container-high);
      }

      .queue-item.is-history {
        opacity: 0.62;
      }

      .queue-item.is-history:hover {
        opacity: 0.95;
      }

      .queue-item {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 8px 10px;
        border-radius: 16px;
        cursor: pointer;
        border: none;
        background: transparent;
        color: inherit;
        text-align: left;
        width: 100%;
        transition: background-color 160ms ease;
      }

      .queue-item:hover {
        background: var(--md-sys-color-surface-container-high);
      }

      .queue-item.is-active {
        background: var(--md-sys-color-primary-container);
        color: var(--md-sys-color-on-primary-container);
      }

      .queue-art-box {
        width: 44px;
        height: 44px;
        border-radius: 10px;
        background: var(--md-sys-color-surface-container-highest);
        color: var(--md-sys-color-on-surface-variant);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        position: relative;
        overflow: hidden;
      }

      .queue-art-box svg {
        width: 20px;
        height: 20px;
        fill: currentColor;
        opacity: 0.7;
      }

      .queue-art {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
      }

      .queue-meta {
        min-width: 0;
        flex: 1;
      }

      .queue-track {
        font-size: 14px;
        font-weight: 500;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .queue-artist {
        font-size: 12px;
        color: var(--md-sys-color-on-surface-variant);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        margin-top: 2px;
      }

      .queue-item.is-active .queue-artist {
        color: var(--md-sys-color-on-primary-container);
        opacity: 0.85;
      }

      .queue-empty {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        padding: 24px;
        color: var(--md-sys-color-on-surface-variant);
        gap: 10px;
        font-size: 13px;
        line-height: 1.5;
      }

      .queue-empty svg {
        width: 36px;
        height: 36px;
        fill: var(--md-sys-color-outline);
      }

      .lyrics-pane {
        background: var(--md-sys-color-surface);
        display: flex;
        flex-direction: column;
        min-height: 0;
        position: relative;
      }

      .lyrics-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 16px 24px 12px;
        gap: 12px;
        border-bottom: 1px solid var(--md-sys-color-outline-variant);
        flex-shrink: 0;
        flex-wrap: wrap;
      }

      .lyrics-track-info {
        min-width: 0;
        flex: 1;
      }

      .lyrics-track-title {
        font-size: 18px;
        font-weight: 600;
        margin: 0;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .lyrics-track-sub {
        font-size: 13px;
        color: var(--md-sys-color-on-surface-variant);
        margin-top: 3px;
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }

      .lyrics-actions {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-shrink: 0;
        flex-wrap: wrap;
      }

      .md3-chip {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        height: 32px;
        padding: 0 12px;
        border-radius: 9999px;
        border: 1px solid var(--md-sys-color-outline-variant);
        background: var(--md-sys-color-surface-container);
        color: var(--md-sys-color-on-surface-variant);
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
        transition: background-color 160ms ease, color 160ms ease, border-color 160ms ease;
      }

      .md3-chip:hover {
        background: var(--md-sys-color-surface-container-high);
      }

      .md3-chip.is-active {
        background: var(--md-sys-color-secondary-container);
        color: var(--md-sys-color-on-secondary-container);
        border-color: transparent;
      }

      .md3-chip.is-warping {
        background: var(--md-sys-color-tertiary-container);
        color: var(--md-sys-color-on-tertiary-container);
        border-color: transparent;
      }

      .md3-chip svg {
        width: 16px;
        height: 16px;
        fill: currentColor;
      }

      .md3-chip.is-disabled {
        opacity: 0.52;
      }

      .lyrics-actions-wrap {
        position: relative;
        display: inline-flex;
      }

      .lyrics-actions-popover {
        position: absolute;
        top: calc(100% + 6px);
        right: 0;
        min-width: 240px;
        background: var(--md-sys-color-surface-container-high);
        color: var(--md-sys-color-on-surface);
        border: 1px solid var(--md-sys-color-outline-variant);
        border-radius: 16px;
        box-shadow: var(--md-shadow);
        padding: 6px;
        z-index: 35;
        display: flex;
        flex-direction: column;
        gap: 2px;
        opacity: 0;
        transform: translateY(-4px) scale(0.97);
        transform-origin: top right;
        pointer-events: none;
        transition: opacity 150ms cubic-bezier(0.2, 0, 0, 1),
                    transform 160ms cubic-bezier(0.2, 0, 0, 1);
      }

      .lyrics-actions-popover.is-open {
        opacity: 1;
        transform: translateY(0) scale(1);
        pointer-events: auto;
      }

      .lyrics-actions-header {
        font-size: 11px;
        font-weight: 600;
        color: var(--md-sys-color-on-surface-variant);
        padding: 6px 10px 4px;
        letter-spacing: 0.3px;
      }

      .lyrics-action-item {
        width: 100%;
        border: none;
        background: transparent;
        color: var(--md-sys-color-on-surface);
        border-radius: 11px;
        padding: 8px 10px;
        display: flex;
        align-items: center;
        gap: 10px;
        font-size: 13px;
        font-weight: 500;
        cursor: pointer;
        text-align: left;
        transition: background-color 140ms ease;
      }

      .lyrics-action-item:hover {
        background: color-mix(in srgb, var(--md-sys-color-on-surface) 8%, transparent);
      }

      .lyrics-action-item svg {
        width: 17px;
        height: 17px;
        fill: var(--md-sys-color-on-surface-variant);
        flex-shrink: 0;
      }

      .ac-mini-btn {
        height: 24px;
        padding: 0 9px;
        border-radius: 9999px;
        border: 1px solid var(--md-sys-color-outline-variant);
        background: var(--md-sys-color-surface-container);
        color: var(--md-sys-color-on-surface);
        font-size: 11px;
        font-weight: 500;
        cursor: pointer;
      }

      .ac-mini-btn:hover {
        background: var(--md-sys-color-surface-container-high);
      }

      .diagnostics-drawer {
        display: none;
        padding: 14px 24px 16px;
        background: var(--md-sys-color-surface-container-low);
        border-bottom: 1px solid var(--md-sys-color-outline-variant);
        flex-direction: column;
        gap: 10px;
        max-height: 290px;
        overflow-y: auto;
        overscroll-behavior: contain;
        flex-shrink: 0;
      }

      .diagnostics-drawer.is-open {
        display: flex;
      }

      .diag-top-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }

      .diag-title {
        font-size: 13px;
        font-weight: 600;
        color: var(--md-sys-color-on-surface);
      }

      .diag-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(185px, 1fr));
        gap: 8px;
      }

      .diag-card {
        background: var(--md-sys-color-surface-container);
        border: 1px solid var(--md-sys-color-outline-variant);
        border-radius: 14px;
        padding: 8px 11px;
      }

      .diag-label {
        font-size: 10px;
        text-transform: uppercase;
        letter-spacing: 0.4px;
        color: var(--md-sys-color-on-surface-variant);
        margin-bottom: 3px;
      }

      .diag-val {
        font-size: 12px;
        font-weight: 600;
        color: var(--md-sys-color-on-surface);
        word-break: break-word;
      }

      .diag-segments {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }

      .diag-seg-chip {
        font-size: 11px;
        padding: 3px 9px;
        border-radius: 9999px;
        background: var(--md-sys-color-surface-container-high);
        color: var(--md-sys-color-on-surface-variant);
        border: 1px solid var(--md-sys-color-outline-variant);
      }

      .diag-logs {
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 11px;
        line-height: 1.45;
        background: var(--md-sys-color-surface);
        border: 1px solid var(--md-sys-color-outline-variant);
        border-radius: 12px;
        padding: 8px 10px;
        color: var(--md-sys-color-on-surface-variant);
        max-height: 110px;
        overflow-y: auto;
        white-space: pre-wrap;
      }

      .lyrics-search-bar {
        display: none;
        padding: 14px 20px 12px;
        background: var(--md-sys-color-surface-container-low);
        border-bottom: 1px solid var(--md-sys-color-outline-variant);
        gap: 10px;
        flex-direction: column;
        flex-shrink: 0;
      }

      .lyrics-search-bar.is-open {
        display: flex;
      }

      .search-input-row {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .md3-search-field {
        flex: 1;
        min-width: 0;
        height: 44px;
        padding: 0 6px 0 14px;
        border-radius: 28px;
        border: 1px solid transparent;
        background: var(--md-sys-color-surface-container-high);
        display: flex;
        align-items: center;
        gap: 8px;
        transition: background-color 160ms ease, border-color 160ms ease, box-shadow 160ms ease;
      }

      .md3-search-field:focus-within {
        background: var(--md-sys-color-surface-container-highest);
        border-color: var(--md-sys-color-primary);
        box-shadow: 0 0 0 1px rgba(208, 188, 255, 0.25);
      }

      .md3-search-leading {
        width: 18px;
        height: 18px;
        flex-shrink: 0;
        color: var(--md-sys-color-on-surface-variant);
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }

      .md3-search-leading svg {
        width: 18px;
        height: 18px;
        fill: currentColor;
      }

      .md3-input {
        flex: 1;
        min-width: 0;
        height: 100%;
        padding: 0;
        border: none;
        background: transparent;
        color: var(--md-sys-color-on-surface);
        font-size: 14px;
        outline: none;
      }

      .md3-input::placeholder {
        color: var(--md-sys-color-on-surface-variant);
        opacity: 0.78;
      }

      .md3-search-icon-btn {
        width: 32px;
        height: 32px;
        border-radius: 50%;
        border: none;
        background: transparent;
        color: var(--md-sys-color-on-surface-variant);
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        transition: background-color 140ms ease, color 140ms ease;
      }

      .md3-search-icon-btn:hover {
        background: var(--md-sys-color-surface-container-highest);
        color: var(--md-sys-color-on-surface);
      }

      .md3-search-clear-btn {
        display: none;
      }

      .md3-search-clear-btn.is-visible {
        display: inline-flex;
      }

      .md3-search-help-btn {
        background: var(--md-sys-color-secondary-container);
        color: var(--md-sys-color-on-secondary-container);
      }

      .md3-search-help-btn:hover {
        filter: brightness(1.08);
        background: var(--md-sys-color-secondary-container);
      }

      .md3-filled-btn {
        height: 44px;
        padding: 0 20px;
        border-radius: 28px;
        border: none;
        background: var(--md-sys-color-primary);
        color: var(--md-sys-color-on-primary);
        font-size: 14px;
        font-weight: 600;
        cursor: pointer;
        flex-shrink: 0;
        transition: filter 140ms ease, transform 100ms ease;
      }

      .md3-filled-btn:hover {
        filter: brightness(1.06);
      }

      .md3-filled-btn:active {
        transform: scale(0.98);
      }

      .search-toolbar-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
      }

      .search-source-row {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }

      .search-source-chip {
        height: 30px;
        padding: 0 12px;
        border-radius: 8px;
        border: 1px solid var(--md-sys-color-outline-variant);
        background: transparent;
        color: var(--md-sys-color-on-surface-variant);
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        transition: background-color 140ms ease, color 140ms ease, border-color 140ms ease;
      }

      .search-source-chip:hover {
        background: var(--md-sys-color-surface-container-high);
        color: var(--md-sys-color-on-surface);
      }

      .search-source-chip.is-active {
        background: var(--md-sys-color-secondary-container);
        color: var(--md-sys-color-on-secondary-container);
        border-color: transparent;
        font-weight: 600;
      }

      .search-alt-section {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .search-alt-trigger {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        height: 30px;
        padding: 0 12px;
        border-radius: 8px;
        border: none;
        background: var(--md-sys-color-surface-container-high);
        color: var(--md-sys-color-on-surface);
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
        transition: background-color 160ms ease, color 160ms ease;
      }

      .search-alt-trigger:hover {
        background: var(--md-sys-color-surface-container-highest);
      }

      .search-alt-trigger.is-active {
        background: var(--md-sys-color-primary-container);
        color: var(--md-sys-color-on-primary-container);
      }

      .search-alt-trigger-left {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }

      .search-alt-trigger-left svg {
        width: 15px;
        height: 15px;
        fill: currentColor;
      }

      .search-alt-trigger-hint {
        font-size: 11px;
        opacity: 0.72;
      }

      .search-results-list {
        max-height: 210px;
        overflow-y: auto;
        overscroll-behavior: contain;
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding-right: 2px;
      }

      .search-result-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 10px 14px;
        border-radius: 16px;
        border: 1px solid transparent;
        background: var(--md-sys-color-surface-container);
        color: var(--md-sys-color-on-surface);
        cursor: pointer;
        text-align: left;
        transition: background-color 150ms ease, border-color 150ms ease, transform 100ms ease;
      }

      .search-result-item:hover {
        background: var(--md-sys-color-surface-container-high);
        border-color: var(--md-sys-color-outline-variant);
      }

      .search-result-item:active {
        transform: scale(0.995);
      }

      .search-result-main {
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }

      .search-result-title {
        font-size: 13px;
        font-weight: 600;
        color: var(--md-sys-color-on-surface);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .search-result-sub {
        font-size: 11.5px;
        color: var(--md-sys-color-on-surface-variant);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .search-result-meta {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        flex-shrink: 0;
      }

      .search-type-pill {
        height: 22px;
        padding: 0 9px;
        border-radius: 9999px;
        font-size: 11px;
        font-weight: 600;
        display: inline-flex;
        align-items: center;
        background: var(--md-sys-color-surface-container-highest);
        color: var(--md-sys-color-on-surface-variant);
      }

      .search-type-pill.is-karaoke {
        background: var(--md-sys-color-primary-container);
        color: var(--md-sys-color-on-primary-container);
      }

      .search-type-pill.is-synced {
        background: var(--md-sys-color-secondary-container);
        color: var(--md-sys-color-on-secondary-container);
      }

      .search-type-pill.is-plain {
        background: var(--md-sys-color-surface-container-highest);
        color: var(--md-sys-color-on-surface-variant);
      }

      .search-tut-overlay {
        position: absolute;
        inset: 0;
        z-index: 65;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 20px;
        background: rgba(12, 10, 18, 0.72);
        backdrop-filter: blur(8px);
      }

      .search-tut-overlay.is-open {
        display: flex;
      }

      .search-tut-card {
        width: 100%;
        max-width: 540px;
        max-height: 92%;
        overflow-y: auto;
        border-radius: 28px;
        padding: 24px;
        background: var(--md-sys-color-surface-container-high);
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
        display: flex;
        flex-direction: column;
        gap: 18px;
        color: var(--md-sys-color-on-surface);
      }

      .search-tut-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }

      .search-tut-title-wrap {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }

      .search-tut-heading {
        margin: 0;
        font-size: 18px;
        font-weight: 700;
        letter-spacing: -0.01em;
      }

      .search-tut-sub {
        margin: 0;
        font-size: 12.5px;
        color: var(--md-sys-color-on-surface-variant);
      }

      .search-tut-sec-label {
        font-size: 11.5px;
        font-weight: 600;
        color: var(--md-sys-color-on-surface-variant);
        margin-bottom: 8px;
      }

      .search-tut-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 10px;
      }

      .search-tut-tile {
        padding: 12px;
        border-radius: 18px;
        background: var(--md-sys-color-surface-container);
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      .search-tut-tile.is-karaoke {
        background: linear-gradient(155deg, rgba(103, 80, 164, 0.24), var(--md-sys-color-surface-container));
      }

      .search-tut-preview {
        height: 44px;
        border-radius: 12px;
        background: var(--md-sys-color-surface-container-low);
        padding: 8px 10px;
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 4px;
        font-size: 11px;
        line-height: 1.25;
      }

      .search-tut-karaoke-line {
        font-weight: 700;
        white-space: nowrap;
        overflow: hidden;
      }

      .search-tut-karaoke-line .is-lit {
        color: var(--md-sys-color-primary);
      }

      .search-tut-karaoke-line .is-dim {
        color: var(--md-sys-color-on-surface-variant);
        opacity: 0.55;
      }

      .search-tut-sync-active {
        color: var(--md-sys-color-on-surface);
        font-weight: 600;
      }

      .search-tut-sync-dim {
        color: var(--md-sys-color-on-surface-variant);
        opacity: 0.48;
      }

      .search-tut-plain-line {
        color: var(--md-sys-color-on-surface-variant);
        opacity: 0.85;
      }

      .search-tut-tile-desc {
        font-size: 11.5px;
        line-height: 1.35;
        color: var(--md-sys-color-on-surface-variant);
      }

      .search-tut-tile-desc strong {
        display: block;
        color: var(--md-sys-color-on-surface);
        font-weight: 600;
        margin-bottom: 1px;
      }

      .search-tut-tips {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .search-tut-tip {
        padding: 12px 14px;
        border-radius: 16px;
        background: var(--md-sys-color-surface-container);
        display: flex;
        align-items: flex-start;
        gap: 12px;
        font-size: 12.5px;
        line-height: 1.45;
        color: var(--md-sys-color-on-surface-variant);
      }

      .search-tut-tip strong {
        color: var(--md-sys-color-on-surface);
      }

      .search-tut-bullet {
        width: 24px;
        height: 24px;
        border-radius: 50%;
        flex-shrink: 0;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 12px;
        font-weight: 700;
        background: rgba(168, 218, 181, 0.16);
        color: #a8dab5;
      }

      .search-tut-bullet.is-bad {
        background: rgba(242, 184, 181, 0.16);
        color: #f2b8b5;
      }

      .search-tut-chips {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
        margin-top: 8px;
      }

      .search-tut-ex-chip {
        height: 22px;
        padding: 0 9px;
        border-radius: 8px;
        background: var(--md-sys-color-surface-container-highest);
        color: var(--md-sys-color-on-surface);
        font-size: 11.5px;
        font-weight: 500;
        display: inline-flex;
        align-items: center;
      }

      .search-tut-ex-chip.is-bad {
        background: rgba(242, 184, 181, 0.12);
        color: #f2b8b5;
        text-decoration: line-through;
      }

      .search-tut-footer {
        display: flex;
        justify-content: flex-end;
        padding-top: 2px;
      }

      .alternatives-panel {
        display: none;
        padding: 10px 12px;
        border-radius: 14px;
        background: var(--md-sys-color-surface-container);
        border: 1px solid var(--md-sys-color-outline-variant);
        flex-direction: column;
        gap: 8px;
      }

      .alternatives-panel.is-open {
        display: flex;
      }

      .alt-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }

      .alt-title {
        font-size: 12px;
        font-weight: 600;
        color: var(--md-sys-color-on-surface-variant);
      }

      .alt-close-btn {
        border: none;
        background: transparent;
        color: var(--md-sys-color-on-surface-variant);
        font-size: 16px;
        line-height: 1;
        width: 24px;
        height: 24px;
        border-radius: 50%;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }

      .alt-close-btn:hover {
        background: var(--md-sys-color-surface-container-high);
        color: var(--md-sys-color-on-surface);
      }

      .alt-list {
        display: flex;
        flex-direction: column;
        gap: 5px;
        max-height: 170px;
        overflow-y: auto;
        overscroll-behavior: contain;
      }

      .alt-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 8px 12px;
        border-radius: 12px;
        border: 1px solid var(--md-sys-color-outline-variant);
        background: var(--md-sys-color-surface-container);
        color: var(--md-sys-color-on-surface);
        cursor: pointer;
        text-align: left;
        transition: background-color 160ms ease, border-color 160ms ease;
      }

      .alt-item:hover {
        background: var(--md-sys-color-surface-container-high);
        border-color: var(--md-sys-color-outline);
      }

      .alt-item-main {
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }

      .alt-item-title {
        font-size: 13px;
        font-weight: 600;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .alt-item-sub {
        font-size: 11px;
        color: var(--md-sys-color-on-surface-variant);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .alt-item-meta {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        flex-shrink: 0;
      }

      .alt-empty-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 4px 2px;
        font-size: 12px;
        color: var(--md-sys-color-on-surface-variant);
      }

      .lyrics-scroll {
        flex: 1;
        position: relative;
        overflow-y: auto;
        overflow-x: hidden;
        overscroll-behavior: contain;
        padding: 36px 40px 56px;
        user-select: text;
        -webkit-user-select: text;
        --sl-lyric-size: 24px;
        --sl-trans-size: 15px;
        --sl-roman-size: 13px;
        --sl-plain-size: 18px;
        --sl-plain-trans-size: 14px;
        --sl-plain-roman-size: 12.5px;
      }

      .lyrics-scroll.is-font-small {
        --sl-lyric-size: 19px;
        --sl-trans-size: 13px;
        --sl-roman-size: 11.5px;
        --sl-plain-size: 15px;
        --sl-plain-trans-size: 12.5px;
        --sl-plain-roman-size: 11.5px;
      }

      .lyrics-scroll.is-font-large {
        --sl-lyric-size: 29px;
        --sl-trans-size: 17px;
        --sl-roman-size: 14.5px;
        --sl-plain-size: 21px;
        --sl-plain-trans-size: 15.5px;
        --sl-plain-roman-size: 14px;
      }

      .lyric-line {
        font-size: var(--sl-lyric-size, 24px);
        line-height: 1.5;
        font-weight: 600;
        color: var(--sl-lyric-idle-color, var(--md-sys-color-on-surface-variant));
        opacity: 0.45;
        padding: 10px 14px;
        margin: 2px -14px;
        border-radius: 16px;
        overflow-wrap: break-word;
        cursor: pointer;
        user-select: text;
        -webkit-user-select: text;
        transition: opacity 220ms ease, transform 220ms cubic-bezier(0.2, 0, 0, 1), color 220ms ease, background-color 160ms ease;
        transform-origin: left center;
      }

      .lyric-line:hover {
        opacity: 0.85;
        background: var(--md-sys-color-surface-container-low);
      }

      .lyric-line.is-past {
        opacity: 0.35;
      }

      .lyric-line.is-active {
        opacity: 1;
        color: var(--sl-lyric-active-color, var(--md-sys-color-primary));
        transform: scale(1.03);
      }

      .lyric-orig {
        display: block;
      }

      .lyric-word {
        display: inline;
        color: inherit;
        transition: color 130ms ease;
      }

      .lyric-line.is-active .lyric-word {
        color: color-mix(in srgb, var(--md-sys-color-on-surface) 42%, transparent);
      }

      .lyric-line.is-active .lyric-word.is-word-done {
        color: var(--sl-lyric-active-color, var(--md-sys-color-primary));
      }

      .lyric-roman {
        display: block;
        font-size: var(--sl-roman-size, 13px);
        line-height: 1.32;
        font-weight: 400;
        color: var(--md-sys-color-on-surface-variant);
        opacity: 0.72;
        margin-top: 2px;
        letter-spacing: 0.01em;
      }

      .lyric-line.is-active .lyric-roman {
        opacity: 0.88;
      }

      .lyric-trans {
        display: block;
        font-size: var(--sl-trans-size, 15px);
        line-height: 1.38;
        font-weight: 400;
        color: var(--md-sys-color-on-surface-variant);
        opacity: 0.78;
        margin-top: 3px;
      }

      .lyric-line.is-active .lyric-trans {
        opacity: 0.92;
      }

      .lyrics-plain-lines {
        display: flex;
        flex-direction: column;
        gap: 6px;
        max-width: 68ch;
        user-select: text;
        -webkit-user-select: text;
        cursor: text;
      }

      .lyrics-plain-pair {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }

      .lyrics-plain-orig {
        font-size: var(--sl-plain-size, 18px);
        line-height: 1.55;
        font-weight: 400;
        color: var(--md-sys-color-on-surface);
      }

      .lyrics-plain-roman {
        font-size: var(--sl-plain-roman-size, 12.5px);
        line-height: 1.35;
        font-weight: 400;
        color: var(--md-sys-color-on-surface-variant);
        opacity: 0.72;
      }

      .lyrics-plain-trans {
        font-size: var(--sl-plain-trans-size, 14px);
        line-height: 1.4;
        font-weight: 400;
        color: var(--md-sys-color-on-surface-variant);
        opacity: 0.8;
      }

      .lyrics-plain-blank {
        height: 10px;
      }

      .lyric-line.is-empty-beat {
        display: flex;
        width: fit-content;
        align-items: center;
        gap: 14px;
        min-height: 46px;
        padding: 10px 16px;
        user-select: none;
        -webkit-user-select: none;
      }

      .gap-dots {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        height: 24px;
      }

      .gap-dot {
        width: 9px;
        height: 9px;
        border-radius: 50%;
        background: currentColor;
        opacity: 0.55;
        transform: translateY(0);
        will-change: transform, opacity;
      }

      .lyric-line.is-empty-beat.is-active .gap-dot {
        animation: scDotWave 1.35s cubic-bezier(0.4, 0, 0.2, 1) infinite;
      }

      .lyric-line.is-empty-beat.is-active .gap-dot:nth-child(2) {
        animation-delay: 0.20s;
      }

      .lyric-line.is-empty-beat.is-active .gap-dot:nth-child(3) {
        animation-delay: 0.40s;
      }

      .lyrics-scroll.is-paused .lyric-line.is-empty-beat.is-active .gap-dot {
        animation-play-state: paused;
      }

      @keyframes scDotWave {
        0%, 100% {
          transform: translateY(0px) scale(0.95);
          opacity: 0.45;
        }
        45% {
          transform: translateY(-7px) scale(1.15);
          opacity: 1;
        }
      }

      .gap-countdown {
        display: inline-flex;
        align-items: center;
        gap: 9px;
        max-width: 0;
        overflow: hidden;
        opacity: 0;
        transform: translateX(-6px);
        pointer-events: none;
        transition: max-width 280ms cubic-bezier(0.2, 0, 0, 1),
                    opacity 240ms cubic-bezier(0.2, 0, 0, 1),
                    transform 280ms cubic-bezier(0.2, 0, 0, 1);
      }

      .lyric-line.is-empty-beat.is-active.has-countdown .gap-countdown {
        max-width: 96px;
        opacity: 1;
        transform: translateX(0);
      }

      .gap-countdown-track {
        position: relative;
        width: 48px;
        height: 3px;
        border-radius: 9999px;
        background: color-mix(in srgb, var(--md-sys-color-primary) 20%, transparent);
        overflow: hidden;
      }

      .gap-countdown-fill {
        width: 100%;
        height: 100%;
        border-radius: 9999px;
        background: var(--md-sys-color-primary);
        transform-origin: left center;
        transform: scaleX(1);
        transition: transform 200ms linear;
        will-change: transform;
      }

      .gap-count-num {
        min-width: 10px;
        font-size: 13px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        letter-spacing: -0.01em;
        color: var(--md-sys-color-primary);
        opacity: 0.92;
      }

      .gap-count-num.is-tick {
        animation: scCountFade 260ms cubic-bezier(0.2, 0, 0, 1);
      }

      @keyframes scCountFade {
        0% { opacity: 0.45; transform: translateY(2px); }
        100% { opacity: 0.92; transform: translateY(0); }
      }

      .lyrics-plain {
        font-size: var(--sl-plain-size, 18px);
        line-height: 1.75;
        font-weight: 400;
        white-space: pre-wrap;
        color: var(--md-sys-color-on-surface);
        max-width: 68ch;
        user-select: text;
        -webkit-user-select: text;
        cursor: text;
      }

      .lyrics-state {
        height: 100%;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        color: var(--md-sys-color-on-surface-variant);
        gap: 14px;
        padding: 32px;
      }

      .lyrics-state-title {
        font-size: 18px;
        font-weight: 600;
        color: var(--md-sys-color-on-surface);
      }

      .lyrics-state-sub {
        font-size: 14px;
        max-width: 380px;
        line-height: 1.5;
      }

      .md3-linear-loader {
        position: relative;
        width: 168px;
        height: 4px;
        border-radius: 9999px;
        background: color-mix(in srgb, var(--md-sys-color-primary) 18%, transparent);
        overflow: hidden;
      }

      .md3-linear-loader.is-compact {
        width: 100%;
        height: 3px;
      }

      .md3-linear-bar {
        position: absolute;
        top: 0;
        bottom: 0;
        left: 0;
        border-radius: 9999px;
        background: var(--md-sys-color-primary);
        will-change: left, right;
      }

      .md3-linear-bar.is-primary {
        animation: md3Indeterminate1 2.1s cubic-bezier(0.65, 0.815, 0.735, 0.395) infinite;
      }

      .md3-linear-bar.is-secondary {
        animation: md3Indeterminate2 2.1s cubic-bezier(0.165, 0.84, 0.44, 1) 1.15s infinite;
      }

      @keyframes md3Indeterminate1 {
        0% { left: -35%; right: 100%; }
        60% { left: 100%; right: -90%; }
        100% { left: 100%; right: -90%; }
      }

      @keyframes md3Indeterminate2 {
        0% { left: -200%; right: 100%; }
        60% { left: 107%; right: -8%; }
        100% { left: 107%; right: -8%; }
      }

      .bottom-panel {
        position: relative;
        background: var(--md-sys-color-surface-container-high);
        border-top: 1px solid var(--md-sys-color-outline-variant);
        padding: 12px 24px;
        display: grid;
        grid-template-columns: 1fr auto 1fr;
        align-items: center;
        gap: 20px;
        flex-shrink: 0;
      }

      .bp-track {
        display: flex;
        align-items: center;
        gap: 14px;
        min-width: 0;
      }

      @keyframes sl-vinyl-spin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
      }

      .bp-art-wrap {
        position: relative;
        display: flex;
        align-items: center;
        flex-shrink: 0;
        margin-right: 16px;
        transition: margin-right 180ms ease;
      }

      .bp-vinyl-disc {
        position: absolute;
        right: -18px;
        width: 44px;
        height: 44px;
        z-index: 0;
        pointer-events: none;
        display: block;
      }

      .bp-vinyl-disc.is-hidden {
        display: none;
      }

      .bp-vinyl-disc svg {
        width: 100%;
        height: 100%;
        display: block;
        transform-origin: 50% 50%;
        animation: sl-vinyl-spin 3.8s linear infinite;
        animation-play-state: paused;
      }

      .bp-vinyl-disc.is-spinning svg {
        animation-play-state: running;
      }

      .bp-art-box {
        width: 48px;
        height: 48px;
        border-radius: 12px;
        background: var(--md-sys-color-primary-container);
        color: var(--md-sys-color-on-primary-container);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        position: relative;
        z-index: 1;
        overflow: hidden;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.25);
        cursor: pointer;
        transition: transform 160ms ease;
      }

      .bp-art-box:hover {
        transform: scale(1.04);
      }

      .bp-art-box svg {
        width: 24px;
        height: 24px;
        fill: currentColor;
      }

      .bp-art {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: none;
      }

      .bp-meta {
        min-width: 0;
      }

      .bp-title {
        font-size: 14px;
        font-weight: 600;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .bp-artist {
        font-size: 12px;
        color: var(--md-sys-color-on-surface-variant);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        margin-top: 2px;
      }

      .bp-center {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
        min-width: 320px;
      }

      .bp-controls {
        display: flex;
        align-items: center;
        gap: 10px;
      }

      .md3-icon-btn {
        width: 40px;
        height: 40px;
        border-radius: 50%;
        border: none;
        background: transparent;
        color: var(--md-sys-color-on-surface-variant);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: background-color 160ms ease, color 160ms ease, transform 120ms ease;
      }

      .md3-icon-btn:hover {
        background: var(--md-sys-color-surface-container-highest);
        color: var(--md-sys-color-on-surface);
      }

      .md3-icon-btn:active {
        transform: scale(0.92);
      }

      .md3-icon-btn svg {
        width: 22px;
        height: 22px;
        fill: currentColor;
      }

      .md3-play-fab {
        width: 44px;
        height: 44px;
        border-radius: 14px;
        border: none;
        background: var(--md-sys-color-primary);
        color: var(--md-sys-color-on-primary);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: border-radius 180ms ease, transform 120ms ease, filter 160ms ease;
      }

      .md3-play-fab.is-playing {
        border-radius: 50%;
      }

      .md3-play-fab:hover {
        filter: brightness(1.06);
      }

      .md3-play-fab:active {
        transform: scale(0.93);
      }

      .md3-play-fab svg {
        width: 24px;
        height: 24px;
        fill: currentColor;
      }

      .bp-progress-row {
        display: flex;
        align-items: center;
        gap: 10px;
        width: 100%;
      }

      .bp-time {
        font-size: 11px;
        font-variant-numeric: tabular-nums;
        color: var(--md-sys-color-on-surface-variant);
        min-width: 34px;
        text-align: center;
      }

      .bp-slider {
        flex: 1;
        height: 16px;
        display: flex;
        align-items: center;
        cursor: pointer;
        position: relative;
      }

      .bp-slider-track {
        width: 100%;
        height: 4px;
        border-radius: 9999px;
        background: var(--md-sys-color-outline-variant);
        overflow: hidden;
        position: relative;
      }

      .bp-slider-fill {
        height: 100%;
        width: 0%;
        background: var(--md-sys-color-primary);
        border-radius: 9999px;
        transition: width 120ms linear;
      }

      .bp-right {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 4px;
        min-width: 0;
      }

      .bp-volume {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        margin-right: 4px;
      }

      .bp-vol-slider-wrap {
        position: relative;
        width: 74px;
        height: 24px;
        display: flex;
        align-items: center;
      }

      .md3-translate-btn {
        color: var(--md-sys-color-on-surface-variant);
        transition: color 200ms cubic-bezier(0.2, 0, 0, 1),
                    background-color 200ms cubic-bezier(0.2, 0, 0, 1),
                    transform 140ms ease;
      }

      .md3-translate-btn svg {
        width: 20px;
        height: 20px;
      }

      .md3-translate-btn .trans-layer-outline {
        opacity: 1;
        transform: scale(1);
        transform-origin: center;
        transition: opacity 200ms cubic-bezier(0.2, 0, 0, 1),
                    transform 200ms cubic-bezier(0.2, 0, 0, 1);
      }

      .md3-translate-btn .trans-layer-filled {
        opacity: 0;
        transform: scale(0.9);
        transform-origin: center;
        transition: opacity 200ms cubic-bezier(0.2, 0, 0, 1),
                    transform 200ms cubic-bezier(0.2, 0, 0, 1);
      }

      .md3-translate-btn.is-trans-active {
        color: var(--md-sys-color-primary);
        background: color-mix(in srgb, var(--md-sys-color-primary) 14%, transparent);
      }

      .md3-translate-btn.is-trans-active .trans-layer-outline {
        opacity: 0;
        transform: scale(0.9);
      }

      .md3-translate-btn.is-trans-active .trans-layer-filled {
        opacity: 1;
        transform: scale(1);
      }

      .md3-translate-btn.is-trans-loading {
        animation: scTransBreathe 1.1s ease-in-out infinite;
      }

      @keyframes scTransBreathe {
        0%, 100% { opacity: 0.55; }
        50% { opacity: 1; }
      }

      .lyrics-toast {
        position: absolute;
        left: 50%;
        bottom: 84px;
        transform: translateX(-50%) translateY(10px);
        background: var(--md-sys-color-surface-container-highest);
        color: var(--md-sys-color-on-surface);
        border: 1px solid var(--md-sys-color-outline-variant);
        border-radius: 9999px;
        padding: 8px 16px;
        font-size: 12px;
        font-weight: 500;
        display: inline-flex;
        align-items: center;
        gap: 10px;
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.32);
        z-index: 45;
        opacity: 0;
        pointer-events: none;
        transition: opacity 200ms cubic-bezier(0.2, 0, 0, 1),
                    transform 220ms cubic-bezier(0.2, 0, 0, 1);
      }

      .lyrics-toast.is-visible {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
        pointer-events: auto;
      }

      .lyrics-toast-action {
        border: none;
        background: transparent;
        color: var(--md-sys-color-primary);
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        padding: 2px 4px;
      }

      .lyrics-toast-action:hover {
        text-decoration: underline;
      }

      .update-banner {
        position: absolute;
        left: 50%;
        bottom: 84px;
        transform: translateX(-50%) translateY(12px);
        background: var(--md-sys-color-surface-container-high);
        color: var(--md-sys-color-on-surface);
        border: 1px solid color-mix(in srgb, var(--md-sys-color-primary) 42%, var(--md-sys-color-outline-variant));
        border-radius: 9999px;
        padding: 7px 10px 7px 16px;
        font-size: 12px;
        font-weight: 500;
        display: inline-flex;
        align-items: center;
        gap: 10px;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.36);
        z-index: 46;
        max-width: calc(100% - 32px);
        opacity: 0;
        pointer-events: none;
        transition: opacity 220ms cubic-bezier(0.2, 0, 0, 1),
                    transform 240ms cubic-bezier(0.2, 0, 0, 1);
      }

      .update-banner.is-visible {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
        pointer-events: auto;
      }

      .update-banner-text {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .update-banner-btn {
        border: none;
        border-radius: 9999px;
        background: var(--md-sys-color-primary);
        color: var(--md-sys-color-on-primary);
        font-size: 12px;
        font-weight: 600;
        padding: 5px 12px;
        cursor: pointer;
        white-space: nowrap;
        transition: filter 140ms ease;
      }

      .update-banner-btn:hover {
        filter: brightness(1.08);
      }

      .update-banner-close {
        border: none;
        background: transparent;
        color: var(--md-sys-color-on-surface-variant);
        width: 24px;
        height: 24px;
        border-radius: 50%;
        font-size: 14px;
        line-height: 1;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        flex-shrink: 0;
      }

      .update-banner-close:hover {
        background: color-mix(in srgb, var(--md-sys-color-on-surface) 10%, transparent);
        color: var(--md-sys-color-on-surface);
      }

      .discord-toast {
        position: absolute;
        top: 14px;
        right: 18px;
        z-index: 60;
        display: inline-flex;
        align-items: center;
        gap: 9px;
        padding: 7px 11px 7px 9px;
        border-radius: 9999px;
        background: var(--md-sys-color-surface-container-high);
        color: var(--md-sys-color-on-surface);
        border: 1px solid var(--md-sys-color-outline-variant);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.36);
        font-size: 12px;
        font-weight: 500;
        max-width: calc(100% - 36px);
        opacity: 0;
        transform: translateY(-10px) scale(0.97);
        pointer-events: none;
        transition: opacity 200ms cubic-bezier(0.2, 0, 0, 1),
                    transform 220ms cubic-bezier(0.2, 0, 0, 1);
      }

      .discord-toast.is-visible {
        opacity: 1;
        transform: translateY(0) scale(1);
        pointer-events: auto;
      }

      .discord-toast-icon {
        width: 20px;
        height: 20px;
        border-radius: 50%;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        color: #FFFFFF;
      }

      .discord-toast-icon.is-ok {
        background: #16A34A;
      }

      .discord-toast-icon.is-err {
        background: #DC2626;
      }

      .discord-toast-icon svg {
        width: 13px;
        height: 13px;
        fill: currentColor;
      }

      .discord-toast-text {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .discord-toast-retry {
        border: none;
        border-radius: 9999px;
        background: var(--md-sys-color-secondary-container);
        color: var(--md-sys-color-on-secondary-container);
        font-size: 11px;
        font-weight: 600;
        padding: 4px 10px;
        cursor: pointer;
        white-space: nowrap;
      }

      .discord-toast-retry:hover {
        filter: brightness(1.08);
      }

      .discord-toast-close {
        border: none;
        background: transparent;
        color: var(--md-sys-color-on-surface-variant);
        width: 20px;
        height: 20px;
        border-radius: 50%;
        font-size: 12px;
        line-height: 1;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        flex-shrink: 0;
      }

      .discord-toast-close:hover {
        background: color-mix(in srgb, var(--md-sys-color-on-surface) 10%, transparent);
        color: var(--md-sys-color-on-surface);
      }

      .discord-status-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }

      .discord-status-badge {
        font-size: 11px;
        font-weight: 500;
        color: var(--md-sys-color-on-surface-variant);
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .discord-status-badge.is-ok {
        color: #4ADE80;
      }

      .discord-status-badge.is-err {
        color: #F87171;
      }

      .discord-input {
        width: 100%;
        box-sizing: border-box;
        height: 30px;
        border-radius: 10px;
        border: 1px solid var(--md-sys-color-outline-variant);
        background: var(--md-sys-color-surface-container);
        color: var(--md-sys-color-on-surface);
        padding: 0 10px;
        font-size: 12px;
        outline: none;
      }

      .discord-input:focus {
        border-color: var(--md-sys-color-primary);
      }

      .discord-extid-row {
        display: flex;
        flex-direction: column;
        align-items: stretch;
        gap: 6px;
        font-size: 11px;
        color: var(--md-sys-color-on-surface-variant);
      }

      .discord-extid-code {
        font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
        font-size: 10px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        opacity: 0.85;
      }

      .bp-vol-track {
        width: 100%;
        height: 4px;
        border-radius: 9999px;
        background: var(--md-sys-color-outline-variant);
        overflow: hidden;
        pointer-events: none;
      }

      .bp-vol-fill {
        height: 100%;
        width: 100%;
        background: var(--md-sys-color-primary);
        border-radius: 9999px;
        transform-origin: left center;
        transition: transform 80ms linear;
      }

      .bp-vol-range {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        margin: 0;
        opacity: 0;
        cursor: pointer;
      }

      .bp-vol-slider-wrap:hover .bp-vol-track,
      .bp-vol-slider-wrap:focus-within .bp-vol-track {
        height: 5px;
      }

      .bp-vol-thumb {
        position: absolute;
        top: 50%;
        left: 100%;
        width: 12px;
        height: 12px;
        border-radius: 50%;
        background: var(--md-sys-color-primary);
        box-shadow: 0 1px 4px rgba(0, 0, 0, 0.35);
        transform: translate(-50%, -50%) scale(0.85);
        pointer-events: none;
        transition: transform 140ms cubic-bezier(0.2, 0, 0, 1);
      }

      .bp-vol-slider-wrap:hover .bp-vol-thumb,
      .bp-vol-slider-wrap:focus-within .bp-vol-thumb {
        transform: translate(-50%, -50%) scale(1.08);
      }

      .md3-icon-btn.is-active {
        background: var(--md-sys-color-secondary-container);
        color: var(--md-sys-color-on-secondary-container);
      }

      .settings-popover {
        position: absolute;
        right: 24px;
        bottom: calc(100% + 10px);
        width: 320px;
        font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Consolas, monospace;
        max-height: min(440px, 65vh);
        overflow-y: auto;
        overscroll-behavior: contain;
        background: var(--md-sys-color-surface-container-high);
        color: var(--md-sys-color-on-surface);
        border: 1px solid var(--md-sys-color-outline-variant);
        border-radius: 20px;
        box-shadow: var(--md-shadow);
        padding: 12px 0 10px;
        z-index: 40;
        opacity: 0;
        transform: translateY(8px) scale(0.96);
        transform-origin: bottom right;
        pointer-events: none;
        transition: opacity 180ms cubic-bezier(0.2, 0, 0, 1),
                    transform 200ms cubic-bezier(0.2, 0, 0, 1);
      }

      .settings-popover button,
      .settings-popover input,
      .settings-popover a {
        font-family: inherit;
      }

      .discord-tut-overlay {
        position: absolute;
        inset: 0;
        z-index: 75;
        background: rgba(12, 11, 16, 0.68);
        backdrop-filter: blur(5px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
        opacity: 0;
        pointer-events: none;
        transition: opacity 200ms cubic-bezier(0.2, 0, 0, 1);
      }

      .discord-tut-overlay.is-open {
        opacity: 1;
        pointer-events: auto;
      }

      .discord-tut-card {
        width: min(480px, 92vw);
        background: var(--md-sys-color-surface-container-high);
        color: var(--md-sys-color-on-surface);
        border: 1px solid var(--md-sys-color-outline-variant);
        border-radius: 24px;
        box-shadow: var(--md-shadow);
        padding: 20px 22px 18px;
        display: flex;
        flex-direction: column;
        gap: 14px;
        transform: scale(0.95) translateY(8px);
        transition: transform 220ms cubic-bezier(0.2, 0, 0, 1);
      }

      .discord-tut-overlay.is-open .discord-tut-card {
        transform: scale(1) translateY(0);
      }

      .discord-tut-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }

      .discord-tut-heading {
        font-size: 15px;
        font-weight: 600;
        margin: 0;
      }

      .discord-tut-stepper {
        display: flex;
        align-items: center;
        gap: 6px;
      }

      .discord-tut-pill {
        width: 26px;
        height: 26px;
        border-radius: 50%;
        border: 1px solid var(--md-sys-color-outline-variant);
        background: var(--md-sys-color-surface-container);
        color: var(--md-sys-color-on-surface-variant);
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        transition: background-color 150ms ease, color 150ms ease, border-color 150ms ease;
      }

      .discord-tut-pill.is-done {
        background: color-mix(in srgb, var(--md-sys-color-primary) 22%, transparent);
        color: var(--md-sys-color-primary);
        border-color: transparent;
      }

      .discord-tut-pill.is-active {
        background: var(--md-sys-color-primary);
        color: var(--md-sys-color-on-primary);
        border-color: transparent;
      }

      .discord-tut-arrow {
        font-size: 12px;
        color: var(--md-sys-color-outline);
        user-select: none;
      }

      .discord-tut-illus {
        width: 100%;
        border-radius: 16px;
        background: var(--md-sys-color-surface-container-low);
        border: 1px solid var(--md-sys-color-outline-variant);
        padding: 8px;
        box-sizing: border-box;
      }

      .discord-tut-illus svg {
        display: block;
        width: 100%;
        height: auto;
      }

      .discord-tut-title {
        font-size: 15px;
        font-weight: 600;
        color: var(--md-sys-color-on-surface);
        margin: 0;
      }

      .discord-tut-desc {
        font-size: 12.5px;
        line-height: 1.5;
        color: var(--md-sys-color-on-surface-variant);
        margin: 0;
      }

      .discord-tut-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding-top: 4px;
      }

      .discord-tut-counter {
        font-size: 12px;
        color: var(--md-sys-color-on-surface-variant);
      }

      .discord-tut-btns {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .discord-tut-btn {
        height: 32px;
        padding: 0 14px;
        border-radius: 9999px;
        border: 1px solid var(--md-sys-color-outline-variant);
        background: var(--md-sys-color-surface-container);
        color: var(--md-sys-color-on-surface);
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
      }

      .discord-tut-btn:disabled {
        opacity: 0.4;
        cursor: default;
      }

      .discord-tut-btn.is-primary {
        border-color: transparent;
        background: var(--md-sys-color-primary);
        color: var(--md-sys-color-on-primary);
      }

      .settings-popover.is-open {
        opacity: 1;
        transform: translateY(0) scale(1);
        pointer-events: auto;
      }

      .tg-send-popover {
        position: absolute;
        right: 92px;
        bottom: calc(100% + 12px);
        width: 304px;
        padding: 14px;
        border-radius: 22px;
        background: var(--md-sys-color-surface-container-high);
        border: 1px solid var(--md-sys-color-outline-variant);
        box-shadow: 0 16px 40px rgba(0, 0, 0, 0.52);
        z-index: 36;
        opacity: 0;
        transform: translateY(10px) scale(0.96);
        pointer-events: none;
        transition: opacity 180ms cubic-bezier(0.2, 0, 0, 1),
                    transform 220ms cubic-bezier(0.2, 0, 0, 1);
      }

      .tg-send-popover.is-open {
        opacity: 1;
        transform: translateY(0) scale(1);
        pointer-events: auto;
      }

      .tg-send-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 12px;
      }

      .tg-send-title-wrap {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 13px;
        font-weight: 600;
        color: var(--md-sys-color-on-surface);
      }

      .tg-send-title-wrap svg {
        width: 16px;
        height: 16px;
        fill: var(--md-sys-color-primary);
        flex-shrink: 0;
      }

      .tg-hero-btn {
        width: 100%;
        padding: 12px 14px;
        border-radius: 16px;
        border: none;
        background: var(--md-sys-color-primary-container);
        color: var(--md-sys-color-on-primary-container);
        display: flex;
        align-items: center;
        gap: 12px;
        cursor: pointer;
        text-align: left;
        transition: filter 150ms ease, transform 140ms ease, opacity 150ms ease;
      }

      .tg-hero-btn:hover:not(:disabled) {
        filter: brightness(1.08);
      }

      .tg-hero-btn:active:not(:disabled) {
        transform: scale(0.98);
      }

      .tg-hero-btn:disabled {
        opacity: 0.42;
        cursor: default;
      }

      .tg-hero-icon {
        width: 36px;
        height: 36px;
        border-radius: 12px;
        background: var(--md-sys-color-primary);
        color: var(--md-sys-color-on-primary);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }

      .tg-hero-icon svg {
        width: 18px;
        height: 18px;
        fill: currentColor;
      }

      .tg-hero-text {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
        flex: 1;
      }

      .tg-hero-title {
        font-size: 13px;
        font-weight: 600;
        line-height: 1.25;
      }

      .tg-hero-sub {
        font-size: 11px;
        opacity: 0.8;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .tg-section-label {
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        color: var(--md-sys-color-on-surface-variant);
        margin: 12px 2px 8px;
      }

      .tg-lyrics-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
      }

      .tg-grid-card {
        border: 1px solid var(--md-sys-color-outline-variant);
        background: var(--md-sys-color-surface-container);
        color: var(--md-sys-color-on-surface);
        border-radius: 14px;
        padding: 10px 11px;
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 5px;
        cursor: pointer;
        text-align: left;
        transition: background-color 150ms ease, border-color 150ms ease, transform 140ms ease, opacity 150ms ease;
      }

      .tg-grid-card:hover:not(:disabled) {
        background: var(--md-sys-color-surface-container-highest);
        border-color: var(--md-sys-color-primary);
      }

      .tg-grid-card:active:not(:disabled) {
        transform: scale(0.97);
      }

      .tg-grid-card:disabled {
        opacity: 0.4;
        cursor: default;
      }

      .tg-grid-card-top {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
      }

      .tg-grid-card-top svg {
        width: 15px;
        height: 15px;
        fill: var(--md-sys-color-primary);
        flex-shrink: 0;
      }

      .tg-format-pill {
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.03em;
        padding: 2px 6px;
        border-radius: 9999px;
        background: var(--md-sys-color-surface-container-highest);
        color: var(--md-sys-color-on-surface-variant);
        text-transform: uppercase;
      }

      .tg-grid-card-title {
        font-size: 12px;
        font-weight: 600;
        line-height: 1.2;
      }

      .tg-grid-card-sub {
        font-size: 11px;
        color: var(--md-sys-color-on-surface-variant);
        line-height: 1.2;
      }

      .tg-send-connect-cta {
        margin-bottom: 10px;
        padding: 11px 14px;
        border-radius: 14px;
        background: var(--md-sys-color-primary);
        color: var(--md-sys-color-on-primary);
        border: none;
        width: 100%;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        text-align: center;
        transition: filter 150ms ease;
      }

      .tg-send-connect-cta:hover {
        filter: brightness(1.08);
      }

      .tg-settings-card {
        margin: 4px 14px 6px;
        padding: 12px;
        border-radius: 16px;
        background: var(--md-sys-color-surface-container);
        border: 1px solid var(--md-sys-color-outline-variant);
      }

      .tg-settings-actions {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-top: 10px;
      }

      .tg-primary-btn {
        flex: 1;
        height: 32px;
        padding: 0 14px;
        border-radius: 9999px;
        border: none;
        background: var(--md-sys-color-primary);
        color: var(--md-sys-color-on-primary);
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        transition: filter 150ms ease, opacity 150ms ease;
      }

      .tg-primary-btn:hover:not(:disabled) {
        filter: brightness(1.08);
      }

      .tg-primary-btn:disabled {
        opacity: 0.5;
        cursor: default;
      }

      .tg-bot-link {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        width: 100%;
        height: 34px;
        margin-bottom: 10px;
        border-radius: 12px;
        border: none;
        background: var(--md-sys-color-primary-container);
        color: var(--md-sys-color-on-primary-container);
        font-size: 12px;
        font-weight: 600;
        text-decoration: none;
        box-sizing: border-box;
        transition: filter 150ms ease;
      }

      .tg-bot-link svg {
        width: 14px;
        height: 14px;
        fill: currentColor;
        flex-shrink: 0;
      }

      .tg-bot-link:hover {
        filter: brightness(1.08);
      }

      .tg-custom-api-textlink {
        display: inline-block;
        margin-top: 8px;
        font-size: 11px;
        color: var(--md-sys-color-primary);
        text-decoration: underline;
        text-underline-offset: 2px;
        cursor: pointer;
        opacity: 0.9;
      }

      .tg-custom-api-textlink:hover {
        opacity: 1;
      }

      .tg-api-overlay {
        position: absolute;
        inset: 0;
        background: rgba(0, 0, 0, 0.62);
        backdrop-filter: blur(6px);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 65;
        opacity: 0;
        pointer-events: none;
        transition: opacity 180ms ease;
      }

      .tg-api-overlay.is-open {
        opacity: 1;
        pointer-events: auto;
      }

      .tg-api-card {
        width: min(420px, calc(100% - 32px));
        border-radius: 22px;
        padding: 18px 20px;
        background: var(--md-sys-color-surface-container-high);
        border: 1px solid var(--md-sys-color-outline-variant);
        box-shadow: 0 20px 48px rgba(0, 0, 0, 0.55);
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .tg-api-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }

      .tg-api-heading {
        margin: 0;
        font-size: 15px;
        font-weight: 600;
        color: var(--md-sys-color-on-surface);
      }

      .tg-api-desc {
        margin: 0;
        font-size: 12px;
        line-height: 1.45;
        color: var(--md-sys-color-on-surface-variant);
      }

      .tg-api-status {
        font-size: 12px;
        line-height: 1.4;
        padding: 9px 12px;
        border-radius: 12px;
        background: var(--md-sys-color-surface-container);
        color: var(--md-sys-color-on-surface-variant);
        display: none;
      }

      .tg-api-status.is-visible {
        display: block;
      }

      .tg-api-status.is-ok {
        color: #86efac;
        border: 1px solid rgba(134, 239, 172, 0.3);
      }

      .tg-api-status.is-error {
        color: #fca5a5;
        border: 1px solid rgba(252, 165, 165, 0.3);
      }

      .tg-api-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
      }

      .settings-header {
        font-size: 14px;
        font-weight: 600;
        padding: 2px 18px 10px;
        color: var(--md-sys-color-on-surface);
      }

      .settings-row {
        width: 100%;
        border: none;
        background: transparent;
        color: var(--md-sys-color-on-surface);
        padding: 9px 18px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        cursor: pointer;
        text-align: left;
        transition: background-color 140ms ease;
      }

      .settings-row:hover {
        background: color-mix(in srgb, var(--md-sys-color-on-surface) 8%, transparent);
      }

      .settings-row.is-subitem {
        padding-left: 26px;
      }

      .settings-row-text {
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }

      .settings-row-title {
        font-size: 13px;
        font-weight: 500;
        color: var(--md-sys-color-on-surface);
      }

      .settings-row-sub {
        font-size: 11px;
        color: var(--md-sys-color-on-surface-variant);
        line-height: 1.3;
      }

      .settings-divider {
        height: 1px;
        margin: 8px 18px;
        background: var(--md-sys-color-outline-variant);
      }

      .settings-section-title {
        font-size: 11px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.6px;
        padding: 4px 18px 2px;
        color: var(--md-sys-color-primary);
      }

      .settings-subpanel {
        display: none;
        flex-direction: column;
        gap: 10px;
        padding: 6px 18px 8px 26px;
      }

      .settings-subpanel.is-open {
        display: flex;
      }

      .settings-inline-block {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding: 6px 18px 8px;
      }

      .settings-link-row {
        width: 100%;
        box-sizing: border-box;
        text-decoration: none;
        color: var(--md-sys-color-on-surface);
        padding: 8px 18px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        transition: background-color 140ms ease;
      }

      .settings-link-row:hover {
        background: color-mix(in srgb, var(--md-sys-color-on-surface) 8%, transparent);
      }

      .settings-link-arrow {
        font-size: 13px;
        color: var(--md-sys-color-on-surface-variant);
        flex-shrink: 0;
      }

      .settings-sub-block {
        display: flex;
        flex-direction: column;
        gap: 5px;
      }

      .settings-sub-label {
        font-size: 11px;
        font-weight: 500;
        color: var(--md-sys-color-on-surface-variant);
      }

      .settings-seg-row {
        display: flex;
        gap: 6px;
      }

      .settings-seg-btn {
        flex: 1;
        height: 28px;
        padding: 0 8px;
        white-space: nowrap;
        border-radius: 9999px;
        border: 1px solid var(--md-sys-color-outline-variant);
        background: var(--md-sys-color-surface-container);
        color: var(--md-sys-color-on-surface-variant);
        font-size: 11px;
        font-weight: 500;
        cursor: pointer;
        transition: background-color 140ms ease, color 140ms ease, border-color 140ms ease;
      }

      .settings-seg-btn.is-wide {
        flex: 1.7;
      }

      .settings-seg-btn:hover {
        background: var(--md-sys-color-surface-container-highest);
      }

      .settings-seg-btn.is-active {
        background: var(--md-sys-color-secondary-container);
        color: var(--md-sys-color-on-secondary-container);
        border-color: transparent;
      }

      .md3-switch {
        position: relative;
        width: 44px;
        height: 24px;
        border-radius: 9999px;
        border: 2px solid var(--md-sys-color-outline);
        background: var(--md-sys-color-surface-container-highest);
        flex-shrink: 0;
        transition: background-color 180ms ease, border-color 180ms ease;
      }

      .md3-switch::after {
        content: '';
        position: absolute;
        top: 50%;
        left: 3px;
        width: 14px;
        height: 14px;
        border-radius: 50%;
        background: var(--md-sys-color-outline);
        transform: translateY(-50%);
        transition: left 180ms cubic-bezier(0.2, 0, 0, 1),
                    width 160ms ease,
                    height 160ms ease,
                    background-color 160ms ease;
      }

      .md3-switch.is-on {
        border-color: var(--md-sys-color-primary);
        background: var(--md-sys-color-primary);
      }

      .md3-switch.is-on::after {
        left: 21px;
        width: 16px;
        height: 16px;
        background: var(--md-sys-color-on-primary);
      }

      ::-webkit-scrollbar {
        width: 6px;
        height: 6px;
      }
      ::-webkit-scrollbar-track {
        background: transparent;
      }
      ::-webkit-scrollbar-thumb {
        background: var(--md-sys-color-outline-variant);
        border-radius: 9999px;
      }
      ::-webkit-scrollbar-thumb:hover {
        background: var(--md-sys-color-outline);
      }

      @media (max-width: 960px) {
        .bp-vol-slider-wrap {
          width: 60px;
        }
      }

      @media (max-width: 820px) {
        .md3-body {
          grid-template-columns: 1fr;
          grid-template-rows: 200px 1fr;
          transition: grid-template-rows 240ms cubic-bezier(0.2, 0, 0, 1);
        }
        .md3-dialog.is-focus-mode .md3-body {
          grid-template-columns: 1fr;
          grid-template-rows: 0px 1fr;
        }
        .queue-pane {
          border-right: none;
          border-bottom: 1px solid var(--md-sys-color-outline-variant);
        }
        .md3-dialog.is-focus-mode .queue-pane {
          border-bottom-color: transparent;
        }
        .bottom-panel {
          grid-template-columns: 1fr auto;
          gap: 10px;
        }
        .bp-track {
          display: none;
        }
      }

      .bottom-panel {
        z-index: 1;
      }

      .custom-overlay {
        position: absolute;
        inset: 0;
        z-index: 66;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 18px;
        background: rgba(12, 10, 18, 0.76);
        backdrop-filter: blur(8px);
      }

      .custom-overlay.is-open {
        display: flex;
      }

      .custom-card {
        width: 100%;
        max-width: 960px;
        height: min(640px, 92%);
        border-radius: 28px;
        background: var(--md-sys-color-surface-container-high);
        border: 1px solid var(--md-sys-color-outline-variant);
        box-shadow: 0 24px 64px rgba(0, 0, 0, 0.6);
        display: flex;
        flex-direction: column;
        overflow: hidden;
        color: var(--md-sys-color-on-surface);
      }

      .custom-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 16px 22px;
        border-bottom: 1px solid var(--md-sys-color-outline-variant);
        flex-shrink: 0;
      }

      .custom-header-title {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }

      .custom-header-title h3 {
        margin: 0;
        font-size: 17px;
        font-weight: 700;
      }

      .custom-header-title span {
        font-size: 12px;
        color: var(--md-sys-color-on-surface-variant);
      }

      .custom-header-actions {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .custom-body {
        flex: 1;
        min-height: 0;
        display: grid;
        grid-template-columns: 380px 1fr;
      }

      .custom-sidebar {
        padding: 16px 18px;
        overflow-y: auto;
        border-right: 1px solid var(--md-sys-color-outline-variant);
        display: flex;
        flex-direction: column;
        gap: 14px;
      }

      .custom-section {
        padding: 14px;
        border-radius: 18px;
        background: var(--md-sys-color-surface-container);
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      .custom-sec-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }

      .custom-sec-title {
        font-size: 13px;
        font-weight: 600;
        color: var(--md-sys-color-on-surface);
      }

      .custom-sec-sub {
        font-size: 11.5px;
        color: var(--md-sys-color-on-surface-variant);
      }

      .custom-wheel-wrap {
        display: flex;
        align-items: center;
        gap: 14px;
      }

      .custom-wheel-box {
        position: relative;
        width: 136px;
        height: 136px;
        flex-shrink: 0;
        border-radius: 50%;
        cursor: crosshair;
        touch-action: none;
        user-select: none;
      }

      .custom-wheel-box.is-small {
        width: 118px;
        height: 118px;
      }

      .custom-wheel-canvas {
        width: 100%;
        height: 100%;
        display: block;
        border-radius: 50%;
        box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.14);
      }

      .custom-wheel-cursor {
        position: absolute;
        width: 16px;
        height: 16px;
        border-radius: 50%;
        border: 2.5px solid #ffffff;
        box-shadow: 0 1px 5px rgba(0, 0, 0, 0.7);
        transform: translate(-50%, -50%);
        pointer-events: none;
        left: 50%;
        top: 50%;
      }

      .custom-wheel-info {
        display: flex;
        flex-direction: column;
        gap: 6px;
        min-width: 0;
        flex: 1;
      }

      .custom-hex-pill {
        display: inline-flex;
        align-items: center;
        height: 26px;
        padding: 0 10px;
        border-radius: 8px;
        background: var(--md-sys-color-surface-container-highest);
        font-size: 12px;
        font-weight: 600;
        width: fit-content;
      }

      .custom-btn-row {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }

      .custom-tonal-btn {
        height: 32px;
        padding: 0 12px;
        border-radius: 10px;
        border: none;
        background: var(--md-sys-color-secondary-container);
        color: var(--md-sys-color-on-secondary-container);
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }

      .custom-tonal-btn:hover {
        filter: brightness(1.08);
      }

      .custom-tonal-btn.is-danger {
        background: rgba(242, 184, 181, 0.16);
        color: #f2b8b5;
      }

      .custom-chips-row {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }

      .custom-font-chip {
        height: 28px;
        padding: 0 10px;
        border-radius: 8px;
        border: 1px solid var(--md-sys-color-outline-variant);
        background: transparent;
        color: var(--md-sys-color-on-surface-variant);
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
      }

      .custom-font-chip.is-active {
        background: var(--md-sys-color-primary-container);
        color: var(--md-sys-color-on-primary-container);
        border-color: transparent;
        font-weight: 600;
      }

      .custom-bg-controls {
        display: flex;
        flex-direction: column;
        gap: 9px;
      }

      .custom-slider-row {
        display: flex;
        flex-direction: column;
        gap: 3px;
      }

      .custom-slider-head {
        display: flex;
        justify-content: space-between;
        font-size: 11.5px;
        color: var(--md-sys-color-on-surface-variant);
      }

      .custom-range {
        width: 100%;
        accent-color: var(--md-sys-color-primary);
        cursor: pointer;
      }

      .custom-select {
        height: 32px;
        padding: 0 10px;
        border-radius: 10px;
        border: 1px solid var(--md-sys-color-outline-variant);
        background: var(--md-sys-color-surface-container-highest);
        color: var(--md-sys-color-on-surface);
        font-size: 12px;
        outline: none;
      }

      .custom-url-row {
        display: flex;
        align-items: center;
        gap: 6px;
      }

      .custom-url-input {
        flex: 1;
        min-width: 0;
        height: 32px;
        padding: 0 10px;
        border-radius: 10px;
        border: 1px solid var(--md-sys-color-outline-variant);
        background: var(--md-sys-color-surface-container-highest);
        color: var(--md-sys-color-on-surface);
        font-size: 12px;
        outline: none;
      }

      .custom-url-input:focus {
        border-color: var(--md-sys-color-primary);
      }

      .custom-preview-col {
        padding: 18px;
        display: flex;
        flex-direction: column;
        gap: 10px;
        background: var(--md-sys-color-surface-container-low);
        min-width: 0;
      }

      .custom-preview-label {
        font-size: 12px;
        font-weight: 600;
        color: var(--md-sys-color-on-surface-variant);
      }

      .custom-preview-stage {
        position: relative;
        flex: 1;
        min-height: 0;
        border-radius: 22px;
        overflow: hidden;
        background: var(--md-sys-color-surface);
        border: 1px solid var(--md-sys-color-outline-variant);
        display: flex;
        flex-direction: column;
      }

      .custom-preview-bg {
        position: absolute;
        inset: 0;
        z-index: 0;
        pointer-events: none;
        background-repeat: no-repeat;
        background-position: 50% 50%;
        background-size: cover;
        opacity: 0;
      }

      .custom-preview-window {
        position: relative;
        z-index: 1;
        flex: 1;
        display: flex;
        flex-direction: column;
        padding: 16px 20px;
        gap: 14px;
      }

      .custom-preview-stage.has-custom-bg .custom-preview-window {
        background: color-mix(in srgb, var(--md-sys-color-surface) 74%, transparent);
      }

      .custom-preview-topbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding-bottom: 10px;
        border-bottom: 1px solid var(--md-sys-color-outline-variant);
      }

      .custom-preview-track {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 13px;
        font-weight: 600;
      }

      .custom-preview-badge {
        height: 22px;
        padding: 0 9px;
        border-radius: 9999px;
        background: var(--md-sys-color-secondary-container);
        color: var(--md-sys-color-on-secondary-container);
        font-size: 11px;
        font-weight: 600;
        display: inline-flex;
        align-items: center;
      }

      .custom-preview-lyrics {
        flex: 1;
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 10px;
      }

      .custom-prev-line {
        font-size: 17px;
        font-weight: 600;
        color: var(--sl-lyric-idle-color, var(--md-sys-color-on-surface-variant));
        opacity: 0.45;
      }

      .custom-prev-line.is-active {
        opacity: 1;
        font-size: 19px;
        color: var(--sl-lyric-active-color, var(--md-sys-color-primary));
      }

      .custom-prev-line.is-active .is-dim {
        color: color-mix(in srgb, var(--md-sys-color-on-surface) 42%, transparent);
      }

      .custom-prev-trans {
        display: block;
        margin-top: 2px;
        font-size: 12px;
        font-weight: 400;
        color: var(--md-sys-color-on-surface-variant);
        opacity: 0.85;
      }

      .custom-preview-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 10px 14px;
        border-radius: 14px;
        background: var(--md-sys-color-surface-container-high);
      }

      .custom-preview-art-wrap {
        position: relative;
        width: 30px;
        height: 30px;
        margin-right: 10px;
        flex-shrink: 0;
      }

      .custom-preview-art-box {
        position: relative;
        z-index: 1;
        width: 30px;
        height: 30px;
        border-radius: 8px;
        background: var(--md-sys-color-primary-container);
        color: var(--md-sys-color-on-primary-container);
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .custom-preview-art-box svg {
        width: 15px;
        height: 15px;
        fill: currentColor;
      }

      .custom-preview-vinyl {
        position: absolute;
        top: 1px;
        right: -13px;
        width: 28px;
        height: 28px;
        z-index: 0;
        pointer-events: none;
      }

      .custom-preview-vinyl.is-hidden {
        display: none;
      }

      .custom-preview-vinyl svg {
        width: 100%;
        height: 100%;
        display: block;
        transform-origin: 50% 50%;
        animation: sl-vinyl-spin 3.8s linear infinite;
      }

      .custom-preview-play {
        width: 30px;
        height: 30px;
        border-radius: 50%;
        background: var(--md-sys-color-primary);
        color: var(--md-sys-color-on-primary);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 12px;
        font-weight: 700;
      }

      .custom-preview-progress {
        flex: 1;
        height: 4px;
        border-radius: 9999px;
        background: var(--md-sys-color-surface-container-highest);
        overflow: hidden;
      }

      .custom-preview-progress-fill {
        width: 58%;
        height: 100%;
        background: var(--md-sys-color-primary);
      }

      @media (max-width: 780px) {
        .custom-body {
          grid-template-columns: 1fr;
          overflow-y: auto;
        }
        .custom-sidebar {
          border-right: none;
          border-bottom: 1px solid var(--md-sys-color-outline-variant);
          overflow-y: visible;
        }
        .custom-preview-stage {
          min-height: 220px;
        }
      }

      .lyrics-title-row {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
      }

      .sl-like-btn {
        width: 30px;
        height: 30px;
        border-radius: 50%;
        border: none;
        background: transparent;
        color: var(--md-sys-color-on-surface-variant);
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        padding: 0;
        transition: transform 160ms cubic-bezier(0.2, 0, 0, 1), color 160ms ease, background-color 160ms ease;
      }

      .sl-like-btn:hover {
        background: var(--md-sys-color-surface-container-high);
        color: var(--md-sys-color-on-surface);
        transform: scale(1.08);
      }

      .sl-like-btn:active {
        transform: scale(0.9);
      }

      .sl-like-btn.is-liked {
        color: var(--md-sys-color-primary);
      }

      .sl-like-btn svg {
        width: 18px;
        height: 18px;
        fill: currentColor;
      }

      .sl-playlist-like-btn {
        height: 26px;
        padding: 0 10px;
        border-radius: 9999px;
        border: 1px solid var(--md-sys-color-outline-variant);
        background: var(--md-sys-color-surface-container);
        color: var(--md-sys-color-on-surface-variant);
        font-size: 11.5px;
        font-weight: 600;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        flex-shrink: 0;
        transition: background-color 150ms ease, color 150ms ease, border-color 150ms ease, transform 120ms ease;
      }

      .sl-playlist-like-btn:hover {
        background: var(--md-sys-color-surface-container-high);
        color: var(--md-sys-color-on-surface);
      }

      .sl-playlist-like-btn.is-liked {
        border-color: color-mix(in srgb, var(--md-sys-color-primary) 50%, transparent);
        background: var(--md-sys-color-primary-container);
        color: var(--md-sys-color-on-primary-container);
      }

      .bp-like-actions {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        flex-shrink: 0;
        margin-left: 6px;
      }

      .cover-player-controls {
        width: 100%;
        max-width: 320px;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 10px;
        margin-top: 4px;
      }

      .cover-controls-row {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 12px;
      }

      .cover-progress-row {
        width: 100%;
        display: flex;
        align-items: center;
        gap: 10px;
      }

      .sl-playlist-like-btn .sl-pl-like-icon {
        display: inline-flex;
        align-items: center;
      }

      .sl-playlist-like-btn svg {
        width: 14px;
        height: 14px;
        fill: currentColor;
      }

      .cover-showcase-pane {
        position: relative;
        min-width: 0;
        min-height: 0;
        overflow: hidden;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 28px 24px;
        background: color-mix(in srgb, var(--md-sys-color-surface-container-low) 78%, transparent);
        border-right: 1px solid transparent;
        opacity: 0;
        transform: translateX(-22px) scale(0.96);
        pointer-events: none;
        transition: opacity 320ms cubic-bezier(0.2, 0, 0, 1), transform 340ms cubic-bezier(0.2, 0, 0, 1), border-color 280ms ease;
      }

      .md3-dialog.is-cover-mode .md3-body {
        grid-template-columns: 0px 44% 1fr;
      }

      .md3-dialog.is-cover-mode .queue-pane {
        opacity: 0;
        border-right-color: transparent;
        pointer-events: none;
      }

      .md3-dialog.is-cover-mode .cover-showcase-pane {
        opacity: 1;
        transform: translateX(0) scale(1);
        border-right-color: var(--md-sys-color-outline-variant);
        pointer-events: auto;
      }

      .cover-back-btn {
        position: absolute;
        top: 18px;
        left: 18px;
        width: 38px;
        height: 38px;
        border-radius: 50%;
        border: none;
        background: var(--md-sys-color-surface-container-high);
        color: var(--md-sys-color-on-surface);
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        transition: background-color 150ms ease, transform 150ms ease;
      }

      .cover-back-btn:hover {
        background: var(--md-sys-color-secondary-container);
        color: var(--md-sys-color-on-secondary-container);
        transform: translateX(-2px);
      }

      .cover-back-btn svg {
        width: 20px;
        height: 20px;
        fill: currentColor;
      }

      .cover-showcase-inner {
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
        max-width: 100%;
        gap: 20px;
      }

      .cover-art-wrap {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        margin-right: 46px;
        transition: margin-right 200ms ease;
      }

      .cover-art-wrap.no-vinyl {
        margin-right: 0;
      }

      .cover-art-box {
        width: min(220px, 26vw);
        height: min(220px, 26vw);
        border-radius: 24px;
        background: var(--md-sys-color-primary-container);
        color: var(--md-sys-color-on-primary-container);
        display: flex;
        align-items: center;
        justify-content: center;
        position: relative;
        z-index: 1;
        overflow: hidden;
        box-shadow: 0 18px 42px rgba(0, 0, 0, 0.45);
      }

      .cover-art-box svg {
        width: 56px;
        height: 56px;
        fill: currentColor;
      }

      .cover-art-img {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: none;
      }

      .cover-vinyl-disc {
        position: absolute;
        right: -54px;
        width: min(204px, 24vw);
        height: min(204px, 24vw);
        z-index: 0;
        pointer-events: none;
        display: block;
      }

      .cover-vinyl-disc.is-hidden {
        display: none;
      }

      .cover-vinyl-disc svg {
        width: 100%;
        height: 100%;
        display: block;
        transform-origin: 50% 50%;
        animation: sl-vinyl-spin 3.8s linear infinite;
        animation-play-state: paused;
      }

      .cover-vinyl-disc.is-spinning svg {
        animation-play-state: running;
      }

      .cover-meta {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
        max-width: 100%;
        padding: 0 8px;
      }

      .cover-title {
        margin: 0;
        font-size: 20px;
        font-weight: 700;
        line-height: 1.25;
        color: var(--md-sys-color-on-surface);
        max-width: 340px;
        overflow-wrap: break-word;
      }

      .cover-author-row {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        flex-wrap: wrap;
        font-size: 14px;
        color: var(--md-sys-color-on-surface-variant);
      }

      .lyrics-header {
        transition: max-height 300ms cubic-bezier(0.2, 0, 0, 1), opacity 240ms ease, padding 300ms cubic-bezier(0.2, 0, 0, 1), border-color 240ms ease;
        max-height: 160px;
      }

      .md3-dialog.is-cover-mode .lyrics-header {
        max-height: 0;
        padding-top: 0;
        padding-bottom: 0;
        opacity: 0;
        border-bottom-color: transparent;
        overflow: hidden;
        pointer-events: none;
      }

      .bottom-panel {
        transition: max-height 320ms cubic-bezier(0.2, 0, 0, 1), opacity 240ms ease, padding 320ms cubic-bezier(0.2, 0, 0, 1), border-color 240ms ease;
        max-height: 140px;
      }

      .md3-dialog.is-cover-mode .bottom-panel {
        max-height: 0;
        padding-top: 0;
        padding-bottom: 0;
        opacity: 0;
        border-top-color: transparent;
        overflow: hidden;
        pointer-events: none;
      }
    `;
  }

  function ensureModal() {
    if (document.getElementById(HOST_ID)) return;

    const host = document.createElement('div');
    host.id = HOST_ID;
    document.body.appendChild(host);

    const stopModalKeyBubble = (e) => {
      if (e.key !== 'Escape' && !e.ctrlKey && !e.metaKey) {
        e.stopPropagation();
      }
    };
    host.addEventListener('keydown', stopModalKeyBubble, false);
    host.addEventListener('keypress', stopModalKeyBubble, false);
    host.addEventListener('keyup', stopModalKeyBubble, false);

    shadowRoot = host.attachShadow({ mode: 'open' });
    shadowRoot.innerHTML = `
      <style>${getModalStyles()}</style>
      <div class="md3-root" id="md3-root">
        <div class="md3-scrim" id="md3-scrim" role="dialog" aria-modal="true" aria-label="SoundLyrics">
          <div class="md3-dialog" id="md3-dialog">
            <div class="sl-custom-bg-layer" id="custom-bg-layer"></div>
            <div class="md3-body">
              <aside class="queue-pane">
                <div class="pane-header">
                  <div class="pane-title-group">
                    <h2 class="pane-title">Очередь</h2>
                    <span class="md3-badge" id="queue-count">0</span>
                  </div>
                  <div class="pane-actions">
                    <button class="md3-icon-btn" id="queue-refresh-btn" title="Обновить очередь">
                      ${ICON_REFRESH}
                    </button>
                    <button class="md3-icon-btn" id="queue-collapse-btn" title="Скрыть очередь (режим фокуса)">
                      ${ICON_SIDEBAR_COLLAPSE}
                    </button>
                  </div>
                </div>
                <div class="queue-list" id="queue-list"></div>
              </aside>

              <section class="cover-showcase-pane" id="cover-showcase-pane" aria-label="Режим обложки">
                <button type="button" class="cover-back-btn" id="cover-back-btn" title="Вернуться назад">${ICON_ARROW_BACK}</button>
                <div class="cover-showcase-inner">
                  <div class="cover-art-wrap" id="cover-art-wrap">
                    <div class="cover-art-box">
                      ${ICON_NOTES}
                      <img class="cover-art-img" id="cover-art-img" alt="" />
                    </div>
                    <span class="cover-vinyl-disc" id="cover-vinyl-disc">${ICON_VINYL_DISC}</span>
                  </div>
                  <div class="cover-meta">
                    <h2 class="cover-title" id="cover-title">—</h2>
                    <div class="cover-author-row">
                      <span id="cover-artist">—</span>
                      <button type="button" class="sl-like-btn" id="cover-like-track-btn" title="Лайк трека" style="display:none;">${ICON_HEART_OUTLINE}</button>
                      <button type="button" class="sl-playlist-like-btn" id="cover-like-playlist-btn" title="Лайк плейлиста" style="display:none;">
                        <span class="sl-pl-like-icon">${ICON_HEART_OUTLINE}</span>
                        <span>Плейлист</span>
                      </button>
                    </div>
                  </div>
                  <div class="cover-player-controls">
                    <div class="cover-controls-row">
                      <button type="button" class="md3-icon-btn" id="cover-prev" title="Предыдущий трек">${ICON_PREV}</button>
                      <button type="button" class="md3-play-fab" id="cover-play" title="Воспроизвести / Пауза">${ICON_PLAY}</button>
                      <button type="button" class="md3-icon-btn" id="cover-next" title="Следующий трек">${ICON_NEXT}</button>
                    </div>
                    <div class="cover-progress-row">
                      <span class="bp-time" id="cover-time-cur">0:00</span>
                      <div class="bp-slider" id="cover-slider" title="Перемотать">
                        <div class="bp-slider-track">
                          <div class="bp-slider-fill" id="cover-slider-fill"></div>
                        </div>
                        <div class="bp-slider-thumb"></div>
                      </div>
                      <span class="bp-time" id="cover-time-dur">0:00</span>
                    </div>
                  </div>
                </div>
              </section>

              <main class="lyrics-pane">
                <div class="lyrics-header">
                  <button class="md3-icon-btn queue-expand-btn" id="queue-expand-btn" title="Показать очередь">
                    ${ICON_QUEUE}
                  </button>
                  <div class="lyrics-track-info">
                    <h1 class="lyrics-track-title" id="lyrics-title">Нет активного трека</h1>
                    <div class="lyrics-track-sub">
                      <span id="lyrics-artist">—</span>
                      <span class="md3-badge" id="lyrics-source-badge">LRCLIB</span>
                    </div>
                  </div>
                  <div class="lyrics-actions">
                    <button class="md3-chip is-active" id="autocorrect-btn" title="Автоматическая подстройка таймингов текста под Speedup / Slowed версии">
                      ${ICON_AUTOCORRECT}
                      <span id="autocorrect-label">Авто-Корректировка</span>
                    </button>
                    <button class="md3-chip is-active" id="autoscroll-btn" title="Автопрокрутка текста">
                      ${ICON_SYNC}
                      <span>Автоскролл</span>
                    </button>
                    <button class="md3-chip" id="diag-toggle-btn" style="display:none;" title="Телеметрия и диагностика синхронизации">
                      ${ICON_DIAGNOSTICS}
                      <span>Диагностика</span>
                    </button>
                    <button class="md3-chip" id="search-toggle-btn" title="Найти текст вручную (/)">
                      ${ICON_SEARCH}
                      <span>Поиск</span>
                    </button>
                    <div class="lyrics-actions-wrap" id="lyrics-actions-wrap">
                      <button class="md3-chip" id="lyrics-actions-btn" type="button" title="Копировать или скачать текст в формате .lrc">
                        ${ICON_MORE_ACTIONS}
                        <span>Действия с текстом</span>
                      </button>
                      <div class="lyrics-actions-popover" id="lyrics-actions-popover" role="menu" aria-label="Действия с текстом">
                        <div class="lyrics-actions-header">Действия с текстом</div>
                        <button class="lyrics-action-item" id="action-copy-lyrics" type="button" role="menuitem">
                          ${ICON_COPY}
                          <span>Копировать весь текст</span>
                        </button>
                        <button class="lyrics-action-item" id="action-export-orig-lrc" type="button" role="menuitem">
                          ${ICON_DOWNLOAD}
                          <span>Скачать оригинал (.lrc)</span>
                        </button>
                        <button class="lyrics-action-item" id="action-export-trans-lrc" type="button" role="menuitem">
                          ${ICON_DOWNLOAD}
                          <span>Скачать перевод (.lrc)</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div class="diagnostics-drawer" id="diagnostics-drawer">
                  <div class="diag-top-row">
                    <span class="diag-title">Диагностика и телеметрия синхронизации</span>
                    <button class="ac-mini-btn" id="diag-debug-btn">Подробный лог: Выкл</button>
                  </div>
                  <div class="diag-grid" id="diag-grid"></div>
                  <div class="diag-segments" id="diag-segments"></div>
                  <div class="diag-logs" id="diag-logs" style="display:none;"></div>
                </div>

                <div class="lyrics-search-bar" id="lyrics-search-bar">
                  <div class="search-input-row">
                    <div class="md3-search-field">
                      <span class="md3-search-leading" aria-hidden="true">${ICON_SEARCH}</span>
                      <input type="text" class="md3-input" id="search-input" placeholder="Название трека или «Исполнитель — Название»..." />
                      <button type="button" class="md3-search-icon-btn md3-search-clear-btn" id="search-clear-btn" title="Очистить поиск">✕</button>
                      <button type="button" class="md3-search-icon-btn md3-search-help-btn" id="search-help-btn" title="Как искать текст и что значат теги">?</button>
                    </div>
                    <button class="md3-filled-btn" id="search-submit-btn">Найти</button>
                  </div>
                  <div class="search-toolbar-row">
                    <div class="search-source-row" id="search-source-row" role="group" aria-label="Источник поиска">
                      <button type="button" class="search-source-chip is-active" data-src="all" id="search-src-all">Все</button>
                      <button type="button" class="search-source-chip" data-src="lrclib" id="search-src-lrclib">LRCLIB</button>
                      <button type="button" class="search-source-chip" data-src="liriqo" id="search-src-liriqo">LiriQo (11)</button>
                    </div>
                    <button class="search-alt-trigger" id="alt-lyrics-btn" type="button" title="Подобрать другой вариант текста для этого трека">
                      <span class="search-alt-trigger-left">
                        ${ICON_ALT}
                        <span>Другой вариант</span>
                      </span>
                    </button>
                  </div>
                  <div class="alternatives-panel" id="alternatives-panel">
                    <div class="alt-header">
                      <span class="alt-title" id="alt-title">Другие варианты текста</span>
                      <button class="alt-close-btn" id="alt-close-btn" title="Свернуть список">&times;</button>
                    </div>
                    <div class="alt-list" id="alt-list"></div>
                  </div>
                  <div class="search-results-list" id="search-results-list"></div>
                </div>

                <div class="lyrics-scroll" id="lyrics-scroll"></div>
              </main>
            </div>

            <footer class="bottom-panel">
              <div class="bp-track">
                <div class="bp-art-wrap">
                  <div class="bp-art-box" id="bp-art-box" title="Открыть обложку">
                    ${ICON_NOTES}
                    <img class="bp-art" id="bp-art" alt="" />
                  </div>
                  <span class="bp-vinyl-disc" id="bp-vinyl-disc">${ICON_VINYL_DISC}</span>
                </div>
                <div class="bp-meta">
                  <div class="bp-title" id="bp-title">—</div>
                  <div class="bp-artist" id="bp-artist">—</div>
                </div>
                <div class="bp-like-actions">
                  <button type="button" class="sl-like-btn" id="bp-like-track-btn" title="Лайк трека" style="display:none;">${ICON_HEART_OUTLINE}</button>
                  <button type="button" class="sl-playlist-like-btn" id="bp-like-playlist-btn" title="Лайк плейлиста" style="display:none;">
                    <span class="sl-pl-like-icon">${ICON_HEART_OUTLINE}</span>
                    <span>Плейлист</span>
                  </button>
                </div>
              </div>

              <div class="bp-center">
                <div class="bp-controls">
                  <button class="md3-icon-btn" id="bp-prev" title="Предыдущий трек">${ICON_PREV}</button>
                  <button class="md3-play-fab" id="bp-play" title="Воспроизвести / Пауза">${ICON_PLAY}</button>
                  <button class="md3-icon-btn" id="bp-next" title="Следующий трек">${ICON_NEXT}</button>
                </div>
                <div class="bp-progress-row">
                  <span class="bp-time" id="bp-time-cur">0:00</span>
                  <div class="bp-slider" id="bp-slider" title="Перемотать">
                    <div class="bp-slider-track">
                      <div class="bp-slider-fill" id="bp-slider-fill"></div>
                    </div>
                  </div>
                  <span class="bp-time" id="bp-time-dur">0:00</span>
                </div>
              </div>

              <div class="bp-right">
                <div class="bp-volume" id="bp-volume">
                  <button class="md3-icon-btn" id="bp-vol-btn" title="Звук / Выключить звук">${ICON_VOLUME_HIGH}</button>
                  <div class="bp-vol-slider-wrap" title="Громкость">
                    <div class="bp-vol-track">
                      <div class="bp-vol-fill" id="bp-vol-fill"></div>
                    </div>
                    <div class="bp-vol-thumb" id="bp-vol-thumb"></div>
                    <input type="range" class="bp-vol-range" id="bp-vol-range" min="0" max="100" step="1" value="100" aria-label="Громкость" />
                  </div>
                </div>
                <button class="md3-icon-btn md3-translate-btn" id="translate-btn" title="Перевести текст">${FALLBACK_TRANSLATE_ICON_SVG}</button>
                <button class="md3-icon-btn" id="tg-send-btn" title="Отправить трек или текст в Telegram">${ICON_TELEGRAM}</button>
                <button class="md3-icon-btn" id="settings-btn" title="Настройки">${ICON_SETTINGS}</button>
                <button class="md3-icon-btn" id="theme-btn" title="Переключить тему (Тёмная / Светлая)">${ICON_THEME}</button>
                <button class="md3-icon-btn" id="close-btn" title="Свернуть окно">${ICON_CLOSE}</button>
              </div>

              <div class="lyrics-toast" id="lyrics-toast" role="status" aria-live="polite">
                <span id="lyrics-toast-msg"></span>
                <button type="button" class="lyrics-toast-action" id="lyrics-toast-action" style="display:none;"></button>
              </div>

              <div class="update-banner" id="update-banner" role="status" aria-live="polite">
                <span class="update-banner-text" id="update-banner-text"></span>
                <button type="button" class="update-banner-btn" id="update-open-btn">Открыть релизы</button>
                <button type="button" class="update-banner-close" id="update-close-btn" title="Закрыть">✕</button>
              </div>

              <div class="tg-send-popover" id="tg-send-menu" role="menu" aria-label="Отправить в Telegram">
                <div class="tg-send-header">
                  <span class="tg-send-title-wrap">${ICON_TELEGRAM}<span>Отправить в Telegram</span></span>
                  <span class="discord-status-badge" id="tg-menu-status-badge">Не подключено</span>
                </div>
                <button type="button" class="tg-send-connect-cta" id="tg-menu-connect-cta">Подключить Telegram-бота</button>
                <button type="button" class="tg-hero-btn" id="tg-action-send-music" role="menuitem">
                  <span class="tg-hero-icon">${ICON_NOTES}</span>
                  <span class="tg-hero-text">
                    <span class="tg-hero-title">Отправить трек</span>
                    <span class="tg-hero-sub">Аудиофайл с обложкой и тегами</span>
                  </span>
                </button>
                <div class="tg-section-label">Текст песни</div>
                <div class="tg-lyrics-grid">
                  <button type="button" class="tg-grid-card" id="tg-action-send-lrc" role="menuitem">
                    <div class="tg-grid-card-top">
                      ${ICON_DOWNLOAD}
                      <span class="tg-format-pill">.lrc</span>
                    </div>
                    <span class="tg-grid-card-title">LRC</span>
                    <span class="tg-grid-card-sub">Оригинал</span>
                  </button>
                  <button type="button" class="tg-grid-card" id="tg-action-send-lrc-trans" role="menuitem">
                    <div class="tg-grid-card-top">
                      ${ICON_DOWNLOAD}
                      <span class="tg-format-pill">.lrc</span>
                    </div>
                    <span class="tg-grid-card-title">LRC + перевод</span>
                    <span class="tg-grid-card-sub">С таймингами</span>
                  </button>
                  <button type="button" class="tg-grid-card" id="tg-action-send-text" role="menuitem">
                    <div class="tg-grid-card-top">
                      ${ICON_MORE_ACTIONS}
                      <span class="tg-format-pill">.txt</span>
                    </div>
                    <span class="tg-grid-card-title">Текст</span>
                    <span class="tg-grid-card-sub">Оригинал</span>
                  </button>
                  <button type="button" class="tg-grid-card" id="tg-action-send-text-trans" role="menuitem">
                    <div class="tg-grid-card-top">
                      ${ICON_MORE_ACTIONS}
                      <span class="tg-format-pill">.txt</span>
                    </div>
                    <span class="tg-grid-card-title">Текст + перевод</span>
                    <span class="tg-grid-card-sub">Чистый текст</span>
                  </button>
                </div>
              </div>

              <div class="settings-popover" id="settings-menu" role="menu" aria-label="Настройки">
                <div class="settings-header">Настройки</div>
                <button class="settings-row" id="setting-custom-btn" type="button" role="menuitem">
                  <div class="settings-row-text">
                    <span class="settings-row-title">Кастомизация</span>
                    <span class="settings-row-sub">Палитра темы, цвет текста, свой фон и шрифт</span>
                  </div>
                  <span style="font-size:14px;opacity:0.75;">→</span>
                </button>
                <div class="settings-divider"></div>
                <button class="settings-row" id="setting-autocorrect-row" type="button" role="menuitemcheckbox">
                  <div class="settings-row-text">
                    <span class="settings-row-title">Авто-Корректировка</span>
                    <span class="settings-row-sub">Подстройка под Speedup / Slowed</span>
                  </div>
                  <span class="md3-switch is-on" id="setting-autocorrect-switch"></span>
                </button>
                <button class="settings-row" id="setting-autoscroll-row" type="button" role="menuitemcheckbox">
                  <div class="settings-row-text">
                    <span class="settings-row-title">Автоскролл текста</span>
                    <span class="settings-row-sub">Прокрутка к активной строке</span>
                  </div>
                  <span class="md3-switch is-on" id="setting-autoscroll-switch"></span>
                </button>
                <button class="settings-row" id="setting-theme-row" type="button" role="menuitemcheckbox">
                  <div class="settings-row-text">
                    <span class="settings-row-title">Тёмная тема</span>
                    <span class="settings-row-sub">Оформление окна текста и очереди</span>
                  </div>
                  <span class="md3-switch is-on" id="setting-theme-switch"></span>
                </button>
                <button class="settings-row" id="setting-liriqo-row" type="button" role="menuitemcheckbox">
                  <div class="settings-row-text">
                    <span class="settings-row-title">Поиск через LiriQo</span>
                    <span class="settings-row-sub">Apple Music, NetEase, Unison и др. при нехватке в LRCLIB</span>
                  </div>
                  <span class="md3-switch is-on" id="setting-liriqo-switch"></span>
                </button>
                <button class="settings-row" id="setting-adblock-row" type="button" role="menuitemcheckbox">
                  <div class="settings-row-text">
                    <span class="settings-row-title">Блокировка рекламы</span>
                    <span class="settings-row-sub">Убирает аудиорекламу, баннеры и промо на SoundCloud</span>
                  </div>
                  <span class="md3-switch is-on" id="setting-adblock-switch"></span>
                </button>

                <div class="settings-divider"></div>
                <div class="settings-section-title">Отображение текста</div>
                <div class="settings-inline-block">
                  <span class="settings-sub-label">Размер текста</span>
                  <div class="settings-seg-row" role="group" aria-label="Размер текста">
                    <button type="button" class="settings-seg-btn" id="setting-font-small" data-size="small">Малый</button>
                    <button type="button" class="settings-seg-btn is-active" id="setting-font-medium" data-size="medium">Средний</button>
                    <button type="button" class="settings-seg-btn" id="setting-font-large" data-size="large">Крупный</button>
                  </div>
                </div>
                <button class="settings-row" id="setting-romanize-row" type="button" role="menuitemcheckbox">
                  <div class="settings-row-text">
                    <span class="settings-row-title">Произношение (Романдзи / K-Pop)</span>
                    <span class="settings-row-sub">Чтение под японскими и корейскими строками</span>
                  </div>
                  <span class="md3-switch" id="setting-romanize-switch"></span>
                </button>
                <button class="settings-row" id="setting-karaoke-row" type="button" role="menuitemcheckbox">
                  <div class="settings-row-text">
                    <span class="settings-row-title">Пословное караоке</span>
                    <span class="settings-row-sub">Подсветка слов при воспроизведении</span>
                  </div>
                  <span class="md3-switch is-on" id="setting-karaoke-switch"></span>
                </button>

                <div class="settings-divider"></div>
                <div class="settings-section-title">Перевод текста</div>
                <button class="settings-row" id="setting-trans-enable-row" type="button" role="menuitemcheckbox">
                  <div class="settings-row-text">
                    <span class="settings-row-title">Включить перевод текста</span>
                    <span class="settings-row-sub">Контекстный перевод с сохранением таймингов</span>
                  </div>
                  <span class="md3-switch" id="setting-trans-enable-switch"></span>
                </button>
                <div class="settings-subpanel" id="setting-trans-suboptions">
                  <div class="settings-sub-block">
                    <span class="settings-sub-label">На какой текст переводить</span>
                    <div class="settings-seg-row" role="group" aria-label="На какой текст переводить">
                      <button type="button" class="settings-seg-btn is-wide is-active" id="setting-trans-lang-auto" data-lang="auto" title="Русский текст → EN, другой язык → RU">Автоматически</button>
                      <button type="button" class="settings-seg-btn" id="setting-trans-lang-ru" data-lang="ru">RU</button>
                      <button type="button" class="settings-seg-btn" id="setting-trans-lang-en" data-lang="en">EN</button>
                    </div>
                  </div>
                  <div class="settings-sub-block">
                    <span class="settings-sub-label">Как отображать перевод</span>
                    <div class="settings-seg-row" role="group" aria-label="Как отображать перевод">
                      <button type="button" class="settings-seg-btn is-active" id="setting-trans-mode-under" data-mode="under">Под текстом</button>
                      <button type="button" class="settings-seg-btn" id="setting-trans-mode-full" data-mode="full">Полностью</button>
                    </div>
                  </div>
                </div>

                <div class="settings-divider"></div>
                <div class="settings-section-title">Discord Rich Presence</div>
                <button class="settings-row" id="setting-discord-enable-row" type="button" role="menuitemcheckbox">
                  <div class="settings-row-text">
                    <span class="settings-row-title">DiscordRich</span>
                    <span class="settings-row-sub">Показывать текущий трек в профиле Discord</span>
                  </div>
                  <span class="md3-switch" id="setting-discord-enable-switch"></span>
                </button>
                <div class="settings-subpanel" id="setting-discord-suboptions">
                  <div class="discord-status-row">
                    <span class="discord-status-badge" id="setting-discord-status-badge">Выключено</span>
                    <button type="button" class="ac-mini-btn" id="setting-discord-retry-btn" style="display:none;">Обновить</button>
                  </div>
                  <div class="settings-sub-block">
                    <span class="settings-sub-label">Discord Client ID</span>
                    <input type="text" class="discord-input" id="setting-discord-clientid" placeholder="1573300461900144702" autocomplete="off" spellcheck="false" />
                  </div>
                  <div class="discord-extid-row">
                    <span>ID: <span class="discord-extid-code" id="setting-discord-extid"></span></span>
                    <div style="display:flex;gap:4px;">
                      <button type="button" class="ac-mini-btn" id="setting-discord-tutorial-btn">Инструкция</button>
                      <button type="button" class="ac-mini-btn" id="setting-discord-copy-extid">Копировать ID</button>
                    </div>
                  </div>
                  <button class="settings-row" id="setting-discord-listen-row" type="button" role="menuitemcheckbox" style="padding: 6px 0;">
                    <div class="settings-row-text">
                      <span class="settings-row-title">Кнопка «Слушать на SoundCloud»</span>
                      <span class="settings-row-sub">Ссылка на текущий трек SoundCloud</span>
                    </div>
                    <span class="md3-switch is-on" id="setting-discord-listen-switch"></span>
                  </button>
                  <button class="settings-row" id="setting-discord-project-row" type="button" role="menuitemcheckbox" style="padding: 6px 0;">
                    <div class="settings-row-text">
                      <span class="settings-row-title">Кнопка «SoundLyrics»</span>
                      <span class="settings-row-sub">Ссылка на проект на GitHub</span>
                    </div>
                    <span class="md3-switch is-on" id="setting-discord-project-switch"></span>
                  </button>
                  <button class="settings-row" id="setting-discord-time-row" type="button" role="menuitemcheckbox" style="padding: 6px 0;">
                    <div class="settings-row-text">
                      <span class="settings-row-title">Таймер трека</span>
                      <span class="settings-row-sub">Прогресс воспроизведения в статусе</span>
                    </div>
                    <span class="md3-switch is-on" id="setting-discord-time-switch"></span>
                  </button>
                  <button class="settings-row" id="setting-discord-lyric-row" type="button" role="menuitemcheckbox" style="padding: 6px 0;">
                    <div class="settings-row-text">
                      <span class="settings-row-title">Текущая строка песни</span>
                      <span class="settings-row-sub">Показывать строку текста под исполнителем</span>
                    </div>
                    <span class="md3-switch" id="setting-discord-lyric-switch"></span>
                  </button>
                </div>

                <div class="settings-divider"></div>
                <div class="settings-section-title">Telegram Бот</div>
                <div class="tg-settings-card" id="setting-tg-section">
                  <div class="discord-status-row" style="margin-bottom:10px;">
                    <span class="discord-status-badge" id="setting-tg-status-badge">Не подключено</span>
                  </div>
                  <a class="tg-bot-link" id="setting-tg-open-bot" href="${TELEGRAM_BOT_CONNECT_URL}" target="_blank" rel="noopener noreferrer">
                    ${ICON_TELEGRAM}
                    <span id="setting-tg-open-bot-label">Получить токен в @${DEFAULT_TELEGRAM_BOT_USERNAME}</span>
                  </a>
                  <div class="settings-sub-block">
                    <span class="settings-sub-label">Токен подключения</span>
                    <input type="text" class="discord-input" id="setting-tg-token-input" placeholder="sl_..." autocomplete="off" spellcheck="false" />
                  </div>
                  <div class="tg-settings-actions">
                    <button type="button" class="tg-primary-btn" id="setting-tg-connect-btn">Подключить</button>
                    <button type="button" class="ac-mini-btn" id="setting-tg-disconnect-btn" style="display:none;">Отключить</button>
                  </div>
                  <a class="tg-custom-api-textlink" id="setting-tg-custom-api-link" href="#">Указать свой API сервер</a>
                </div>

                <div class="settings-divider"></div>
                <div class="settings-section-title">Разработчик</div>
                <button class="settings-row is-subitem" id="setting-dev-diag-row" type="button" role="menuitemcheckbox">
                  <div class="settings-row-text">
                    <span class="settings-row-title">Диагностика</span>
                    <span class="settings-row-sub">Показывать кнопку «Диагностика» сверху</span>
                  </div>
                  <span class="md3-switch" id="setting-dev-diag-switch"></span>
                </button>

                <div class="settings-divider"></div>
                <div class="settings-section-title">Обновления</div>
                <div class="settings-inline-block">
                  <div class="discord-status-row">
                    <div class="settings-row-text">
                      <span class="settings-row-title">Последнее обновление</span>
                      <span class="settings-row-sub" id="setting-last-update-sub">Версия 1.0.3</span>
                    </div>
                    <button type="button" class="ac-mini-btn" id="setting-last-update-action">Проверить</button>
                  </div>
                </div>
                <a class="settings-link-row" href="https://github.com/Crone720/SoundLyrics" target="_blank" rel="noopener noreferrer" role="menuitem">
                  <div class="settings-row-text">
                    <span class="settings-row-title">GitHub</span>
                    <span class="settings-row-sub">github.com/Crone720/SoundLyrics</span>
                  </div>
                  <span class="settings-link-arrow">↗</span>
                </a>
                <a class="settings-link-row" href="https://t.me/laguna_vkripa" target="_blank" rel="noopener noreferrer" role="menuitem">
                  <div class="settings-row-text">
                    <span class="settings-row-title">Telegram</span>
                    <span class="settings-row-sub">t.me/laguna_vkripa</span>
                  </div>
                  <span class="settings-link-arrow">↗</span>
                </a>
              </div>
            </footer>
            <div class="discord-toast" id="discord-status-toast" role="status" aria-live="polite">
              <span class="discord-toast-icon" id="discord-toast-icon"></span>
              <span class="discord-toast-text" id="discord-toast-text"></span>
              <button type="button" class="discord-toast-retry" id="discord-toast-retry-btn" style="display:none;">Обновить</button>
              <button type="button" class="discord-toast-close" id="discord-toast-close-btn" title="Закрыть">✕</button>
            </div>
            <div class="tg-api-overlay" id="tg-custom-api-overlay" role="dialog" aria-modal="true" aria-label="Свой API сервер">
              <div class="tg-api-card">
                <div class="tg-api-header">
                  <h3 class="tg-api-heading">Свой API сервер</h3>
                  <button type="button" class="alt-close-btn" id="tg-custom-api-close" title="Закрыть">✕</button>
                </div>
                <p class="tg-api-desc">
                  Укажите URL своего бэкенда SoundLyrics (ветка <b>Backend</b>). Расширение проверит <code>/v1/health</code> и автоматически подставит вашего Telegram-бота.
                </p>
                <div class="settings-sub-block">
                  <span class="settings-sub-label">URL сервера</span>
                  <input type="text" class="discord-input" id="tg-custom-api-input" placeholder="https://scapi.runs-at.dev" autocomplete="off" spellcheck="false" />
                </div>
                <div class="tg-api-status" id="tg-custom-api-status"></div>
                <div class="tg-settings-actions" style="margin-top:0;">
                  <button type="button" class="tg-primary-btn" id="tg-custom-api-check-btn">Проверить и применить</button>
                </div>
                <div class="tg-api-footer">
                  <button type="button" class="ac-mini-btn" id="tg-custom-api-ext-btn">Открыть chrome://extensions</button>
                  <a class="tg-custom-api-textlink" id="tg-custom-api-reset-link" href="#" style="margin-top:0;">Сбросить по умолчанию</a>
                </div>
              </div>
            </div>
            <div class="discord-tut-overlay" id="discord-tut-overlay" role="dialog" aria-modal="true" aria-label="Инструкция по настройке Discord Rich Presence">
              <div class="discord-tut-card">
                <div class="discord-tut-header">
                  <h3 class="discord-tut-heading">Настройка Discord Rich Presence</h3>
                  <button type="button" class="alt-close-btn" id="discord-tut-close" title="Закрыть">✕</button>
                </div>
                <div class="discord-tut-stepper" id="discord-tut-stepper">
                  <button type="button" class="discord-tut-pill is-active" data-step="0">1</button>
                  <span class="discord-tut-arrow">→</span>
                  <button type="button" class="discord-tut-pill" data-step="1">2</button>
                  <span class="discord-tut-arrow">→</span>
                  <button type="button" class="discord-tut-pill" data-step="2">3</button>
                  <span class="discord-tut-arrow">→</span>
                  <button type="button" class="discord-tut-pill" data-step="3">4</button>
                </div>
                <div class="discord-tut-illus" id="discord-tut-illus"></div>
                <h4 class="discord-tut-title" id="discord-tut-title"></h4>
                <p class="discord-tut-desc" id="discord-tut-desc"></p>
                <div class="discord-tut-footer">
                  <span class="discord-tut-counter" id="discord-tut-counter">Шаг 1 из 4</span>
                  <div class="discord-tut-btns">
                    <button type="button" class="discord-tut-btn" id="discord-tut-prev">Назад</button>
                    <button type="button" class="discord-tut-btn is-primary" id="discord-tut-next">Далее →</button>
                  </div>
                </div>
              </div>
            </div>
            <div class="search-tut-overlay" id="search-tut-overlay" role="dialog" aria-modal="true" aria-label="Гайд по поиску текстов">
              <div class="search-tut-card">
                <div class="search-tut-header">
                  <div class="search-tut-title-wrap">
                    <h3 class="search-tut-heading">Поиск текстов</h3>
                    <p class="search-tut-sub">Быстрая шпаргалка по тегам и запросам</p>
                  </div>
                  <button type="button" class="alt-close-btn" id="search-tut-close" title="Закрыть">✕</button>
                </div>

                <div>
                  <div class="search-tut-sec-label">Чем отличаются форматы</div>
                  <div class="search-tut-grid">
                    <div class="search-tut-tile is-karaoke">
                      <div><span class="search-type-pill is-karaoke">Karaoke</span></div>
                      <div class="search-tut-preview">
                        <div class="search-tut-karaoke-line"><span class="is-lit">Пой по</span> <span class="is-dim">словам</span></div>
                      </div>
                      <div class="search-tut-tile-desc"><strong>Пословное</strong>Подсветка бежит по каждому слову</div>
                    </div>
                    <div class="search-tut-tile">
                      <div><span class="search-type-pill is-synced">Synced</span></div>
                      <div class="search-tut-preview">
                        <div class="search-tut-sync-active">● Текущая строка</div>
                        <div class="search-tut-sync-dim">Следующая строка</div>
                      </div>
                      <div class="search-tut-tile-desc"><strong>По строкам</strong>Скролл и перемотка по клику</div>
                    </div>
                    <div class="search-tut-tile">
                      <div><span class="search-type-pill is-plain">Plain</span></div>
                      <div class="search-tut-preview">
                        <div class="search-tut-plain-line">Обычный текст</div>
                        <div class="search-tut-plain-line">без таймингов</div>
                      </div>
                      <div class="search-tut-tile-desc"><strong>Статичный</strong>Просто слова песни списком</div>
                    </div>
                  </div>
                </div>

                <div>
                  <div class="search-tut-sec-label">Как искать правильно</div>
                  <div class="search-tut-tips">
                    <div class="search-tut-tip">
                      <span class="search-tut-bullet">✓</span>
                      <div>
                        <strong>Название или «Автор — Название»</strong><br />
                        Убирайте лишние теги вроде <em>(feat.)</em>, <em>[remix]</em> и <em>slowed</em>.
                        <div class="search-tut-chips">
                          <span class="search-tut-ex-chip">ток</span>
                          <span class="search-tut-ex-chip">zhanulka ток</span>
                        </div>
                      </div>
                    </div>
                    <div class="search-tut-tip">
                      <span class="search-tut-bullet is-bad">✕</span>
                      <div>
                        <strong>Не вводите строчки из песни</strong><br />
                        Базы LRCLIB и LiriQo ищут только по названию трека и имени исполнителя.
                        <div class="search-tut-chips">
                          <span class="search-tut-ex-chip is-bad">слова из припева</span>
                          <span class="search-tut-ex-chip is-bad">название (slowed + reverb)</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div class="search-tut-footer">
                  <button type="button" class="md3-filled-btn" id="search-tut-done">Понятно</button>
                </div>
              </div>
            </div>
            <div class="custom-overlay" id="custom-overlay" role="dialog" aria-modal="true" aria-label="Кастомизация">
              <div class="custom-card">
                <div class="custom-header">
                  <div class="custom-header-title">
                    <h3>Кастомизация</h3>
                    <span>Соберите свою тему, настройте цвет текста, шрифт и фон</span>
                  </div>
                  <div class="custom-header-actions">
                    <button type="button" class="custom-tonal-btn" id="custom-reset-btn">Сбросить всё</button>
                    <button type="button" class="alt-close-btn" id="custom-close-btn" title="Закрыть">✕</button>
                  </div>
                </div>
                <div class="custom-body">
                  <div class="custom-sidebar">
                    <div class="custom-section">
                      <div class="custom-sec-head">
                        <div>
                          <div class="custom-sec-title">Палитра темы</div>
                          <div class="custom-sec-sub">Генерирует цвета всего интерфейса</div>
                        </div>
                        <button type="button" class="md3-switch" id="custom-theme-enable-switch" aria-label="Включить свою палитру темы"></button>
                      </div>
                      <div class="custom-wheel-wrap">
                        <div class="custom-wheel-box" id="custom-theme-wheel-box">
                          <canvas class="custom-wheel-canvas" id="custom-theme-wheel" width="136" height="136"></canvas>
                          <div class="custom-wheel-cursor" id="custom-theme-cursor"></div>
                        </div>
                        <div class="custom-wheel-info">
                          <span class="custom-sec-sub">Выбранный оттенок</span>
                          <span class="custom-hex-pill" id="custom-theme-hex">Стандартная MD3</span>
                          <span class="custom-sec-sub">Крутите круг — тема перестроится автоматически</span>
                        </div>
                      </div>
                    </div>

                    <div class="custom-section">
                      <div class="custom-sec-head">
                        <div>
                          <div class="custom-sec-title">Цвет текста песен</div>
                          <div class="custom-sec-sub">Отдельная палитра для строк</div>
                        </div>
                        <button type="button" class="md3-switch" id="custom-text-enable-switch" aria-label="Включить свой цвет текста"></button>
                      </div>
                      <div class="custom-wheel-wrap" id="custom-text-wheel-wrap" style="display:none;">
                        <div class="custom-wheel-box is-small" id="custom-text-wheel-box">
                          <canvas class="custom-wheel-canvas" id="custom-text-wheel" width="118" height="118"></canvas>
                          <div class="custom-wheel-cursor" id="custom-text-cursor"></div>
                        </div>
                        <div class="custom-wheel-info">
                          <span class="custom-sec-sub">Цвет текста</span>
                          <span class="custom-hex-pill" id="custom-text-hex">От темы</span>
                          <div class="custom-slider-row">
                            <div class="custom-slider-head"><span>Яркость</span></div>
                            <input type="range" class="custom-range" id="custom-text-lightness" min="30" max="92" value="78" />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div class="custom-section">
                      <div class="custom-sec-head">
                        <div>
                          <div class="custom-sec-title">Виниловый диск</div>
                          <div class="custom-sec-sub">Крутящаяся пластинка возле обложки</div>
                        </div>
                        <button type="button" class="md3-switch is-on" id="custom-vinyl-enable-switch" aria-label="Показывать виниловый диск"></button>
                      </div>
                      <div class="custom-sec-head">
                        <div class="custom-sec-sub">Свой цвет серединки пластинки</div>
                        <button type="button" class="md3-switch" id="custom-vinyl-color-switch" aria-label="Включить свой цвет пластинки"></button>
                      </div>
                      <div class="custom-wheel-wrap" id="custom-vinyl-wheel-wrap" style="display:none;">
                        <div class="custom-wheel-box is-small" id="custom-vinyl-wheel-box">
                          <canvas class="custom-wheel-canvas" id="custom-vinyl-wheel" width="118" height="118"></canvas>
                          <div class="custom-wheel-cursor" id="custom-vinyl-cursor"></div>
                        </div>
                        <div class="custom-wheel-info">
                          <span class="custom-sec-sub">Цвет пластинки</span>
                          <span class="custom-hex-pill" id="custom-vinyl-hex">От темы</span>
                          <div class="custom-slider-row">
                            <div class="custom-slider-head"><span>Яркость</span></div>
                            <input type="range" class="custom-range" id="custom-vinyl-lightness" min="30" max="88" value="58" />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div class="custom-section">
                      <div class="custom-sec-head">
                        <div>
                          <div class="custom-sec-title">Шрифт</div>
                          <div class="custom-sec-sub">Встроенный или свой файл (.ttf, .otf, .woff2)</div>
                        </div>
                      </div>
                      <div class="custom-chips-row" id="custom-font-chips">
                        <button type="button" class="custom-font-chip is-active" data-font="system">Системный</button>
                        <button type="button" class="custom-font-chip" data-font="inter">Inter</button>
                        <button type="button" class="custom-font-chip" data-font="serif">Serif</button>
                        <button type="button" class="custom-font-chip" data-font="mono">Mono</button>
                        <button type="button" class="custom-font-chip" data-font="custom" id="custom-font-custom-btn" style="display:none;">Свой шрифт</button>
                      </div>
                      <div class="custom-btn-row">
                        <input type="file" id="custom-font-file" accept=".ttf,.otf,.woff,.woff2" style="display:none;" />
                        <button type="button" class="custom-tonal-btn" id="custom-font-upload-btn">Загрузить шрифт</button>
                        <button type="button" class="custom-tonal-btn is-danger" id="custom-font-clear-btn" style="display:none;">Удалить</button>
                      </div>
                    </div>

                    <div class="custom-section">
                      <div class="custom-sec-head">
                        <div>
                          <div class="custom-sec-title">Кастомный фон</div>
                          <div class="custom-sec-sub">Картинка или GIF, положение, размер, прозрачность</div>
                        </div>
                      </div>
                      <div class="custom-btn-row">
                        <input type="file" id="custom-bg-file" accept="image/*,.gif" style="display:none;" />
                        <button type="button" class="custom-tonal-btn" id="custom-bg-upload-btn">Загрузить фон</button>
                        <button type="button" class="custom-tonal-btn is-danger" id="custom-bg-clear-btn" style="display:none;">Удалить фон</button>
                      </div>
                      <div class="custom-url-row">
                        <input type="url" class="custom-url-input" id="custom-bg-url-input" placeholder="Ссылка https://... (GIF / фото)" />
                        <button type="button" class="custom-tonal-btn" id="custom-bg-url-apply">Ок</button>
                      </div>
                      <div class="custom-bg-controls" id="custom-bg-controls" style="display:none;">
                        <div class="custom-slider-row">
                          <div class="custom-slider-head"><span>Режим размера</span></div>
                          <select class="custom-select" id="custom-bg-size-mode">
                            <option value="cover">Заполнить (Cover)</option>
                            <option value="contain">Вместить (Contain)</option>
                            <option value="custom">Свой масштаб (%)</option>
                          </select>
                        </div>
                        <div class="custom-slider-row" id="custom-bg-scale-row" style="display:none;">
                          <div class="custom-slider-head"><span>Масштаб</span><span id="custom-bg-scale-val">100%</span></div>
                          <input type="range" class="custom-range" id="custom-bg-scale" min="50" max="250" value="100" />
                        </div>
                        <div class="custom-slider-row">
                          <div class="custom-slider-head"><span>Положение по горизонтали</span><span id="custom-bg-posx-val">50%</span></div>
                          <input type="range" class="custom-range" id="custom-bg-posx" min="0" max="100" value="50" />
                        </div>
                        <div class="custom-slider-row">
                          <div class="custom-slider-head"><span>Положение по вертикали</span><span id="custom-bg-posy-val">50%</span></div>
                          <input type="range" class="custom-range" id="custom-bg-posy" min="0" max="100" value="50" />
                        </div>
                        <div class="custom-slider-row">
                          <div class="custom-slider-head"><span>Прозрачность фона</span><span id="custom-bg-opacity-val">35%</span></div>
                          <input type="range" class="custom-range" id="custom-bg-opacity" min="0" max="100" value="35" />
                        </div>
                        <div class="custom-slider-row">
                          <div class="custom-slider-head"><span>Размытие (Blur)</span><span id="custom-bg-blur-val">6px</span></div>
                          <input type="range" class="custom-range" id="custom-bg-blur" min="0" max="24" value="6" />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div class="custom-preview-col">
                    <div class="custom-preview-label">Предпросмотр</div>
                    <div class="custom-preview-stage" id="custom-preview-stage">
                      <div class="custom-preview-bg" id="custom-preview-bg"></div>
                      <div class="custom-preview-window">
                        <div class="custom-preview-topbar">
                          <div class="custom-preview-track">
                            <span>Hennessy &amp; Sailor Moon</span>
                          </div>
                          <span class="custom-preview-badge">Karaoke</span>
                        </div>
                        <div class="custom-preview-lyrics">
                          <div class="custom-prev-line">I can be your savior</div>
                          <div class="custom-prev-line is-active">
                            Everything that <span class="is-dim">we've been through</span>
                            <span class="custom-prev-trans">Всё, через что мы прошли</span>
                          </div>
                          <div class="custom-prev-line">Don't let go tonight</div>
                        </div>
                        <div class="custom-preview-bar">
                          <div class="custom-preview-art-wrap">
                            <div class="custom-preview-art-box">${ICON_NOTES}</div>
                            <span class="custom-preview-vinyl" id="custom-preview-vinyl">${ICON_VINYL_DISC}</span>
                          </div>
                          <span class="custom-preview-play">▶</span>
                          <div class="custom-preview-progress"><div class="custom-preview-progress-fill"></div></div>
                          <span style="font-size:11px;opacity:0.75;">02:23</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    els = {
      root: shadowRoot.getElementById('md3-root'),
      scrim: shadowRoot.getElementById('md3-scrim'),
      dialog: shadowRoot.getElementById('md3-dialog'),
      queueCount: shadowRoot.getElementById('queue-count'),
      queueRefreshBtn: shadowRoot.getElementById('queue-refresh-btn'),
      queueCollapseBtn: shadowRoot.getElementById('queue-collapse-btn'),
      queueExpandBtn: shadowRoot.getElementById('queue-expand-btn'),
      queueList: shadowRoot.getElementById('queue-list'),
      lyricsTitle: shadowRoot.getElementById('lyrics-title'),
      lyricsArtist: shadowRoot.getElementById('lyrics-artist'),
      lyricsBadge: shadowRoot.getElementById('lyrics-source-badge'),
      autocorrectBtn: shadowRoot.getElementById('autocorrect-btn'),
      autocorrectLabel: shadowRoot.getElementById('autocorrect-label'),
      diagToggleBtn: shadowRoot.getElementById('diag-toggle-btn'),
      diagDrawer: shadowRoot.getElementById('diagnostics-drawer'),
      diagDebugBtn: shadowRoot.getElementById('diag-debug-btn'),
      diagGrid: shadowRoot.getElementById('diag-grid'),
      diagSegments: shadowRoot.getElementById('diag-segments'),
      diagLogs: shadowRoot.getElementById('diag-logs'),
      autoscrollBtn: shadowRoot.getElementById('autoscroll-btn'),
      altLyricsBtn: shadowRoot.getElementById('alt-lyrics-btn'),
      alternativesPanel: shadowRoot.getElementById('alternatives-panel'),
      altTitle: shadowRoot.getElementById('alt-title'),
      altCloseBtn: shadowRoot.getElementById('alt-close-btn'),
      altList: shadowRoot.getElementById('alt-list'),
      searchToggleBtn: shadowRoot.getElementById('search-toggle-btn'),
      actionsWrap: shadowRoot.getElementById('lyrics-actions-wrap'),
      actionsBtn: shadowRoot.getElementById('lyrics-actions-btn'),
      actionsPopover: shadowRoot.getElementById('lyrics-actions-popover'),
      actionCopyLyrics: shadowRoot.getElementById('action-copy-lyrics'),
      actionExportOrigLrc: shadowRoot.getElementById('action-export-orig-lrc'),
      actionExportTransLrc: shadowRoot.getElementById('action-export-trans-lrc'),
      searchBar: shadowRoot.getElementById('lyrics-search-bar'),
      searchSrcAll: shadowRoot.getElementById('search-src-all'),
      searchSrcLrclib: shadowRoot.getElementById('search-src-lrclib'),
      searchSrcLiriqo: shadowRoot.getElementById('search-src-liriqo'),
      searchInput: shadowRoot.getElementById('search-input'),
      searchClearBtn: shadowRoot.getElementById('search-clear-btn'),
      searchHelpBtn: shadowRoot.getElementById('search-help-btn'),
      searchSubmitBtn: shadowRoot.getElementById('search-submit-btn'),
      searchResults: shadowRoot.getElementById('search-results-list'),
      searchTutOverlay: shadowRoot.getElementById('search-tut-overlay'),
      searchTutClose: shadowRoot.getElementById('search-tut-close'),
      searchTutDone: shadowRoot.getElementById('search-tut-done'),
      lyricsScroll: shadowRoot.getElementById('lyrics-scroll'),
      bpArtBox: shadowRoot.getElementById('bp-art-box'),
      bpArt: shadowRoot.getElementById('bp-art'),
      coverShowcasePane: shadowRoot.getElementById('cover-showcase-pane'),
      coverBackBtn: shadowRoot.getElementById('cover-back-btn'),
      coverArtWrap: shadowRoot.getElementById('cover-art-wrap'),
      coverArtImg: shadowRoot.getElementById('cover-art-img'),
      coverVinylDisc: shadowRoot.getElementById('cover-vinyl-disc'),
      coverTitle: shadowRoot.getElementById('cover-title'),
      coverArtist: shadowRoot.getElementById('cover-artist'),
      coverLikeTrackBtn: shadowRoot.getElementById('cover-like-track-btn'),
      coverLikePlaylistBtn: shadowRoot.getElementById('cover-like-playlist-btn'),
      coverPrev: shadowRoot.getElementById('cover-prev'),
      coverPlay: shadowRoot.getElementById('cover-play'),
      coverNext: shadowRoot.getElementById('cover-next'),
      coverTimeCur: shadowRoot.getElementById('cover-time-cur'),
      coverTimeDur: shadowRoot.getElementById('cover-time-dur'),
      coverSlider: shadowRoot.getElementById('cover-slider'),
      coverSliderFill: shadowRoot.getElementById('cover-slider-fill'),
      bpLikeTrackBtn: shadowRoot.getElementById('bp-like-track-btn'),
      bpLikePlaylistBtn: shadowRoot.getElementById('bp-like-playlist-btn'),
      bpTitle: shadowRoot.getElementById('bp-title'),
      bpArtist: shadowRoot.getElementById('bp-artist'),
      bpPrev: shadowRoot.getElementById('bp-prev'),
      bpPlay: shadowRoot.getElementById('bp-play'),
      bpNext: shadowRoot.getElementById('bp-next'),
      bpTimeCur: shadowRoot.getElementById('bp-time-cur'),
      bpTimeDur: shadowRoot.getElementById('bp-time-dur'),
      bpSlider: shadowRoot.getElementById('bp-slider'),
      bpSliderFill: shadowRoot.getElementById('bp-slider-fill'),
      bpVolume: shadowRoot.getElementById('bp-volume'),
      bpVolBtn: shadowRoot.getElementById('bp-vol-btn'),
      bpVolFill: shadowRoot.getElementById('bp-vol-fill'),
      bpVolThumb: shadowRoot.getElementById('bp-vol-thumb'),
      bpVolRange: shadowRoot.getElementById('bp-vol-range'),
      translateBtn: shadowRoot.getElementById('translate-btn'),
      toast: shadowRoot.getElementById('lyrics-toast'),
      toastMsg: shadowRoot.getElementById('lyrics-toast-msg'),
      toastAction: shadowRoot.getElementById('lyrics-toast-action'),
      updateBanner: shadowRoot.getElementById('update-banner'),
      updateBannerText: shadowRoot.getElementById('update-banner-text'),
      updateOpenBtn: shadowRoot.getElementById('update-open-btn'),
      updateCloseBtn: shadowRoot.getElementById('update-close-btn'),
      discordToast: shadowRoot.getElementById('discord-status-toast'),
      discordToastIcon: shadowRoot.getElementById('discord-toast-icon'),
      discordToastText: shadowRoot.getElementById('discord-toast-text'),
      discordToastRetryBtn: shadowRoot.getElementById('discord-toast-retry-btn'),
      discordToastCloseBtn: shadowRoot.getElementById('discord-toast-close-btn'),
      discordTutOverlay: shadowRoot.getElementById('discord-tut-overlay'),
      discordTutClose: shadowRoot.getElementById('discord-tut-close'),
      discordTutStepper: shadowRoot.getElementById('discord-tut-stepper'),
      discordTutIllus: shadowRoot.getElementById('discord-tut-illus'),
      discordTutTitle: shadowRoot.getElementById('discord-tut-title'),
      discordTutDesc: shadowRoot.getElementById('discord-tut-desc'),
      discordTutCounter: shadowRoot.getElementById('discord-tut-counter'),
      discordTutPrev: shadowRoot.getElementById('discord-tut-prev'),
      discordTutNext: shadowRoot.getElementById('discord-tut-next'),
      settingDiscordTutorialBtn: shadowRoot.getElementById('setting-discord-tutorial-btn'),
      settingCustomBtn: shadowRoot.getElementById('setting-custom-btn'),
      customBgLayer: shadowRoot.getElementById('custom-bg-layer'),
      customOverlay: shadowRoot.getElementById('custom-overlay'),
      customCloseBtn: shadowRoot.getElementById('custom-close-btn'),
      customResetBtn: shadowRoot.getElementById('custom-reset-btn'),
      customThemeEnableSwitch: shadowRoot.getElementById('custom-theme-enable-switch'),
      customThemeWheel: shadowRoot.getElementById('custom-theme-wheel'),
      customThemeCursor: shadowRoot.getElementById('custom-theme-cursor'),
      customThemeHex: shadowRoot.getElementById('custom-theme-hex'),
      customTextEnableSwitch: shadowRoot.getElementById('custom-text-enable-switch'),
      customTextWheelWrap: shadowRoot.getElementById('custom-text-wheel-wrap'),
      customTextWheel: shadowRoot.getElementById('custom-text-wheel'),
      customTextCursor: shadowRoot.getElementById('custom-text-cursor'),
      customTextHex: shadowRoot.getElementById('custom-text-hex'),
      customTextLightness: shadowRoot.getElementById('custom-text-lightness'),
      customFontChips: shadowRoot.getElementById('custom-font-chips'),
      customFontCustomBtn: shadowRoot.getElementById('custom-font-custom-btn'),
      customFontFile: shadowRoot.getElementById('custom-font-file'),
      customFontUploadBtn: shadowRoot.getElementById('custom-font-upload-btn'),
      customFontClearBtn: shadowRoot.getElementById('custom-font-clear-btn'),
      customBgFile: shadowRoot.getElementById('custom-bg-file'),
      customBgUploadBtn: shadowRoot.getElementById('custom-bg-upload-btn'),
      customBgClearBtn: shadowRoot.getElementById('custom-bg-clear-btn'),
      customBgUrlInput: shadowRoot.getElementById('custom-bg-url-input'),
      customBgUrlApply: shadowRoot.getElementById('custom-bg-url-apply'),
      customBgControls: shadowRoot.getElementById('custom-bg-controls'),
      customBgSizeSelect: shadowRoot.getElementById('custom-bg-size-mode'),
      customBgScaleRow: shadowRoot.getElementById('custom-bg-scale-row'),
      customBgScaleInput: shadowRoot.getElementById('custom-bg-scale'),
      customBgScaleVal: shadowRoot.getElementById('custom-bg-scale-val'),
      customBgPosXInput: shadowRoot.getElementById('custom-bg-posx'),
      customBgPosXVal: shadowRoot.getElementById('custom-bg-posx-val'),
      customBgPosYInput: shadowRoot.getElementById('custom-bg-posy'),
      customBgPosYVal: shadowRoot.getElementById('custom-bg-posy-val'),
      customBgOpacityInput: shadowRoot.getElementById('custom-bg-opacity'),
      customBgOpacityVal: shadowRoot.getElementById('custom-bg-opacity-val'),
      customBgBlurInput: shadowRoot.getElementById('custom-bg-blur'),
      customBgBlurVal: shadowRoot.getElementById('custom-bg-blur-val'),
      customPreviewStage: shadowRoot.getElementById('custom-preview-stage'),
      customPreviewBg: shadowRoot.getElementById('custom-preview-bg'),
      bpVinylDisc: shadowRoot.getElementById('bp-vinyl-disc'),
      customVinylEnableSwitch: shadowRoot.getElementById('custom-vinyl-enable-switch'),
      customVinylColorSwitch: shadowRoot.getElementById('custom-vinyl-color-switch'),
      customVinylWheelWrap: shadowRoot.getElementById('custom-vinyl-wheel-wrap'),
      customVinylWheel: shadowRoot.getElementById('custom-vinyl-wheel'),
      customVinylCursor: shadowRoot.getElementById('custom-vinyl-cursor'),
      customVinylHex: shadowRoot.getElementById('custom-vinyl-hex'),
      customVinylLightness: shadowRoot.getElementById('custom-vinyl-lightness'),
      customPreviewVinyl: shadowRoot.getElementById('custom-preview-vinyl'),
      settingsBtn: shadowRoot.getElementById('settings-btn'),
      settingsMenu: shadowRoot.getElementById('settings-menu'),
      settingAutocorrectRow: shadowRoot.getElementById('setting-autocorrect-row'),
      settingAutocorrectSwitch: shadowRoot.getElementById('setting-autocorrect-switch'),
      settingAutoscrollRow: shadowRoot.getElementById('setting-autoscroll-row'),
      settingAutoscrollSwitch: shadowRoot.getElementById('setting-autoscroll-switch'),
      settingThemeRow: shadowRoot.getElementById('setting-theme-row'),
      settingThemeSwitch: shadowRoot.getElementById('setting-theme-switch'),
      settingLiriqoRow: shadowRoot.getElementById('setting-liriqo-row'),
      settingLiriqoSwitch: shadowRoot.getElementById('setting-liriqo-switch'),
      settingAdblockRow: shadowRoot.getElementById('setting-adblock-row'),
      settingAdblockSwitch: shadowRoot.getElementById('setting-adblock-switch'),
      settingFontSmall: shadowRoot.getElementById('setting-font-small'),
      settingFontMedium: shadowRoot.getElementById('setting-font-medium'),
      settingFontLarge: shadowRoot.getElementById('setting-font-large'),
      settingRomanizeRow: shadowRoot.getElementById('setting-romanize-row'),
      settingRomanizeSwitch: shadowRoot.getElementById('setting-romanize-switch'),
      settingKaraokeRow: shadowRoot.getElementById('setting-karaoke-row'),
      settingKaraokeSwitch: shadowRoot.getElementById('setting-karaoke-switch'),
      settingTransEnableRow: shadowRoot.getElementById('setting-trans-enable-row'),
      settingTransEnableSwitch: shadowRoot.getElementById('setting-trans-enable-switch'),
      settingTransSuboptions: shadowRoot.getElementById('setting-trans-suboptions'),
      settingTransLangAuto: shadowRoot.getElementById('setting-trans-lang-auto'),
      settingTransLangRu: shadowRoot.getElementById('setting-trans-lang-ru'),
      settingTransLangEn: shadowRoot.getElementById('setting-trans-lang-en'),
      settingTransModeUnder: shadowRoot.getElementById('setting-trans-mode-under'),
      settingTransModeFull: shadowRoot.getElementById('setting-trans-mode-full'),
      settingDiscordEnableRow: shadowRoot.getElementById('setting-discord-enable-row'),
      settingDiscordEnableSwitch: shadowRoot.getElementById('setting-discord-enable-switch'),
      settingDiscordSuboptions: shadowRoot.getElementById('setting-discord-suboptions'),
      settingDiscordStatusBadge: shadowRoot.getElementById('setting-discord-status-badge'),
      settingDiscordRetryBtn: shadowRoot.getElementById('setting-discord-retry-btn'),
      settingDiscordClientId: shadowRoot.getElementById('setting-discord-clientid'),
      settingDiscordExtId: shadowRoot.getElementById('setting-discord-extid'),
      settingDiscordCopyExtId: shadowRoot.getElementById('setting-discord-copy-extid'),
      settingDiscordListenRow: shadowRoot.getElementById('setting-discord-listen-row'),
      settingDiscordListenSwitch: shadowRoot.getElementById('setting-discord-listen-switch'),
      settingDiscordProjectRow: shadowRoot.getElementById('setting-discord-project-row'),
      settingDiscordProjectSwitch: shadowRoot.getElementById('setting-discord-project-switch'),
      settingDiscordTimeRow: shadowRoot.getElementById('setting-discord-time-row'),
      settingDiscordTimeSwitch: shadowRoot.getElementById('setting-discord-time-switch'),
      settingDiscordLyricRow: shadowRoot.getElementById('setting-discord-lyric-row'),
      settingDiscordLyricSwitch: shadowRoot.getElementById('setting-discord-lyric-switch'),
      settingDevDiagRow: shadowRoot.getElementById('setting-dev-diag-row'),
      settingDevDiagSwitch: shadowRoot.getElementById('setting-dev-diag-switch'),
      settingLastUpdateSub: shadowRoot.getElementById('setting-last-update-sub'),
      settingLastUpdateAction: shadowRoot.getElementById('setting-last-update-action'),
      tgSendBtn: shadowRoot.getElementById('tg-send-btn'),
      tgSendMenu: shadowRoot.getElementById('tg-send-menu'),
      tgMenuStatusBadge: shadowRoot.getElementById('tg-menu-status-badge'),
      tgMenuConnectCta: shadowRoot.getElementById('tg-menu-connect-cta'),
      tgActionSendMusic: shadowRoot.getElementById('tg-action-send-music'),
      tgActionSendLrc: shadowRoot.getElementById('tg-action-send-lrc'),
      tgActionSendLrcTrans: shadowRoot.getElementById('tg-action-send-lrc-trans'),
      tgActionSendText: shadowRoot.getElementById('tg-action-send-text'),
      tgActionSendTextTrans: shadowRoot.getElementById('tg-action-send-text-trans'),
      settingTgSection: shadowRoot.getElementById('setting-tg-section'),
      settingTgStatusBadge: shadowRoot.getElementById('setting-tg-status-badge'),
      settingTgOpenBot: shadowRoot.getElementById('setting-tg-open-bot'),
      settingTgOpenBotLabel: shadowRoot.getElementById('setting-tg-open-bot-label'),
      settingTgTokenInput: shadowRoot.getElementById('setting-tg-token-input'),
      settingTgConnectBtn: shadowRoot.getElementById('setting-tg-connect-btn'),
      settingTgDisconnectBtn: shadowRoot.getElementById('setting-tg-disconnect-btn'),
      settingTgCustomApiLink: shadowRoot.getElementById('setting-tg-custom-api-link'),
      tgCustomApiOverlay: shadowRoot.getElementById('tg-custom-api-overlay'),
      tgCustomApiClose: shadowRoot.getElementById('tg-custom-api-close'),
      tgCustomApiInput: shadowRoot.getElementById('tg-custom-api-input'),
      tgCustomApiStatus: shadowRoot.getElementById('tg-custom-api-status'),
      tgCustomApiCheckBtn: shadowRoot.getElementById('tg-custom-api-check-btn'),
      tgCustomApiExtBtn: shadowRoot.getElementById('tg-custom-api-ext-btn'),
      tgCustomApiResetLink: shadowRoot.getElementById('tg-custom-api-reset-link'),
      themeBtn: shadowRoot.getElementById('theme-btn'),
      closeBtn: shadowRoot.getElementById('close-btn')
    };

    if (chrome.runtime?.getURL && els.translateBtn) {
      fetch(chrome.runtime.getURL('icons/translation.svg'))
        .then((r) => (r.ok ? r.text() : ''))
        .then((svgText) => {
          if (!svgText || !els.translateBtn) return;
          const doc = new DOMParser().parseFromString(svgText, 'image/svg+xml');
          const svgEl = doc.querySelector('svg');
          if (svgEl && !doc.querySelector('parsererror')) {
            els.translateBtn.replaceChildren(document.importNode(svgEl, true));
          }
        })
        .catch(() => {});
    }

    els.bpArt.addEventListener('error', () => {
      if (state.track.artworkThumb && els.bpArt.src !== state.track.artworkThumb) {
        els.bpArt.src = state.track.artworkThumb;
      } else {
        els.bpArt.style.display = 'none';
      }
    });
    els.bpArt.addEventListener('load', () => {
      els.bpArt.style.display = 'block';
    });

    const applyFocusModeUI = () => {
      els.dialog?.classList.toggle('is-focus-mode', Boolean(state.queueHidden));
      if (els.queueCollapseBtn) {
        els.queueCollapseBtn.title = state.queueHidden
          ? 'Показать очередь'
          : 'Скрыть очередь (режим фокуса)';
      }
    };

    const applyFontSizeUI = () => {
      if (!els.lyricsScroll) return;
      els.lyricsScroll.classList.toggle('is-font-small', state.lyricsFontSize === 'small');
      els.lyricsScroll.classList.toggle('is-font-large', state.lyricsFontSize === 'large');
    };

    const updateSettingsSwitchesUI = () => {
      els.settingAutocorrectSwitch?.classList.toggle('is-on', Boolean(state.autoCorrect));
      els.settingAutoscrollSwitch?.classList.toggle('is-on', Boolean(state.autoScroll));
      els.settingThemeSwitch?.classList.toggle('is-on', state.theme === 'dark');
      els.settingLiriqoSwitch?.classList.toggle('is-on', Boolean(state.useLiriQoFallback));
      els.settingAdblockSwitch?.classList.toggle('is-on', Boolean(state.adblockEnabled));
      els.settingFontSmall?.classList.toggle('is-active', state.lyricsFontSize === 'small');
      els.settingFontMedium?.classList.toggle('is-active', state.lyricsFontSize === 'medium');
      els.settingFontLarge?.classList.toggle('is-active', state.lyricsFontSize === 'large');
      els.settingRomanizeSwitch?.classList.toggle('is-on', Boolean(state.romanizeEnabled));
      els.settingKaraokeSwitch?.classList.toggle('is-on', Boolean(state.karaokeEnabled));
      els.settingTransEnableSwitch?.classList.toggle('is-on', Boolean(state.translationEnabled));
      els.settingTransSuboptions?.classList.toggle('is-open', Boolean(state.translationEnabled));
      els.settingTransLangAuto?.classList.toggle('is-active', state.translationLang === 'auto');
      els.settingTransLangRu?.classList.toggle('is-active', state.translationLang === 'ru');
      els.settingTransLangEn?.classList.toggle('is-active', state.translationLang === 'en');
      els.settingTransModeUnder?.classList.toggle('is-active', state.translationMode === 'under');
      els.settingTransModeFull?.classList.toggle('is-active', state.translationMode === 'full');
      els.settingDiscordEnableSwitch?.classList.toggle('is-on', Boolean(state.discordEnabled));
      els.settingDiscordSuboptions?.classList.toggle('is-open', Boolean(state.discordEnabled));
      els.settingDiscordListenSwitch?.classList.toggle('is-on', Boolean(state.discordShowListenBtn));
      els.settingDiscordProjectSwitch?.classList.toggle('is-on', Boolean(state.discordShowProjectBtn));
      els.settingDiscordTimeSwitch?.classList.toggle('is-on', Boolean(state.discordShowTimestamps));
      els.settingDiscordLyricSwitch?.classList.toggle('is-on', Boolean(state.discordShowLyricLine));
      if (els.settingDiscordClientId && els.settingDiscordClientId.value !== (state.discordClientId || '')) {
        els.settingDiscordClientId.value = state.discordClientId || '';
      }
      if (els.settingDiscordExtId && chrome.runtime?.id) {
        els.settingDiscordExtId.textContent = chrome.runtime.id;
      }
      els.settingDevDiagSwitch?.classList.toggle('is-on', Boolean(state.devDiagnosticsEnabled));
      applyFocusModeUI();
      applyFontSizeUI();
      renderTranslateButtonUI();
      updateActionsMenuUI();
      renderDiscordSettingsUI();
      renderTelegramUI();
      renderLastUpdateUI();
    };

    const updateSearchSourceChipsUI = () => {
      els.searchSrcAll?.classList.toggle('is-active', state.searchSource === 'all');
      els.searchSrcLrclib?.classList.toggle('is-active', state.searchSource === 'lrclib');
      els.searchSrcLiriqo?.classList.toggle('is-active', state.searchSource === 'liriqo');
    };

    const updateDevDiagnosticsVisibility = () => {
      if (els.diagToggleBtn) {
        els.diagToggleBtn.style.display = state.devDiagnosticsEnabled ? 'inline-flex' : 'none';
        els.diagToggleBtn.classList.toggle('is-active', Boolean(state.devDiagnosticsEnabled && state.diagnosticsOpen));
      }
      if (!state.devDiagnosticsEnabled && state.diagnosticsOpen) {
        state.diagnosticsOpen = false;
        els.diagDrawer?.classList.remove('is-open');
      }
    };

    const closeTelegramMenu = () => {
      if (!state.telegramMenuOpen) return;
      state.telegramMenuOpen = false;
      els.tgSendMenu?.classList.remove('is-open');
      els.tgSendBtn?.classList.remove('is-active');
    };

    const renderTelegramUI = () => {
      const connected = Boolean(state.telegramConnected && state.telegramToken);
      const connecting = Boolean(state.telegramConnecting);
      const sending = Boolean(state.telegramSending);

      const applyBadge = (badgeEl) => {
        if (!badgeEl) return;
        badgeEl.classList.remove('is-ok', 'is-error');
        if (connecting) {
          badgeEl.textContent = 'Проверка...';
        } else if (connected) {
          badgeEl.textContent = state.telegramUsername
            ? `Подключено (@${state.telegramUsername})`
            : 'Подключено';
          badgeEl.classList.add('is-ok');
        } else if (state.telegramError) {
          badgeEl.textContent = state.telegramError;
          badgeEl.classList.add('is-error');
        } else {
          badgeEl.textContent = 'Не подключено';
        }
      };

      applyBadge(els.settingTgStatusBadge);
      applyBadge(els.tgMenuStatusBadge);

      const botUser = (state.telegramBotUsername || DEFAULT_TELEGRAM_BOT_USERNAME).replace(/^@+/, '');
      if (els.settingTgOpenBot) {
        els.settingTgOpenBot.href = `https://t.me/${botUser}?start=connect`;
      }
      if (els.settingTgOpenBotLabel) {
        els.settingTgOpenBotLabel.textContent = `Получить токен в @${botUser}`;
      }
      if (els.settingTgCustomApiLink) {
        const isCustom = state.telegramApiBase && state.telegramApiBase !== DEFAULT_TELEGRAM_API_BASE;
        if (isCustom) {
          let hostLabel = state.telegramApiBase;
          try {
            hostLabel = new URL(state.telegramApiBase).host;
          } catch {
          }
          els.settingTgCustomApiLink.textContent = `Свой API сервер (${hostLabel})`;
        } else {
          els.settingTgCustomApiLink.textContent = 'Указать свой API сервер';
        }
      }

      if (els.settingTgTokenInput && els.settingTgTokenInput !== shadowRoot.activeElement) {
        if (els.settingTgTokenInput.value !== (state.telegramToken || '')) {
          els.settingTgTokenInput.value = state.telegramToken || '';
        }
      }
      if (els.settingTgConnectBtn) {
        els.settingTgConnectBtn.disabled = connecting;
        els.settingTgConnectBtn.textContent = connecting
          ? 'Подключение...'
          : connected
            ? 'Переподключить'
            : 'Подключить';
      }
      if (els.settingTgDisconnectBtn) {
        els.settingTgDisconnectBtn.style.display = connected ? 'inline-flex' : 'none';
      }
      if (els.tgMenuConnectCta) {
        els.tgMenuConnectCta.style.display = connected ? 'none' : 'block';
      }

      const hasTrack = Boolean(state.track.trackUrl);
      const hasLyrics =
        state.lyrics.status === 'loaded' &&
        (state.lyrics.mode === 'synced' || state.lyrics.mode === 'plain');
      const hasTranslation = hasLyrics && Boolean(state.lyrics.translation);

      if (els.tgActionSendMusic) els.tgActionSendMusic.disabled = !connected || sending || !hasTrack;
      if (els.tgActionSendLrc) els.tgActionSendLrc.disabled = !connected || sending || !hasLyrics;
      if (els.tgActionSendLrcTrans) els.tgActionSendLrcTrans.disabled = !connected || sending || !hasTranslation;
      if (els.tgActionSendText) els.tgActionSendText.disabled = !connected || sending || !hasLyrics;
      if (els.tgActionSendTextTrans) els.tgActionSendTextTrans.disabled = !connected || sending || !hasTranslation;
    };

    const buildPlainTextForTelegram = (translated = false) => {
      if (!translated) {
        if (state.lyrics.mode === 'plain') {
          return String(state.lyrics.plainText || '').trim();
        }
        if (state.lyrics.mode === 'synced') {
          return (state.lyrics.rawLines || [])
            .map((l) => l.text || '')
            .filter(Boolean)
            .join('\n')
            .trim();
        }
        return '';
      }
      const tr = state.lyrics.translation;
      if (!tr) return '';
      if (state.lyrics.mode === 'plain') {
        return String(tr.translatedPlainText || (tr.translatedLines || []).join('\n')).trim();
      }
      if (state.lyrics.mode === 'synced') {
        const trans = tr.translatedLines || [];
        return (state.lyrics.rawLines || [])
          .map((l, idx) => (l.text ? (trans[idx] || l.text) : ''))
          .filter(Boolean)
          .join('\n')
          .trim();
      }
      return '';
    };

    const handleTelegramConnect = () => {
      const token = String(els.settingTgTokenInput?.value || state.telegramToken || '').trim();
      if (!token) {
        state.telegramError = 'Введите токен из бота';
        renderTelegramUI();
        showLyricsToast('Сначала получите и вставьте токен из Telegram-бота');
        return;
      }
      if (!isExtensionContextValid() || !chrome.runtime?.sendMessage) return;

      state.telegramToken = token;
      state.telegramConnecting = true;
      state.telegramError = '';
      renderTelegramUI();

      chrome.runtime.sendMessage({ type: 'TELEGRAM_WELCOME', payload: { token } }, (res) => {
        state.telegramConnecting = false;
        if (chrome.runtime.lastError || !res || !res.ok) {
          state.telegramConnected = false;
          state.telegramError = res?.error || chrome.runtime.lastError?.message || 'Неверный токен';
          chrome.storage?.local?.set({
            scLyricsTelegramToken: token,
            scLyricsTelegramConnected: false,
            scLyricsTelegramUsername: ''
          });
          renderTelegramUI();
          showLyricsToast(state.telegramError);
          return;
        }
        state.telegramConnected = true;
        state.telegramUsername = String(res.username || '');
        state.telegramError = '';
        chrome.storage?.local?.set({
          scLyricsTelegramToken: token,
          scLyricsTelegramConnected: true,
          scLyricsTelegramUsername: state.telegramUsername
        });
        renderTelegramUI();
        showLyricsToast(res.message || 'Вы успешно подключились к Telegram-боту!');
      });
    };

    const handleTelegramDisconnect = () => {
      state.telegramToken = '';
      state.telegramConnected = false;
      state.telegramUsername = '';
      state.telegramError = '';
      chrome.storage?.local?.set({
        scLyricsTelegramToken: '',
        scLyricsTelegramConnected: false,
        scLyricsTelegramUsername: ''
      });
      renderTelegramUI();
      showLyricsToast('Telegram-бот отключён');
    };

    const handleTelegramSendMusic = () => {
      closeTelegramMenu();
      if (!state.telegramConnected || !state.telegramToken) {
        showLyricsToast('Сначала подключите Telegram-бота в настройках');
        return;
      }
      if (!state.track.trackUrl) {
        showLyricsToast('Нет активного трека SoundCloud');
        return;
      }
      if (state.telegramSending || !isExtensionContextValid()) return;

      state.telegramSending = true;
      renderTelegramUI();
      showLyricsToast('Скачиваем и отправляем трек в Telegram...');

      chrome.runtime.sendMessage(
        {
          type: 'TELEGRAM_SEND_MUSIC',
          payload: {
            token: state.telegramToken,
            url: state.track.trackUrl,
            title: state.track.title || '',
            artist: state.track.artist || '',
            artwork_url: state.track.artwork || state.track.artworkThumb || ''
          }
        },
        (res) => {
          state.telegramSending = false;
          renderTelegramUI();
          if (chrome.runtime.lastError || !res || !res.ok) {
            showLyricsToast(res?.error || chrome.runtime.lastError?.message || 'Не удалось отправить трек');
            return;
          }
          showLyricsToast('Трек отправлен в Telegram!');
        }
      );
    };

    const handleTelegramSendLyrics = (format) => {
      closeTelegramMenu();
      if (!state.telegramConnected || !state.telegramToken) {
        showLyricsToast('Сначала подключите Telegram-бота в настройках');
        return;
      }
      const isTranslated = format === 'lrc_translate' || format === 'text_translate';
      const isLrc = format === 'lrc' || format === 'lrc_translate';

      const content = isLrc
        ? buildLrcExportText({ translated: isTranslated })
        : buildPlainTextForTelegram(isTranslated);

      if (!content) {
        showLyricsToast(
          isTranslated
            ? 'Перевод ещё не загружен — сначала включите перевод текста'
            : 'Текст песни ещё не загружен'
        );
        return;
      }
      if (state.telegramSending || !isExtensionContextValid()) return;

      state.telegramSending = true;
      renderTelegramUI();
      showLyricsToast('Отправляем файл текста в Telegram...');

      chrome.runtime.sendMessage(
        {
          type: 'TELEGRAM_SEND_LYRICS',
          payload: {
            token: state.telegramToken,
            format,
            content,
            title: state.lyrics.meta?.trackName || state.track.title || '',
            artist: state.lyrics.meta?.artistName || state.track.artist || ''
          }
        },
        (res) => {
          state.telegramSending = false;
          renderTelegramUI();
          if (chrome.runtime.lastError || !res || !res.ok) {
            showLyricsToast(res?.error || chrome.runtime.lastError?.message || 'Не удалось отправить текст');
            return;
          }
          showLyricsToast(`Отправлено в Telegram: ${res.filename || 'файл'}`);
        }
      );
    };

    const detectBrowserExtensionsPage = () => {
      const ua = navigator.userAgent || '';
      if (/YaBrowser/i.test(ua)) return { name: 'Яндекс Браузер', url: 'browser://extensions' };
      if (/Edg\//i.test(ua)) return { name: 'Edge', url: 'edge://extensions' };
      if (/OPR\//i.test(ua) || /Opera/i.test(ua)) return { name: 'Opera', url: 'opera://extensions' };
      if (/Vivaldi/i.test(ua)) return { name: 'Vivaldi', url: 'vivaldi://extensions' };
      if (navigator.brave || /Brave/i.test(ua)) return { name: 'Brave', url: 'brave://extensions' };
      return { name: 'Chrome', url: 'chrome://extensions' };
    };

    const renderCustomApiUI = () => {
      const browserInfo = detectBrowserExtensionsPage();
      if (els.tgCustomApiExtBtn) {
        els.tgCustomApiExtBtn.textContent = `Открыть ${browserInfo.url}`;
      }
      if (els.tgCustomApiCheckBtn) {
        els.tgCustomApiCheckBtn.disabled = Boolean(state.customApiChecking);
        els.tgCustomApiCheckBtn.textContent = state.customApiChecking
          ? 'Проверяем /v1/health...'
          : 'Проверить и применить';
      }
      if (els.tgCustomApiStatus) {
        els.tgCustomApiStatus.textContent = state.customApiStatusText || '';
        els.tgCustomApiStatus.classList.toggle('is-visible', Boolean(state.customApiStatusText));
        els.tgCustomApiStatus.classList.toggle('is-ok', state.customApiStatusKind === 'ok');
        els.tgCustomApiStatus.classList.toggle('is-error', state.customApiStatusKind === 'error');
      }
    };

    const openCustomApiModal = (prefillUrl = '', autoCheck = false) => {
      closeSettingsMenu();
      closeTelegramMenu();
      closeActionsMenu();
      state.customApiOpen = true;
      els.tgCustomApiOverlay?.classList.add('is-open');
      if (els.tgCustomApiInput) {
        els.tgCustomApiInput.value = prefillUrl || state.telegramApiBase || DEFAULT_TELEGRAM_API_BASE;
      }
      renderCustomApiUI();
      if (autoCheck && els.tgCustomApiInput?.value?.trim()) {
        runCustomApiCheck();
      } else {
        els.tgCustomApiInput?.focus();
      }
    };

    const closeCustomApiModal = () => {
      if (!state.customApiOpen) return;
      state.customApiOpen = false;
      els.tgCustomApiOverlay?.classList.remove('is-open');
    };

    const runCustomApiCheck = () => {
      const rawUrl = String(els.tgCustomApiInput?.value || '').trim();
      if (!rawUrl) {
        state.customApiStatusKind = 'error';
        state.customApiStatusText = 'Введите URL сервера (например, https://scapi.runs-at.dev)';
        renderCustomApiUI();
        return;
      }
      if (!isExtensionContextValid() || !chrome.runtime?.sendMessage) return;

      state.customApiChecking = true;
      state.customApiStatusKind = '';
      state.customApiStatusText = 'Отправляем запрос на /v1/health...';
      renderCustomApiUI();

      chrome.runtime.sendMessage({ type: 'TELEGRAM_CHECK_API', payload: { url: rawUrl } }, (res) => {
        state.customApiChecking = false;
        if (chrome.runtime.lastError || !res || !res.ok) {
          state.customApiStatusKind = 'error';
          state.customApiStatusText =
            res?.error || chrome.runtime.lastError?.message || 'Не удалось проверить сервер';
          if (res?.needsReload) {
            state.customApiPendingUrl = rawUrl;
            chrome.storage?.local?.set({ scLyricsCustomApiPendingUrl: rawUrl });
            const b = detectBrowserExtensionsPage();
            state.customApiStatusText += ` Нажмите «Открыть ${b.url}», обновите расширение и перезагрузите вкладку — проверка запустится автоматически.`;
          }
          renderCustomApiUI();
          return;
        }

        const serverChanged = res.apiBase !== state.telegramApiBase;
        state.telegramApiBase = res.apiBase;
        state.telegramBotUsername = res.usernamebot;
        state.customApiPendingUrl = '';
        if (serverChanged) {
          state.telegramToken = '';
          state.telegramConnected = false;
          state.telegramUsername = '';
          state.telegramError = '';
        }

        chrome.storage?.local?.set({
          scLyricsTelegramApiBase: state.telegramApiBase,
          scLyricsTelegramBotUsername: state.telegramBotUsername,
          scLyricsCustomApiPendingUrl: '',
          ...(serverChanged
            ? {
                scLyricsTelegramToken: '',
                scLyricsTelegramConnected: false,
                scLyricsTelegramUsername: ''
              }
            : {})
        });

        state.customApiStatusKind = 'ok';
        state.customApiStatusText = `Успешно! Сервер: ${res.via} · Бот: @${res.usernamebot}`;
        renderCustomApiUI();
        renderTelegramUI();
        showLyricsToast(`API обновлён: @${res.usernamebot}`);
      });
    };

    const resetCustomApiToDefault = () => {
      state.telegramApiBase = DEFAULT_TELEGRAM_API_BASE;
      state.telegramBotUsername = DEFAULT_TELEGRAM_BOT_USERNAME;
      state.customApiPendingUrl = '';
      state.customApiStatusKind = 'ok';
      state.customApiStatusText = `Сброшено на стандартный сервер (@${DEFAULT_TELEGRAM_BOT_USERNAME})`;
      if (els.tgCustomApiInput) {
        els.tgCustomApiInput.value = DEFAULT_TELEGRAM_API_BASE;
      }
      chrome.storage?.local?.set({
        scLyricsTelegramApiBase: DEFAULT_TELEGRAM_API_BASE,
        scLyricsTelegramBotUsername: DEFAULT_TELEGRAM_BOT_USERNAME,
        scLyricsCustomApiPendingUrl: ''
      });
      renderCustomApiUI();
      renderTelegramUI();
      showLyricsToast('Возвращён стандартный API сервер');
    };

    const closeSettingsMenu = () => {
      if (!state.settingsOpen) return;
      state.settingsOpen = false;
      els.settingsMenu?.classList.remove('is-open');
      els.settingsBtn?.classList.remove('is-active');
    };

    const closeActionsMenu = () => {
      if (!state.actionsMenuOpen) return;
      state.actionsMenuOpen = false;
      els.actionsPopover?.classList.remove('is-open');
      updateActionsMenuUI();
    };

    const toggleQueueHidden = () => {
      state.queueHidden = !state.queueHidden;
      chrome.storage?.local?.set({ scLyricsQueueHidden: state.queueHidden });
      applyFocusModeUI();
      if (!state.queueHidden) {
        syncQueue(false);
      }
    };

    const setLyricsFontSize = (size) => {
      const normalized = ['small', 'medium', 'large'].includes(size) ? size : 'medium';
      if (state.lyricsFontSize === normalized) return;
      state.lyricsFontSize = normalized;
      chrome.storage?.local?.set({ scLyricsFontSize: normalized });
      applyFontSizeUI();
      updateSettingsSwitchesUI();
    };

    const toggleRomanizeEnabled = () => {
      state.romanizeEnabled = !state.romanizeEnabled;
      chrome.storage?.local?.set({ scLyricsRomanizeEnabled: state.romanizeEnabled });
      updateSettingsSwitchesUI();
      if (state.romanizeEnabled) {
        syncRomanizationForCurrentTrack();
      }
      refreshDisplayedLyricsContent();
    };

    const toggleKaraokeEnabled = () => {
      state.karaokeEnabled = !state.karaokeEnabled;
      chrome.storage?.local?.set({ scLyricsKaraokeEnabled: state.karaokeEnabled });
      updateSettingsSwitchesUI();
      refreshDisplayedLyricsContent();
    };

    const toggleTheme = () => {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      els.root.classList.toggle('theme-light', state.theme === 'light');
      chrome.storage?.local?.set({ scLyricsTheme: state.theme });
      updateSettingsSwitchesUI();
      applyCustomizationToUI();
    };

    const toggleAutoCorrect = () => {
      state.autoCorrect = !state.autoCorrect;
      chrome.storage?.local?.set({ scLyricsAutoCorrect: state.autoCorrect });
      if (state.autoCorrect && state.lyrics.syncStage === 0 && state.lyrics.mode === 'synced') {
        triggerProgressiveSync();
      } else {
        recomputeLyricsTimeline();
      }
      updateSettingsSwitchesUI();
    };

    const toggleAutoScroll = () => {
      state.autoScroll = !state.autoScroll;
      state.userScrolledRecently = false;
      els.autoscrollBtn.classList.toggle('is-active', state.autoScroll);
      if (state.autoScroll) updateActiveLyricLine(true);
      updateSettingsSwitchesUI();
    };

    const toggleDevDiagnostics = () => {
      state.devDiagnosticsEnabled = !state.devDiagnosticsEnabled;
      chrome.storage?.local?.set({ scLyricsDevDiagnostics: state.devDiagnosticsEnabled });
      updateDevDiagnosticsVisibility();
      updateSettingsSwitchesUI();
    };

    const toggleDiscordEnabled = () => {
      state.discordEnabled = !state.discordEnabled;
      chrome.storage?.local?.set({ scLyricsDiscordEnabled: state.discordEnabled });
      updateSettingsSwitchesUI();
      if (state.discordEnabled) {
        if (!state.discordTutorialSeen) {
          openDiscordTutorial(0);
        }
        connectAndSyncDiscordRpc(true, true);
      } else {
        disconnectDiscordRpc();
      }
    };

    const toggleDiscordSubOption = (key, storageKey) => {
      state[key] = !state[key];
      chrome.storage?.local?.set({ [storageKey]: state[key] });
      updateSettingsSwitchesUI();
      if (state.discordEnabled && state.discordConnected) {
        syncDiscordActivityIfNeeded(true);
      }
    };

    const toggleUseLiriQo = () => {
      state.useLiriQoFallback = !state.useLiriQoFallback;
      chrome.storage?.local?.set({ scLyricsUseLiriQo: state.useLiriQoFallback });
      updateSettingsSwitchesUI();
    };

    const toggleAdblock = () => {
      const next = !state.adblockEnabled;
      chrome.storage?.local?.set({ scLyricsAdblockEnabled: next });
      applyAdblockState(next, { notifyBackground: true });
      updateSettingsSwitchesUI();
    };

    const toggleTranslationEnabled = () => {
      state.translationEnabled = !state.translationEnabled;
      chrome.storage?.local?.set({ scLyricsTranslateEnabled: state.translationEnabled });
      if (!state.translationEnabled) {
        state.translationActive = false;
        chrome.storage?.local?.set({ scLyricsTranslateActive: false });
      } else {
        syncTranslationForCurrentTrack();
      }
      updateSettingsSwitchesUI();
      refreshDisplayedLyricsContent();
    };

    const setTranslationLang = (lang) => {
      const normalized = ['auto', 'ru', 'en'].includes(lang) ? lang : 'auto';
      if (state.translationLang === normalized) return;
      state.translationLang = normalized;
      chrome.storage?.local?.set({ scLyricsTranslateLang: normalized });
      updateSettingsSwitchesUI();
      if (state.translationEnabled && state.lyrics.status === 'loaded') {
        requestTranslationForCurrentLyrics({
          cacheOnly: !state.translationActive,
          activateOnSuccess: state.translationActive,
          silent: !state.translationActive
        });
      }
    };

    const setTranslationMode = (mode) => {
      const normalized = mode === 'full' ? 'full' : 'under';
      if (state.translationMode === normalized) return;
      state.translationMode = normalized;
      chrome.storage?.local?.set({ scLyricsTranslateMode: normalized });
      updateSettingsSwitchesUI();
      refreshDisplayedLyricsContent();
    };

    const setSearchSource = (src) => {
      if (!['all', 'lrclib', 'liriqo'].includes(src)) return;
      state.searchSource = src;
      chrome.storage?.local?.set({ scLyricsSearchSource: src });
      updateSearchSourceChipsUI();
      if (state.searchOpen && els.searchInput.value.trim()) {
        clearTimeout(searchDebounceTimer);
        clearTimeout(liriqoDebounceTimer);
        runManualSearch({ allowLiriQo: true });
      }
    };

    const updateSearchClearBtn = () => {
      const hasVal = Boolean(els.searchInput?.value);
      els.searchClearBtn?.classList.toggle('is-visible', hasVal);
    };
    els._updateSearchClearBtn = updateSearchClearBtn;

    const openSearchBar = (expandAlts = false) => {
      state.searchOpen = true;
      els.searchBar.classList.add('is-open');
      els.searchToggleBtn.classList.add('is-active');
      if (expandAlts && state.lyrics.alternatives && state.lyrics.alternatives.length > 0) {
        state.lyrics.alternativesOpen = true;
        updateAlternativesUI();
      }
      const hasSavedForTrack = Boolean(state.lastSearchQuery.trim() && state.lastSearchTrackKey === state.trackKey);
      if (hasSavedForTrack) {
        if (els.searchInput.value !== state.lastSearchQuery) {
          els.searchInput.value = state.lastSearchQuery;
        }
        if (els.searchResults.children.length === 0) {
          runManualSearch();
        }
      } else {
        const defaultTitle = cleanSongTitleForSearch(state.track.title) || state.track.title;
        els.searchInput.value = defaultTitle || '';
        els.searchResults.innerHTML = '';
        if (defaultTitle) {
          state.lastSearchQuery = defaultTitle;
          state.lastSearchTrackKey = state.trackKey;
          runManualSearch();
        }
      }
      updateSearchClearBtn();
      if (!state.searchTutorialSeen) {
        openSearchTutorial();
      } else {
        els.searchInput.focus();
        els.searchInput.select();
      }
    };

    els._closeSettingsMenu = closeSettingsMenu;
    els._closeActionsMenu = closeActionsMenu;
    els._openSearchBar = openSearchBar;

    chrome.storage?.local?.get(
      [
        'scLyricsTheme',
        'scLyricsAutoCorrect',
        'scLyricsDebugLog',
        'scLyricsDevDiagnostics',
        'scLyricsUseLiriQo',
        'scLyricsSearchSource',
        'scLyricsTranslateEnabled',
        'scLyricsTranslateLang',
        'scLyricsTranslateMode',
        'scLyricsTranslateActive',
        'scLyricsRomanizeEnabled',
        'scLyricsKaraokeEnabled',
        'scLyricsFontSize',
        'scLyricsQueueHidden',
        'scLyricsDismissedUpdateVersion',
        'scLyricsDiscordEnabled',
        'scLyricsDiscordClientId',
        'scLyricsDiscordListenBtn',
        'scLyricsDiscordProjectBtn',
        'scLyricsDiscordTimestamps',
        'scLyricsDiscordShowLyric',
        'scLyricsDiscordTutorialSeen',
        'scLyricsSearchTutorialSeen',
        'scLyricsCustomTheme',
        'scLyricsCustomBgData',
        'scLyricsCustomFontData',
        'scLyricsAdblockEnabled',
        'scLyricsTelegramToken',
        'scLyricsTelegramConnected',
        'scLyricsTelegramUsername',
        'scLyricsTelegramApiBase',
        'scLyricsTelegramBotUsername',
        'scLyricsCustomApiPendingUrl'
      ],
      (res) => {
        if (res?.scLyricsTheme === 'light') {
          state.theme = 'light';
          els.root.classList.add('theme-light');
        }
        if (typeof res?.scLyricsAutoCorrect === 'boolean') {
          state.autoCorrect = res.scLyricsAutoCorrect;
          els.autocorrectBtn.classList.toggle('is-active', state.autoCorrect);
          recomputeLyricsTimeline();
        }
        if (typeof res?.scLyricsDebugLog === 'boolean') {
          state.debugLogging = res.scLyricsDebugLog;
          els.diagDebugBtn.textContent = `Подробный лог: ${state.debugLogging ? 'Вкл' : 'Выкл'}`;
          renderDiagnosticsPanel();
        }
        if (typeof res?.scLyricsUseLiriQo === 'boolean') {
          state.useLiriQoFallback = res.scLyricsUseLiriQo;
        }
        if (typeof res?.scLyricsAdblockEnabled === 'boolean') {
          applyAdblockState(res.scLyricsAdblockEnabled, { notifyBackground: false });
        } else {
          applyAdblockState(state.adblockEnabled, { notifyBackground: false });
        }
        if (typeof res?.scLyricsTelegramToken === 'string') {
          state.telegramToken = res.scLyricsTelegramToken.trim();
        }
        if (typeof res?.scLyricsTelegramConnected === 'boolean') {
          state.telegramConnected = res.scLyricsTelegramConnected && Boolean(state.telegramToken);
        }
        if (typeof res?.scLyricsTelegramUsername === 'string') {
          state.telegramUsername = res.scLyricsTelegramUsername.trim();
        }
        if (typeof res?.scLyricsTelegramApiBase === 'string' && res.scLyricsTelegramApiBase.trim()) {
          state.telegramApiBase = res.scLyricsTelegramApiBase.trim();
        }
        if (typeof res?.scLyricsTelegramBotUsername === 'string' && res.scLyricsTelegramBotUsername.trim()) {
          state.telegramBotUsername = res.scLyricsTelegramBotUsername.trim().replace(/^@+/, '');
        }
        if (typeof res?.scLyricsCustomApiPendingUrl === 'string' && res.scLyricsCustomApiPendingUrl.trim()) {
          state.customApiPendingUrl = res.scLyricsCustomApiPendingUrl.trim();
          setTimeout(() => {
            if (state.customApiPendingUrl) {
              openCustomApiModal(state.customApiPendingUrl, true);
            }
          }, 250);
        }
        if (['all', 'lrclib', 'liriqo'].includes(res?.scLyricsSearchSource)) {
          state.searchSource = res.scLyricsSearchSource;
        }
        if (typeof res?.scLyricsTranslateEnabled === 'boolean') {
          state.translationEnabled = res.scLyricsTranslateEnabled;
        }
        if (['auto', 'ru', 'en'].includes(res?.scLyricsTranslateLang)) {
          state.translationLang = res.scLyricsTranslateLang;
        }
        if (res?.scLyricsTranslateMode === 'full' || res?.scLyricsTranslateMode === 'under') {
          state.translationMode = res.scLyricsTranslateMode;
        }
        if (typeof res?.scLyricsTranslateActive === 'boolean') {
          state.translationActive = state.translationEnabled && res.scLyricsTranslateActive;
        }
        if (typeof res?.scLyricsDevDiagnostics === 'boolean') {
          state.devDiagnosticsEnabled = res.scLyricsDevDiagnostics;
        }
        if (typeof res?.scLyricsRomanizeEnabled === 'boolean') {
          state.romanizeEnabled = res.scLyricsRomanizeEnabled;
        }
        if (typeof res?.scLyricsKaraokeEnabled === 'boolean') {
          state.karaokeEnabled = res.scLyricsKaraokeEnabled;
        }
        if (['small', 'medium', 'large'].includes(res?.scLyricsFontSize)) {
          state.lyricsFontSize = res.scLyricsFontSize;
        }
        if (typeof res?.scLyricsQueueHidden === 'boolean') {
          state.queueHidden = res.scLyricsQueueHidden;
        }
        if (typeof res?.scLyricsDismissedUpdateVersion === 'string') {
          dismissedUpdateVersion = res.scLyricsDismissedUpdateVersion;
        }
        if (typeof res?.scLyricsDiscordEnabled === 'boolean') {
          state.discordEnabled = res.scLyricsDiscordEnabled;
        }
        if (typeof res?.scLyricsDiscordClientId === 'string' && res.scLyricsDiscordClientId.trim()) {
          state.discordClientId = res.scLyricsDiscordClientId.trim();
        }
        if (typeof res?.scLyricsDiscordListenBtn === 'boolean') {
          state.discordShowListenBtn = res.scLyricsDiscordListenBtn;
        }
        if (typeof res?.scLyricsDiscordProjectBtn === 'boolean') {
          state.discordShowProjectBtn = res.scLyricsDiscordProjectBtn;
        }
        if (typeof res?.scLyricsDiscordTimestamps === 'boolean') {
          state.discordShowTimestamps = res.scLyricsDiscordTimestamps;
        }
        if (typeof res?.scLyricsDiscordShowLyric === 'boolean') {
          state.discordShowLyricLine = res.scLyricsDiscordShowLyric;
        }
        if (typeof res?.scLyricsDiscordTutorialSeen === 'boolean') {
          state.discordTutorialSeen = res.scLyricsDiscordTutorialSeen;
        }
        if (typeof res?.scLyricsSearchTutorialSeen === 'boolean') {
          state.searchTutorialSeen = res.scLyricsSearchTutorialSeen;
        }
        if (res?.scLyricsCustomTheme && typeof res.scLyricsCustomTheme === 'object') {
          state.customTheme = { ...state.customTheme, ...res.scLyricsCustomTheme };
        }
        if (typeof res?.scLyricsCustomBgData === 'string') {
          state.customBgData = res.scLyricsCustomBgData;
        }
        if (typeof res?.scLyricsCustomFontData === 'string' && res.scLyricsCustomFontData) {
          state.customFontData = res.scLyricsCustomFontData;
          loadAndRegisterCustomFont(state.customFontData).then(() => {
            applyCustomizationToUI();
          });
        }
        syncCustomizationControlsUI();
        applyCustomizationToUI();
        updateDevDiagnosticsVisibility();
        updateSettingsSwitchesUI();
        updateSearchSourceChipsUI();
        syncTranslationForCurrentTrack();
        syncRomanizationForCurrentTrack();
        refreshDisplayedLyricsContent();
        if (state.discordEnabled) {
          connectAndSyncDiscordRpc(false, state.isOpen);
        }
      }
    );

    els.scrim.addEventListener('click', (e) => {
      if (e.target === els.scrim) {
        closeSettingsMenu();
        closeActionsMenu();
        closeTelegramMenu();
        closeModal();
      }
    });

    els.dialog.addEventListener('click', (e) => {
      const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
      if (state.settingsOpen && !path.includes(els.settingsMenu) && !path.includes(els.settingsBtn)) {
        closeSettingsMenu();
      }
      if (state.actionsMenuOpen && !path.includes(els.actionsWrap)) {
        closeActionsMenu();
      }
      if (state.telegramMenuOpen && !path.includes(els.tgSendMenu) && !path.includes(els.tgSendBtn)) {
        closeTelegramMenu();
      }
    });

    const blockBackdropScroll = (e) => {
      if (!state.isOpen) return;
      const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
      const insideScrollable = path.some(
        (node) =>
          node &&
          node.classList &&
          (node.classList.contains('queue-list') ||
           node.classList.contains('lyrics-scroll') ||
           node.classList.contains('diagnostics-drawer') ||
           node.classList.contains('search-results-list') ||
           node.classList.contains('alt-list') ||
           node.classList.contains('settings-popover') ||
           node.classList.contains('custom-sidebar') ||
           node.classList.contains('search-tut-card') ||
           node.classList.contains('discord-tut-card'))
      );
      if (!insideScrollable) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    els.scrim.addEventListener('wheel', blockBackdropScroll, { passive: false });
    els.scrim.addEventListener('touchmove', blockBackdropScroll, { passive: false });

    els.closeBtn.addEventListener('click', () => {
      closeSettingsMenu();
      closeActionsMenu();
      closeTelegramMenu();
      closeModal();
    });

    els.translateBtn.addEventListener('click', onTranslateButtonClick);
    els.themeBtn.addEventListener('click', toggleTheme);
    els.tgSendBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      closeSettingsMenu();
      closeActionsMenu();
      state.telegramMenuOpen = !state.telegramMenuOpen;
      els.tgSendMenu?.classList.toggle('is-open', state.telegramMenuOpen);
      els.tgSendBtn?.classList.toggle('is-active', state.telegramMenuOpen);
      if (state.telegramMenuOpen) {
        renderTelegramUI();
      }
    });
    els.tgMenuConnectCta?.addEventListener('click', () => {
      closeTelegramMenu();
      state.settingsOpen = true;
      els.settingsMenu?.classList.add('is-open');
      els.settingsBtn?.classList.add('is-active');
      els.settingTgSection?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      els.settingTgTokenInput?.focus();
    });
    els.tgActionSendMusic?.addEventListener('click', handleTelegramSendMusic);
    els.tgActionSendLrc?.addEventListener('click', () => handleTelegramSendLyrics('lrc'));
    els.tgActionSendLrcTrans?.addEventListener('click', () => handleTelegramSendLyrics('lrc_translate'));
    els.tgActionSendText?.addEventListener('click', () => handleTelegramSendLyrics('text'));
    els.tgActionSendTextTrans?.addEventListener('click', () => handleTelegramSendLyrics('text_translate'));
    els.settingTgConnectBtn?.addEventListener('click', handleTelegramConnect);
    els.settingTgDisconnectBtn?.addEventListener('click', handleTelegramDisconnect);
    els.settingTgCustomApiLink?.addEventListener('click', (e) => {
      e.preventDefault();
      openCustomApiModal();
    });
    els.tgCustomApiClose?.addEventListener('click', closeCustomApiModal);
    els.tgCustomApiOverlay?.addEventListener('click', (e) => {
      if (e.target === els.tgCustomApiOverlay) closeCustomApiModal();
    });
    els.tgCustomApiCheckBtn?.addEventListener('click', runCustomApiCheck);
    els.tgCustomApiInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        runCustomApiCheck();
      }
    });
    els.tgCustomApiExtBtn?.addEventListener('click', () => {
      const pendingUrl = String(els.tgCustomApiInput?.value || '').trim();
      if (pendingUrl) {
        state.customApiPendingUrl = pendingUrl;
        chrome.storage?.local?.set({ scLyricsCustomApiPendingUrl: pendingUrl });
      }
      const b = detectBrowserExtensionsPage();
      if (isExtensionContextValid() && chrome.runtime?.sendMessage) {
        chrome.runtime.sendMessage({ type: 'OPEN_EXTENSIONS_PAGE', payload: { url: b.url } });
      }
    });
    els.tgCustomApiResetLink?.addEventListener('click', (e) => {
      e.preventDefault();
      resetCustomApiToDefault();
    });
    els._closeCustomApiModal = closeCustomApiModal;
    els.settingTgTokenInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleTelegramConnect();
      }
    });
    els._closeTelegramMenu = closeTelegramMenu;

    els.settingsBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      closeActionsMenu();
      closeTelegramMenu();
      state.settingsOpen = !state.settingsOpen;
      els.settingsMenu.classList.toggle('is-open', state.settingsOpen);
      els.settingsBtn.classList.toggle('is-active', state.settingsOpen);
      if (state.settingsOpen) {
        renderTelegramUI();
      }
    });
    els.actionsBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      closeSettingsMenu();
      closeTelegramMenu();
      state.actionsMenuOpen = !state.actionsMenuOpen;
      els.actionsPopover?.classList.toggle('is-open', state.actionsMenuOpen);
      updateActionsMenuUI();
    });
    els.actionCopyLyrics.addEventListener('click', () => {
      closeActionsMenu();
      handleCopyAllLyrics();
    });
    els.actionExportOrigLrc.addEventListener('click', () => {
      closeActionsMenu();
      handleExportOriginalLrc();
    });
    els.actionExportTransLrc.addEventListener('click', () => {
      closeActionsMenu();
      handleExportTranslatedLrc();
    });
    els.queueCollapseBtn.addEventListener('click', toggleQueueHidden);
    els.queueExpandBtn.addEventListener('click', toggleQueueHidden);

    els.settingAutocorrectRow.addEventListener('click', toggleAutoCorrect);
    els.settingAutoscrollRow.addEventListener('click', toggleAutoScroll);
    els.settingThemeRow.addEventListener('click', toggleTheme);
    els.settingCustomBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      closeSettingsMenu();
      openCustomizationModal();
    });

    const initColorWheel = (canvasEl, cursorEl, getHsl, onPick) => {
      if (!canvasEl) return () => {};
      const w = canvasEl.width;
      const h = canvasEl.height;
      const r = w / 2;
      const ctx = canvasEl.getContext('2d');
      const imgData = ctx.createImageData(w, h);
      const data = imgData.data;

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const dx = x - r;
          const dy = y - r;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const idx = (y * w + x) * 4;
          if (dist > r) {
            data[idx + 3] = 0;
            continue;
          }
          const angle = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
          const sat = Math.min(1, dist / r);
          const l = 0.54;
          const c = (1 - Math.abs(2 * l - 1)) * sat;
          const hp = angle / 60;
          const x2 = c * (1 - Math.abs((hp % 2) - 1));
          const m = l - c / 2;
          let rr = 0; let gg = 0; let bb = 0;
          if (hp < 1) { rr = c; gg = x2; }
          else if (hp < 2) { rr = x2; gg = c; }
          else if (hp < 3) { gg = c; bb = x2; }
          else if (hp < 4) { gg = x2; bb = c; }
          else if (hp < 5) { rr = x2; bb = c; }
          else { rr = c; bb = x2; }
          data[idx] = Math.round((rr + m) * 255);
          data[idx + 1] = Math.round((gg + m) * 255);
          data[idx + 2] = Math.round((bb + m) * 255);
          data[idx + 3] = dist > r - 1 ? Math.round((r - dist) * 255) : 255;
        }
      }
      ctx.putImageData(imgData, 0, 0);

      const updateCursor = () => {
        if (!cursorEl) return;
        const { hue, sat } = getHsl();
        const rad = (hue * Math.PI) / 180;
        const dist = (clampNum(sat, 0, 100) / 100) * (r - 4);
        const cx = r + Math.cos(rad) * dist;
        const cy = r + Math.sin(rad) * dist;
        cursorEl.style.left = `${(cx / w) * 100}%`;
        cursorEl.style.top = `${(cy / h) * 100}%`;
      };

      const pickFromEvent = (ev) => {
        const rect = canvasEl.getBoundingClientRect();
        const px = ev.clientX - rect.left - rect.width / 2;
        const py = ev.clientY - rect.top - rect.height / 2;
        const maxR = rect.width / 2;
        const dist = Math.min(maxR, Math.sqrt(px * px + py * py));
        const hue = Math.round(((Math.atan2(py, px) * 180) / Math.PI + 360) % 360);
        const sat = Math.round((dist / maxR) * 100);
        onPick(hue, sat);
        updateCursor();
      };

      let dragging = false;
      canvasEl.addEventListener('pointerdown', (ev) => {
        dragging = true;
        canvasEl.setPointerCapture?.(ev.pointerId);
        pickFromEvent(ev);
      });
      canvasEl.addEventListener('pointermove', (ev) => {
        if (dragging) pickFromEvent(ev);
      });
      const stopDrag = () => { dragging = false; };
      canvasEl.addEventListener('pointerup', stopDrag);
      canvasEl.addEventListener('pointercancel', stopDrag);

      updateCursor();
      return updateCursor;
    };

    els._updateThemeWheelIndicator = initColorWheel(
      els.customThemeWheel,
      els.customThemeCursor,
      () => ({ hue: state.customTheme.paletteHue, sat: state.customTheme.paletteSat }),
      (hue, sat) => {
        state.customTheme.paletteEnabled = true;
        state.customTheme.paletteHue = hue;
        state.customTheme.paletteSat = sat;
        syncCustomizationControlsUI();
        applyCustomizationToUI();
        scheduleSaveCustomTheme();
      }
    );

    els._updateTextWheelIndicator = initColorWheel(
      els.customTextWheel,
      els.customTextCursor,
      () => ({ hue: state.customTheme.textHue, sat: state.customTheme.textSat }),
      (hue, sat) => {
        state.customTheme.textColorEnabled = true;
        state.customTheme.textHue = hue;
        state.customTheme.textSat = sat;
        syncCustomizationControlsUI();
        applyCustomizationToUI();
        scheduleSaveCustomTheme();
      }
    );

    els._updateVinylWheelIndicator = initColorWheel(
      els.customVinylWheel,
      els.customVinylCursor,
      () => ({ hue: state.customTheme.vinylHue, sat: state.customTheme.vinylSat }),
      (hue, sat) => {
        state.customTheme.vinylColorEnabled = true;
        state.customTheme.vinylHue = hue;
        state.customTheme.vinylSat = sat;
        syncCustomizationControlsUI();
        applyCustomizationToUI();
        scheduleSaveCustomTheme();
      }
    );

    els.customVinylEnableSwitch?.addEventListener('click', () => {
      state.customTheme.vinylEnabled = state.customTheme.vinylEnabled === false;
      syncCustomizationControlsUI();
      applyCustomizationToUI();
      scheduleSaveCustomTheme();
    });

    els.customVinylColorSwitch?.addEventListener('click', () => {
      state.customTheme.vinylColorEnabled = !state.customTheme.vinylColorEnabled;
      syncCustomizationControlsUI();
      applyCustomizationToUI();
      scheduleSaveCustomTheme();
    });

    els.customVinylLightness?.addEventListener('input', () => {
      state.customTheme.vinylLightness = Number(els.customVinylLightness.value);
      applyCustomizationToUI();
      scheduleSaveCustomTheme();
    });

    els.customCloseBtn?.addEventListener('click', closeCustomizationModal);
    els.customOverlay?.addEventListener('click', (e) => {
      if (e.target === els.customOverlay) closeCustomizationModal();
    });

    els.customResetBtn?.addEventListener('click', () => {
      state.customTheme = {
        paletteEnabled: false,
        paletteHue: 265,
        paletteSat: 78,
        textColorEnabled: false,
        textHue: 265,
        textSat: 85,
        textLightness: 78,
        fontPreset: 'system',
        customFontName: '',
        bgSizeMode: 'cover',
        bgScale: 100,
        bgPosX: 50,
        bgPosY: 50,
        bgOpacity: 35,
        bgBlur: 6,
        vinylEnabled: true,
        vinylColorEnabled: false,
        vinylHue: 28,
        vinylSat: 88,
        vinylLightness: 58
      };
      state.customBgData = '';
      state.customFontData = '';
      if (isExtensionContextValid() && chrome.storage?.local) {
        chrome.storage.local.remove(['scLyricsCustomBgData', 'scLyricsCustomFontData']);
        chrome.storage.local.set({ scLyricsCustomTheme: state.customTheme });
      }
      syncCustomizationControlsUI();
      applyCustomizationToUI();
    });

    els.customThemeEnableSwitch?.addEventListener('click', () => {
      state.customTheme.paletteEnabled = !state.customTheme.paletteEnabled;
      syncCustomizationControlsUI();
      applyCustomizationToUI();
      scheduleSaveCustomTheme();
    });

    els.customTextEnableSwitch?.addEventListener('click', () => {
      state.customTheme.textColorEnabled = !state.customTheme.textColorEnabled;
      syncCustomizationControlsUI();
      applyCustomizationToUI();
      scheduleSaveCustomTheme();
    });

    els.customTextLightness?.addEventListener('input', () => {
      state.customTheme.textLightness = Number(els.customTextLightness.value);
      applyCustomizationToUI();
      scheduleSaveCustomTheme();
    });

    els.customFontChips?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-font]');
      if (!btn) return;
      state.customTheme.fontPreset = btn.dataset.font;
      syncCustomizationControlsUI();
      applyCustomizationToUI();
      scheduleSaveCustomTheme();
    });

    els.customFontUploadBtn?.addEventListener('click', () => {
      els.customFontFile?.click();
    });

    els.customFontFile?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        const dataUrl = String(reader.result || '');
        if (!dataUrl) return;
        state.customFontData = dataUrl;
        state.customTheme.fontPreset = 'custom';
        state.customTheme.customFontName = file.name.replace(/\.[^.]+$/, '');
        await loadAndRegisterCustomFont(dataUrl);
        if (isExtensionContextValid() && chrome.storage?.local) {
          chrome.storage.local.set({
            scLyricsCustomFontData: dataUrl,
            scLyricsCustomTheme: state.customTheme
          });
        }
        syncCustomizationControlsUI();
        applyCustomizationToUI();
      };
      reader.readAsDataURL(file);
      e.target.value = '';
    });

    els.customFontClearBtn?.addEventListener('click', () => {
      state.customFontData = '';
      state.customTheme.customFontName = '';
      if (state.customTheme.fontPreset === 'custom') {
        state.customTheme.fontPreset = 'system';
      }
      if (isExtensionContextValid() && chrome.storage?.local) {
        chrome.storage.local.remove('scLyricsCustomFontData');
        chrome.storage.local.set({ scLyricsCustomTheme: state.customTheme });
      }
      syncCustomizationControlsUI();
      applyCustomizationToUI();
    });

    els.customBgUploadBtn?.addEventListener('click', () => {
      els.customBgFile?.click();
    });

    els.customBgFile?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const compressed = await compressBackgroundImageFile(file);
        state.customBgData = compressed;
        if (isExtensionContextValid() && chrome.storage?.local) {
          chrome.storage.local.set({ scLyricsCustomBgData: compressed }, () => {
            if (chrome.runtime?.lastError) {
              showLyricsToast('Файл слишком большой для сохранения');
            }
          });
        }
        syncCustomizationControlsUI();
        applyCustomizationToUI();
      } catch (err) {
        showLyricsToast(err?.message || 'Не удалось загрузить изображение');
      }
      e.target.value = '';
    });

    els.customBgClearBtn?.addEventListener('click', () => {
      state.customBgData = '';
      if (isExtensionContextValid() && chrome.storage?.local) {
        chrome.storage.local.remove('scLyricsCustomBgData');
      }
      syncCustomizationControlsUI();
      applyCustomizationToUI();
    });

    const applyCustomBgUrl = () => {
      const rawUrl = String(els.customBgUrlInput?.value || '').trim();
      if (!rawUrl) return;
      if (!/^https?:\/\/\S+$/i.test(rawUrl)) {
        showLyricsToast('Укажите корректную ссылку http:// или https://');
        return;
      }
      state.customBgData = rawUrl;
      if (isExtensionContextValid() && chrome.storage?.local) {
        chrome.storage.local.set({ scLyricsCustomBgData: rawUrl });
      }
      syncCustomizationControlsUI();
      applyCustomizationToUI();
    };
    els.customBgUrlApply?.addEventListener('click', applyCustomBgUrl);
    els.customBgUrlInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        applyCustomBgUrl();
      }
    });

    els.customBgSizeSelect?.addEventListener('change', () => {
      state.customTheme.bgSizeMode = els.customBgSizeSelect.value;
      syncCustomizationControlsUI();
      applyCustomizationToUI();
      scheduleSaveCustomTheme();
    });

    const bindBgSlider = (inputEl, key, valEl, suffix) => {
      inputEl?.addEventListener('input', () => {
        const val = Number(inputEl.value);
        state.customTheme[key] = val;
        if (valEl) valEl.textContent = `${val}${suffix}`;
        applyCustomizationToUI();
        scheduleSaveCustomTheme();
      });
    };
    bindBgSlider(els.customBgScaleInput, 'bgScale', els.customBgScaleVal, '%');
    bindBgSlider(els.customBgPosXInput, 'bgPosX', els.customBgPosXVal, '%');
    bindBgSlider(els.customBgPosYInput, 'bgPosY', els.customBgPosYVal, '%');
    bindBgSlider(els.customBgOpacityInput, 'bgOpacity', els.customBgOpacityVal, '%');
    bindBgSlider(els.customBgBlurInput, 'bgBlur', els.customBgBlurVal, 'px');
    els.settingLiriqoRow.addEventListener('click', toggleUseLiriQo);
    els.settingAdblockRow.addEventListener('click', toggleAdblock);
    els.settingFontSmall.addEventListener('click', () => setLyricsFontSize('small'));
    els.settingFontMedium.addEventListener('click', () => setLyricsFontSize('medium'));
    els.settingFontLarge.addEventListener('click', () => setLyricsFontSize('large'));
    els.settingRomanizeRow.addEventListener('click', toggleRomanizeEnabled);
    els.settingKaraokeRow.addEventListener('click', toggleKaraokeEnabled);
    els.settingTransEnableRow.addEventListener('click', toggleTranslationEnabled);
    els.settingTransLangAuto.addEventListener('click', () => setTranslationLang('auto'));
    els.settingTransLangRu.addEventListener('click', () => setTranslationLang('ru'));
    els.settingTransLangEn.addEventListener('click', () => setTranslationLang('en'));
    els.settingTransModeUnder.addEventListener('click', () => setTranslationMode('under'));
    els.settingTransModeFull.addEventListener('click', () => setTranslationMode('full'));
    els.settingDevDiagRow.addEventListener('click', toggleDevDiagnostics);
    els.settingDiscordEnableRow.addEventListener('click', toggleDiscordEnabled);
    const setCoverMode = (enabled) => {
      state.coverMode = Boolean(enabled);
      els.dialog?.classList.toggle('is-cover-mode', state.coverMode);
      if (state.coverMode) {
        closeSettingsMenu();
        closeActionsMenu();
      }
    };
    els._setCoverMode = setCoverMode;

    els.bpArtBox?.addEventListener('click', (e) => {
      e.stopPropagation();
      setCoverMode(true);
    });
    els.coverBackBtn?.addEventListener('click', () => setCoverMode(false));
    els.coverLikeTrackBtn?.addEventListener('click', () => toggleSoundCloudLike('track'));
    els.bpLikeTrackBtn?.addEventListener('click', () => toggleSoundCloudLike('track'));
    els.coverLikePlaylistBtn?.addEventListener('click', () => toggleSoundCloudLike('playlist'));
    els.bpLikePlaylistBtn?.addEventListener('click', () => toggleSoundCloudLike('playlist'));

    els.coverPrev?.addEventListener('click', () => els.bpPrev?.click());
    els.coverPlay?.addEventListener('click', () => els.bpPlay?.click());
    els.coverNext?.addEventListener('click', () => els.bpNext?.click());
    els.coverSlider?.addEventListener('click', (e) => {
      const rect = els.coverSlider.getBoundingClientRect();
      if (!rect.width || !state.track.duration) return;
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      seekToSeconds(ratio * state.track.duration);
    });

    els.settingDiscordRetryBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      discordErrorToastDismissed = false;
      connectAndSyncDiscordRpc(true, true);
    });
    els.discordToastRetryBtn.addEventListener('click', () => {
      discordErrorToastDismissed = false;
      connectAndSyncDiscordRpc(true, true);
    });
    els.discordToastCloseBtn.addEventListener('click', () => hideDiscordStatusToast(true));
    els.settingDiscordListenRow.addEventListener('click', () =>
      toggleDiscordSubOption('discordShowListenBtn', 'scLyricsDiscordListenBtn')
    );
    els.settingDiscordProjectRow.addEventListener('click', () =>
      toggleDiscordSubOption('discordShowProjectBtn', 'scLyricsDiscordProjectBtn')
    );
    els.settingDiscordTimeRow.addEventListener('click', () =>
      toggleDiscordSubOption('discordShowTimestamps', 'scLyricsDiscordTimestamps')
    );
    els.settingDiscordLyricRow.addEventListener('click', () =>
      toggleDiscordSubOption('discordShowLyricLine', 'scLyricsDiscordShowLyric')
    );
    els.settingDiscordClientId.addEventListener('click', (e) => e.stopPropagation());
    els.settingDiscordClientId.addEventListener('input', () => {
      state.discordClientId = els.settingDiscordClientId.value.trim();
      chrome.storage?.local?.set({ scLyricsDiscordClientId: state.discordClientId });
    });
    els.settingDiscordClientId.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter' && state.discordEnabled) {
        connectAndSyncDiscordRpc(true, true);
      }
    });
    els.settingDiscordCopyExtId.addEventListener('click', async (e) => {
      e.stopPropagation();
      const idText = chrome.runtime?.id || '';
      if (!idText) return;
      const ok = await copyTextToClipboard(idText);
      showLyricsToast(ok ? 'ID расширения скопирован' : 'Не удалось скопировать ID');
    });
    els.settingDiscordTutorialBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      closeSettingsMenu();
      openDiscordTutorial(0);
    });
    els.discordTutClose.addEventListener('click', () => closeDiscordTutorial(false));
    els.discordTutOverlay.addEventListener('click', (e) => {
      if (e.target === els.discordTutOverlay) closeDiscordTutorial(false);
    });
    els.discordTutStepper.addEventListener('click', (e) => {
      const pill = e.target?.closest?.('.discord-tut-pill');
      if (!pill) return;
      const step = Number(pill.dataset.step);
      if (Number.isFinite(step)) {
        state.discordTutorialStep = step;
        renderDiscordTutorialStep();
      }
    });
    els.discordTutPrev.addEventListener('click', () => {
      if (state.discordTutorialStep > 0) {
        state.discordTutorialStep--;
        renderDiscordTutorialStep();
      }
    });
    els.discordTutNext.addEventListener('click', () => {
      if (state.discordTutorialStep < DISCORD_TUTORIAL_STEPS.length - 1) {
        state.discordTutorialStep++;
        renderDiscordTutorialStep();
      } else {
        closeDiscordTutorial(true);
      }
    });
    els.settingLastUpdateAction.addEventListener('click', (e) => {
      e.stopPropagation();
      if (state.lastUpdateInfo?.hasUpdate) {
        const targetUrl = state.lastUpdateInfo.releasesUrl || 'https://github.com/Crone720/SoundLyrics/releases';
        window.open(targetUrl, '_blank', 'noopener,noreferrer');
      } else {
        checkForExtensionUpdate(true);
      }
    });

    els.searchSrcAll.addEventListener('click', () => setSearchSource('all'));
    els.searchSrcLrclib.addEventListener('click', () => setSearchSource('lrclib'));
    els.searchSrcLiriqo.addEventListener('click', () => setSearchSource('liriqo'));

    const setPlayerVolumeNormalized = (rawVol) => {
      const vol = Math.max(0, Math.min(1, Number(rawVol) || 0));
      const muted = vol <= 0.005;
      volumeAdjustingUntil = Date.now() + 350;
      state.volume = vol;
      state.muted = muted;
      renderVolumeUI();
      callBridge('SET_VOLUME', { volume: vol, muted });
    };
    els._setPlayerVolumeNormalized = setPlayerVolumeNormalized;
    const setPlayerVolumeFromSlider = (pct) => setPlayerVolumeNormalized(pct / 100);

    els.bpVolRange.addEventListener('pointerdown', () => {
      volumeAdjustingUntil = Date.now() + 2000;
    });
    els.bpVolRange.addEventListener('input', () => {
      setPlayerVolumeFromSlider(Number(els.bpVolRange.value));
    });
    els.bpVolRange.addEventListener('change', () => {
      setPlayerVolumeFromSlider(Number(els.bpVolRange.value));
    });
    els.bpVolBtn.addEventListener('click', () => {
      volumeAdjustingUntil = Date.now() + 300;
      const res = callBridge('TOGGLE_MUTE');
      if (res && res.ok) {
        state.volume = Number.isFinite(res.volume) ? res.volume : state.volume;
        state.muted = Boolean(res.muted);
      } else {
        state.muted = !state.muted;
      }
      renderVolumeUI();
    });
    els.bpVolume.addEventListener('wheel', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const base = state.muted ? 0 : Math.round(state.volume * 100);
      const step = e.deltaY < 0 ? 5 : -5;
      setPlayerVolumeFromSlider(Math.max(0, Math.min(100, base + step)));
    }, { passive: false });

    els.queueRefreshBtn.addEventListener('click', () => syncQueue(true));

    els.autocorrectBtn.addEventListener('click', toggleAutoCorrect);
    els.autoscrollBtn.addEventListener('click', toggleAutoScroll);

    els.diagToggleBtn.addEventListener('click', () => {
      state.diagnosticsOpen = !state.diagnosticsOpen;
      els.diagDrawer.classList.toggle('is-open', state.diagnosticsOpen);
      els.diagToggleBtn.classList.toggle('is-active', state.diagnosticsOpen);
      renderDiagnosticsPanel();
    });

    els.diagDebugBtn.addEventListener('click', () => {
      state.debugLogging = !state.debugLogging;
      chrome.storage?.local?.set({ scLyricsDebugLog: state.debugLogging });
      els.diagDebugBtn.textContent = `Подробный лог: ${state.debugLogging ? 'Вкл' : 'Выкл'}`;
      if (state.debugLogging && state.lyrics.diagnostics?.logs) {
        debugLog('Diagnostic logs enabled:', state.lyrics.diagnostics);
      }
      renderDiagnosticsPanel();
    });

    let scrollMouseDown = { x: 0, y: 0 };
    els.lyricsScroll.addEventListener('mousedown', (e) => {
      scrollMouseDown = { x: e.clientX, y: e.clientY };
    });

    els.lyricsScroll.addEventListener('wheel', () => {
      stopLyricsScrollRaf();
      if (!state.autoScroll) return;
      state.userScrolledRecently = true;
      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => {
        state.userScrolledRecently = false;
      }, 4500);
    }, { passive: true });

    els.altLyricsBtn.addEventListener('click', requestAlternativeLyrics);
    els.altCloseBtn.addEventListener('click', () => {
      state.lyrics.alternativesOpen = false;
      updateAlternativesUI();
    });

    els.searchToggleBtn.addEventListener('click', () => {
      if (state.searchOpen) {
        state.searchOpen = false;
        els.searchBar.classList.remove('is-open');
        els.searchToggleBtn.classList.remove('is-active');
      } else {
        openSearchBar(false);
      }
    });

    const scheduleManualSearch = () => {
      updateSearchClearBtn();
      clearTimeout(searchDebounceTimer);
      clearTimeout(liriqoDebounceTimer);
      state.lastSearchQuery = els.searchInput.value;
      state.lastSearchTrackKey = state.trackKey;
      const q = els.searchInput.value.trim();
      if (!q) {
        searchSeq++;
        els.searchResults.innerHTML = '';
        return;
      }
      if (state.searchSource === 'liriqo') {
        if (q.length < 3) return;
        liriqoDebounceTimer = setTimeout(() => {
          runManualSearch({ allowLiriQo: true });
        }, 700);
        return;
      }
      searchDebounceTimer = setTimeout(() => {
        runManualSearch({ allowLiriQo: false });
      }, 300);
      if (state.searchSource === 'all' && q.length >= 3) {
        liriqoDebounceTimer = setTimeout(() => {
          runManualSearch({ allowLiriQo: true });
        }, 850);
      }
    };

    els.searchClearBtn?.addEventListener('click', () => {
      clearTimeout(searchDebounceTimer);
      clearTimeout(liriqoDebounceTimer);
      searchSeq++;
      els.searchInput.value = '';
      state.lastSearchQuery = '';
      state.lastSearchTrackKey = state.trackKey;
      els.searchResults.innerHTML = '';
      updateSearchClearBtn();
      els.searchInput.focus();
    });

    els.searchHelpBtn?.addEventListener('click', () => {
      openSearchTutorial();
    });

    els.searchTutClose?.addEventListener('click', closeSearchTutorial);
    els.searchTutDone?.addEventListener('click', closeSearchTutorial);
    els.searchTutOverlay?.addEventListener('click', (e) => {
      if (e.target === els.searchTutOverlay) closeSearchTutorial();
    });

    els.searchSubmitBtn.addEventListener('click', () => {
      clearTimeout(searchDebounceTimer);
      clearTimeout(liriqoDebounceTimer);
      runManualSearch({ allowLiriQo: true });
    });
    els.searchInput.addEventListener('input', scheduleManualSearch);
    els.searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        clearTimeout(searchDebounceTimer);
        clearTimeout(liriqoDebounceTimer);
        runManualSearch({ allowLiriQo: true });
      }
    });

    els.bpPlay.addEventListener('click', () => {
      document.querySelector('.playControl')?.click();
    });
    els.bpPrev.addEventListener('click', () => {
      document.querySelector('.skipControl__previous')?.click();
    });
    els.bpNext.addEventListener('click', () => {
      document.querySelector('.skipControl__next')?.click();
    });

    els.bpSlider.addEventListener('click', (e) => {
      const rect = els.bpSlider.getBoundingClientRect();
      if (!rect.width || !state.track.duration) return;
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      seekToSeconds(ratio * state.track.duration);
    });

    els._getScrollMouseDown = () => scrollMouseDown;
  }

  function renderManualSearchResults(results, { liriqoPending = false, errorNotes = [] } = {}) {
    if (!els.searchResults) return;
    els.searchResults.innerHTML = '';

    for (const item of results) {
      const btn = document.createElement('button');
      btn.className = 'search-result-item';
      const tag = item.syncedLyrics
        ? (item.hasWordTiming ? 'Karaoke' : 'Synced')
        : item.instrumental
          ? 'Instrumental'
          : 'Plain';
      const tagClass = tag === 'Karaoke'
        ? 'is-karaoke'
        : tag === 'Synced'
          ? 'is-synced'
          : 'is-plain';
      const srcLabel = item.sourceLabel || (item.source === 'liriqo' ? `LiriQo · ${item.upstreamProvider || item.provider}` : 'LRCLIB');
      const durText = item.duration > 0 ? ` · ${formatTime(item.duration)}` : '';
      const trackTitle = escapeHtml(item.trackName || 'Без названия');
      const artistName = escapeHtml(item.artistName || 'Неизвестный исполнитель');
      btn.innerHTML = `
        <div class="search-result-main">
          <div class="search-result-title">${trackTitle}</div>
          <div class="search-result-sub">${artistName} · ${escapeHtml(srcLabel)}${durText}</div>
        </div>
        <div class="search-result-meta">
          <span class="search-type-pill ${tagClass}">${tag}</span>
        </div>
      `;
      btn.addEventListener('click', () => {
        selectAlternativeRecord(item);
      });
      els.searchResults.appendChild(btn);
    }

    if (liriqoPending) {
      const pendingNote = document.createElement('div');
      pendingNote.style.cssText = 'display:flex;flex-direction:column;gap:5px;padding:6px 4px;';
      pendingNote.innerHTML = `
        <div class="md3-linear-loader is-compact">
          <div class="md3-linear-bar is-primary"></div>
          <div class="md3-linear-bar is-secondary"></div>
        </div>
        <span style="font-size:11px;opacity:.75;">Загружаем результаты из LiriQo (Apple Music, NetEase, Unison и др.)...</span>
      `;
      els.searchResults.appendChild(pendingNote);
    } else if (results.length === 0) {
      const msg = errorNotes.length > 0 ? errorNotes.join(' · ') : 'Ничего не найдено';
      els.searchResults.innerHTML = `<div style="font-size:12px;opacity:.75;padding:6px 4px;">${escapeHtml(msg)}</div>`;
    } else if (errorNotes.length > 0) {
      const warn = document.createElement('div');
      warn.style.cssText = 'font-size:11px;opacity:.7;padding:4px 4px;';
      warn.textContent = errorNotes.join(' · ');
      els.searchResults.appendChild(warn);
    }
  }

  function runManualSearch({ allowLiriQo = true } = {}) {
    const query = els.searchInput.value.trim();
    if (!query) return;

    const seq = ++searchSeq;
    const requestTrackKey = state.trackKey;
    const srcMode = state.searchSource || 'all';
    const wantLrclib = srcMode === 'all' || srcMode === 'lrclib';
    const wantLiriqo = srcMode === 'liriqo' || (srcMode === 'all' && allowLiriQo);

    const ctx = {
      artist: state.track.artist,
      title: state.track.title,
      duration: state.track.duration
    };

    els.searchResults.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:6px;padding:6px 4px;">
        <div class="md3-linear-loader is-compact">
          <div class="md3-linear-bar is-primary"></div>
          <div class="md3-linear-bar is-secondary"></div>
        </div>
        <span style="font-size:12px;opacity:.75;">Поиск в ${
          srcMode === 'liriqo' ? 'LiriQo (11 провайдеров)' : wantLiriqo ? 'LRCLIB и LiriQo' : 'LRCLIB'
        }...</span>
      </div>
    `;

    let lrclibDone = !wantLrclib;
    let liriqoDone = !wantLiriqo;
    let lrclibResults = [];
    let liriqoResults = [];
    const errorNotes = [];

    const flushMerged = () => {
      if (seq !== searchSeq || state.trackKey !== requestTrackKey) return;
      const combined = [...lrclibResults, ...liriqoResults];
      const unique =
        LyricsSearch && typeof LyricsSearch.deduplicateCandidates === 'function'
          ? LyricsSearch.deduplicateCandidates(combined)
          : combined;
      const usable = unique.filter((r) => r.syncedLyrics || r.plainLyrics || r.instrumental);
      renderManualSearchResults(usable.slice(0, 25), {
        liriqoPending: wantLiriqo && !liriqoDone,
        errorNotes: lrclibDone && liriqoDone ? errorNotes : []
      });
    };

    if (wantLrclib) {
      chrome.runtime.sendMessage(
        { type: 'LRCLIB_SEARCH', query, context: ctx },
        (res) => {
          if (seq !== searchSeq || state.trackKey !== requestTrackKey) return;
          lrclibDone = true;
          if (chrome.runtime.lastError || !res || !res.ok) {
            errorNotes.push(chrome.runtime.lastError?.message || res?.error || 'Ошибка LRCLIB');
          } else {
            lrclibResults = res.results || [];
          }
          flushMerged();
        }
      );
    }

    if (wantLiriqo) {
      chrome.runtime.sendMessage(
        { type: 'LIRIQO_SEARCH', query, context: ctx },
        (res) => {
          if (seq !== searchSeq || state.trackKey !== requestTrackKey) return;
          liriqoDone = true;
          if (chrome.runtime.lastError || !res || !res.ok) {
            errorNotes.push(chrome.runtime.lastError?.message || res?.error || 'Ошибка LiriQo');
          } else {
            liriqoResults = res.results || [];
          }
          flushMerged();
        }
      );
    }
  }

  function selectAllLyricsText() {
    if (!state.isOpen || !els.lyricsScroll) return;
    if (state.lyrics.mode !== 'synced' && state.lyrics.mode !== 'plain') return;
    const target =
      els.lyricsScroll.querySelector('.lyrics-plain-lines') ||
      els.lyricsScroll.querySelector('.lyrics-plain') ||
      els.lyricsScroll;
    try {
      const sel =
        typeof shadowRoot?.getSelection === 'function'
          ? shadowRoot.getSelection()
          : window.getSelection();
      if (!sel) return;
      const range = document.createRange();
      range.selectNodeContents(target);
      sel.removeAllRanges();
      sel.addRange(range);
    } catch {
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

function updateAutoCorrectUI() {
    if (!els.autocorrectBtn) return;

    const warp = state.lyrics.warp;
    const isSynced = state.lyrics.mode === 'synced';
    els.autocorrectBtn.classList.toggle('is-active', state.autoCorrect);

    if (state.autoCorrect && isSynced && warp && warp.active) {
      els.autocorrectLabel.textContent = `Авто-Корректировка · ${(warp.playbackSpeed || 1).toFixed(2)}×`;
      els.autocorrectBtn.classList.add('is-warping');
    } else {
      els.autocorrectLabel.textContent = 'Авто-Корректировка';
      els.autocorrectBtn.classList.remove('is-warping');
    }
  }

  function renderDiagnosticsPanel() {
    if (!els.diagGrid || !state.diagnosticsOpen) return;
    const d = state.lyrics.diagnostics;

    if (!d) {
      els.diagGrid.innerHTML = `<div class="diag-card"><div class="diag-label">Статус</div><div class="diag-val">Ожидание синхронизированного трека</div></div>`;
      els.diagSegments.innerHTML = '';
      els.diagLogs.style.display = 'none';
      return;
    }

    const pollutedNote = d.wasLrclibDurationPolluted
      ? ` (исправлено с ${formatTime(d.rawLrclibDuration)})`
      : '';

    const cards = [
      { label: 'Тип модификации', val: d.modificationType || '—' },
      { label: 'Глобальная скорость', val: `${d.globalSpeed}× (k=${d.globalStretchK}, сдвиг ${d.introOffsetSec >= 0 ? '+' : ''}${d.introOffsetSec}с)` },
      { label: 'Статус аудиоанализа', val: d.audioStatus || '—' },
      { label: 'Алгоритм', val: d.algorithm || '—' },
      { label: 'Опорные точки', val: d.anchorsTotal > 0 ? `${d.anchorsAccepted} / ${d.anchorsTotal} принято (отброшено ${d.anchorsRejected})` : 'Глобальная верификация' },
      { label: 'Confidence Score', val: `${((d.confidenceScore || 0) * 100).toFixed(1)}%` },
      { label: 'Оценка ошибки', val: `Средн. ±${d.meanErrorSec}с · Макс ${d.maxErrorSec}с` },
      { label: 'Длительности', val: `Ориг ${formatTime(d.origDuration)}${pollutedNote} → SC ${formatTime(d.scDuration)}` },
      { label: 'Fallback', val: d.fallbackReason || 'Не требуется (активен анализ сигнала)' }
    ];

    els.diagGrid.innerHTML = cards
      .map(
        (c) => `
          <div class="diag-card">
            <div class="diag-label">${escapeHtml(c.label)}</div>
            <div class="diag-val">${escapeHtml(String(c.val))}</div>
          </div>
        `
      )
      .join('');

    if (Array.isArray(d.segments) && d.segments.length > 0) {
      els.diagSegments.innerHTML = d.segments
        .map(
          (s, idx) =>
            `<span class="diag-seg-chip">Сегмент ${idx + 1} (${s.startRef}–${s.endRef}с): ${s.localSpeed}× (k=${s.localK}, conf ${(s.confidence * 100).toFixed(0)}%)</span>`
        )
        .join('');
    } else {
      els.diagSegments.innerHTML = '';
    }

    if (state.debugLogging && Array.isArray(d.logs) && d.logs.length > 0) {
      els.diagLogs.style.display = 'block';
      els.diagLogs.textContent = d.logs.join('\n');
    } else {
      els.diagLogs.style.display = 'none';
    }
  }

  function buildOriginalWordSpansHtml(line) {
    if (!line) return '';
    if (state.karaokeEnabled && Array.isArray(line.words) && line.words.length > 0) {
      return line.words
        .map((w, wi) => {
          const sp = w.spaceAfter ? ' ' : '';
          return `<span class="lyric-word" data-wi="${wi}">${escapeHtml(w.text)}</span>${sp}`;
        })
        .join('');
    }
    return escapeHtml(line.text || '');
  }

  function setSyncedLineTextDOM(div, line, translatedText, showTrans, transMode, romanText, showRoman) {
    if (!line || !line.text) return;
    const hasWords = Boolean(state.karaokeEnabled && Array.isArray(line.words) && line.words.length > 0);
    const useFullTrans = Boolean(showTrans && translatedText && transMode === 'full');

    if (useFullTrans) {
      div.textContent = translatedText;
      return;
    }

    const needSublines = Boolean((showRoman && romanText) || (showTrans && translatedText));
    if (!needSublines && !hasWords) {
      div.textContent = line.text;
      return;
    }

    const origInner = buildOriginalWordSpansHtml(line);
    if (!needSublines) {
      div.innerHTML = `<span class="lyric-orig">${origInner}</span>`;
      return;
    }

    let html = `<span class="lyric-orig">${origInner}</span>`;
    if (showRoman && romanText) {
      html += `<span class="lyric-roman">${escapeHtml(romanText)}</span>`;
    }
    if (showTrans && translatedText) {
      html += `<span class="lyric-trans">${escapeHtml(translatedText)}</span>`;
    }
    div.innerHTML = html;
  }

  function renderSyncedLinesDOM() {
    if (!els.lyricsScroll || state.lyrics.mode !== 'synced') return;
    const lines = state.lyrics.lines;
    const existing = els.lyricsScroll.querySelectorAll('.lyric-line');

    const showTrans = Boolean(state.translationEnabled && state.translationActive && hasValidTranslationForCurrentLang());
    const transLines = showTrans ? state.lyrics.translation.translatedLines : [];
    const showRoman = Boolean(
      state.romanizeEnabled &&
      !(showTrans && state.translationMode === 'full') &&
      state.lyrics.romanization &&
      Array.isArray(state.lyrics.romanization.romanizedLines) &&
      state.lyrics.romanization.romanizedLines.length > 0
    );
    const romanLines = showRoman ? state.lyrics.romanization.romanizedLines : [];
    const hasWords = Boolean(state.karaokeEnabled && lines.some((l) => Array.isArray(l?.words) && l.words.length > 0));
    const transSig = `${state.trackKey}|${state.lyrics.meta?.id || ''}|${hasWords}|${showTrans}|${state.translationMode}|${state.translationLang}|${transLines.length}|${showRoman}|${romanLines.length}`;

    if (existing.length === lines.length && existing.length > 0) {
      if (els.lyricsScroll.dataset.transSig !== transSig) {
        els.lyricsScroll.dataset.transSig = transSig;
        existing.forEach((div, idx) => {
          const line = lines[idx];
          if (line && line.text) {
            setSyncedLineTextDOM(
              div,
              line,
              transLines[idx] || '',
              showTrans,
              state.translationMode,
              romanLines[idx] || line.romanization || '',
              showRoman
            );
          }
        });
      }
      return;
    }

    els.lyricsScroll.dataset.transSig = transSig;
    els.lyricsScroll.innerHTML = '';
    lines.forEach((line, idx) => {
      const div = document.createElement('div');
      div.className = 'lyric-line';
      if (!line.text) {
        div.classList.add('is-empty-beat');
        div.innerHTML = `
          <span class="gap-dots" aria-label="Музыкальная пауза">
            <span class="gap-dot"></span>
            <span class="gap-dot"></span>
            <span class="gap-dot"></span>
          </span>
          <span class="gap-countdown" aria-hidden="true">
            <span class="gap-countdown-track">
              <span class="gap-countdown-fill"></span>
            </span>
            <span class="gap-count-num">5</span>
          </span>
        `;
      } else {
        setSyncedLineTextDOM(
          div,
          line,
          transLines[idx] || '',
          showTrans,
          state.translationMode,
          romanLines[idx] || line.romanization || '',
          showRoman
        );
      }
      div.addEventListener('click', (e) => {
        const down = els._getScrollMouseDown ? els._getScrollMouseDown() : { x: e.clientX, y: e.clientY };
        const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5;
        const activeSel =
          (typeof shadowRoot?.getSelection === 'function'
            ? shadowRoot.getSelection()?.toString()
            : window.getSelection()?.toString()) || '';
        if (moved || activeSel.trim().length > 0) return;

        const targetTime = state.lyrics.lines[idx]?.time ?? line.time;
        seekToSeconds(targetTime);
        updateActiveLyricLine(false);
      });
      els.lyricsScroll.appendChild(div);
    });
  }

  function renderPlainLyricsDOM() {
    if (!els.lyricsScroll || state.lyrics.mode !== 'plain') return;
    const plainText = state.lyrics.plainText || '';
    const showTrans = Boolean(state.translationEnabled && state.translationActive && hasValidTranslationForCurrentLang());
    const showRoman = Boolean(
      state.romanizeEnabled &&
      !(showTrans && state.translationMode === 'full') &&
      state.lyrics.romanization &&
      Array.isArray(state.lyrics.romanization.romanizedLines) &&
      state.lyrics.romanization.romanizedLines.some(Boolean)
    );

    if (!showTrans && !showRoman) {
      els.lyricsScroll.innerHTML = `<div class="lyrics-plain">${escapeHtml(plainText)}</div>`;
      return;
    }

    const tr = state.lyrics.translation;
    if (showTrans && state.translationMode === 'full') {
      const fullText = tr.translatedPlainText || (tr.translatedLines || []).join('\n') || plainText;
      els.lyricsScroll.innerHTML = `<div class="lyrics-plain">${escapeHtml(fullText)}</div>`;
      return;
    }

    const origLines = plainText.split(/\r?\n/);
    const transLines = showTrans ? (tr.translatedLines || []) : [];
    const romanLines = showRoman ? (state.lyrics.romanization.romanizedLines || []) : [];
    const container = document.createElement('div');
    container.className = 'lyrics-plain-lines';

    for (let i = 0; i < origLines.length; i++) {
      const orig = origLines[i];
      const trimmed = orig.trim();
      if (!trimmed) {
        const blank = document.createElement('div');
        blank.className = 'lyrics-plain-blank';
        container.appendChild(blank);
        continue;
      }
      const pair = document.createElement('div');
      pair.className = 'lyrics-plain-pair';
      const origEl = document.createElement('div');
      origEl.className = 'lyrics-plain-orig';
      origEl.textContent = orig;
      pair.appendChild(origEl);

      const roman = (romanLines[i] || '').trim();
      if (roman) {
        const romEl = document.createElement('div');
        romEl.className = 'lyrics-plain-roman';
        romEl.textContent = roman;
        pair.appendChild(romEl);
      }

      const trans = (transLines[i] || '').trim();
      if (trans) {
        const transEl = document.createElement('div');
        transEl.className = 'lyrics-plain-trans';
        transEl.textContent = trans;
        pair.appendChild(transEl);
      }
      container.appendChild(pair);
    }

    els.lyricsScroll.innerHTML = '';
    els.lyricsScroll.appendChild(container);
  }

  function createQueueItemButton(item) {
    const btn = document.createElement('button');
    const classes = ['queue-item'];
    if (item.isActive || item.isCurrent) classes.push('is-active');
    else if (item.isHistory) classes.push('is-history');
    btn.className = classes.join(' ');
    btn.innerHTML = `
      <div class="queue-art-box">
        ${ICON_NOTES}
        ${item.artwork ? `<img class="queue-art" src="${escapeHtml(item.artwork)}" alt="" />` : ''}
      </div>
      <div class="queue-meta">
        <div class="queue-track">${escapeHtml(item.title)}</div>
        <div class="queue-artist">${escapeHtml(item.artist || 'SoundCloud')}</div>
      </div>
    `;
    const img = btn.querySelector('.queue-art');
    if (img) {
      img.addEventListener('error', () => img.remove());
    }
    btn.addEventListener('click', () => playQueueItem(item));
    return btn;
  }

  function renderQueue() {
    if (!els.queueList) return;
    const items = state.queue;

    if (items.length === 0) {
      els.queueCount.textContent = '0';
      els.queueList.innerHTML = `
        <div class="queue-empty">
          ${ICON_QUEUE}
          <div>Очередь SoundCloud пуста или ещё не загружена.</div>
        </div>
      `;
      return;
    }

    const historyItems = items.filter((x) => x.isHistory);
    const currentItems = items.filter((x) => x.isCurrent || (!x.isHistory && x.isActive));
    const upcomingItems = items.filter((x) => !x.isHistory && !x.isCurrent && !x.isActive);

    els.queueCount.textContent = String(currentItems.length + upcomingItems.length);
    els.queueList.innerHTML = '';

    if (historyItems.length > 0) {
      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'queue-history-toggle';
      toggleBtn.innerHTML = `
        <span>История (${historyItems.length})</span>
        <span>${state.showQueueHistory ? 'Скрыть ▲' : 'Показать ▼'}</span>
      `;
      toggleBtn.addEventListener('click', () => {
        state.showQueueHistory = !state.showQueueHistory;
        renderQueue();
      });
      els.queueList.appendChild(toggleBtn);

      if (state.showQueueHistory) {
        for (const hItem of historyItems) {
          els.queueList.appendChild(createQueueItemButton(hItem));
        }
      }
    }

    if (currentItems.length > 0) {
      const curLabel = document.createElement('div');
      curLabel.className = 'queue-section-label';
      curLabel.textContent = 'Сейчас играет';
      els.queueList.appendChild(curLabel);
      for (const cItem of currentItems) {
        els.queueList.appendChild(createQueueItemButton(cItem));
      }
    }

    if (upcomingItems.length > 0) {
      const nextLabel = document.createElement('div');
      nextLabel.className = 'queue-section-label';
      nextLabel.textContent = `Далее (${upcomingItems.length})`;
      els.queueList.appendChild(nextLabel);
      for (const uItem of upcomingItems) {
        els.queueList.appendChild(createQueueItemButton(uItem));
      }
    }
  }

  function updateAlternativesUI(errorMsg = '') {
    if (!els.altLyricsBtn || !els.alternativesPanel) return;

    els.altLyricsBtn.classList.toggle('is-active', Boolean(state.lyrics.alternativesOpen));

    if (!state.lyrics.alternativesOpen) {
      els.alternativesPanel.classList.remove('is-open');
      return;
    }

    els.alternativesPanel.classList.add('is-open');

    if (state.lyrics.alternativesLoading) {
      els.altTitle.textContent = 'Поиск альтернативных вариантов в LRCLIB и LiriQo...';
      els.altList.innerHTML = `
        <div class="md3-linear-loader is-compact" style="margin:6px 0;">
          <div class="md3-linear-bar is-primary"></div>
          <div class="md3-linear-bar is-secondary"></div>
        </div>
      `;
      return;
    }

    if (state.lyrics.status === 'not_found') {
      els.altTitle.textContent = 'Возможные варианты текста';
    } else if (!state.lyrics.identity?.verified) {
      els.altTitle.textContent = 'Подбор другого текста (LRCLIB + LiriQo)';
    } else {
      els.altTitle.textContent = 'Другие подтверждённые варианты текста';
    }

    const items = (state.lyrics.alternatives || []).slice(0, 3);
    if (errorMsg || items.length === 0) {
      els.altList.innerHTML = `
        <div class="alt-empty-row">
          <span>${escapeHtml(errorMsg || 'Других подходящих вариантов не найдено. Попробуйте уточнить запрос ниже.')}</span>
          <button class="ac-mini-btn" id="alt-focus-input-btn">К поиску</button>
        </div>
      `;
      const focusBtn = els.altList.querySelector('#alt-focus-input-btn');
      if (focusBtn) {
        focusBtn.addEventListener('click', () => {
          els.searchInput?.focus();
          els.searchInput?.select();
        });
      }
      return;
    }

    els.altList.innerHTML = '';
    for (const item of items) {
      const btn = document.createElement('button');
      btn.className = 'alt-item';
      const syncTag = item.syncedLyrics
        ? (item.hasWordTiming ? 'Karaoke' : 'Synced')
        : item.instrumental
          ? 'Instrumental'
          : 'Plain';
      const srcLabel = item.sourceLabel || (item.source === 'liriqo' ? `LiriQo · ${item.upstreamProvider || item.provider}` : 'LRCLIB');
      const durText = item.duration > 0 ? ` · ${formatTime(item.duration)}` : '';
      const subParts = [item.artistName || 'Неизвестный исполнитель'];
      if (item.albumName) subParts.push(item.albumName);
      btn.innerHTML = `
        <div class="alt-item-main">
          <div class="alt-item-title">${escapeHtml(item.trackName || state.track.title || 'Без названия')}</div>
          <div class="alt-item-sub">${escapeHtml(subParts.join(' · '))}</div>
        </div>
        <div class="alt-item-meta">
          <span class="md3-badge">${escapeHtml(srcLabel)} · ${syncTag}${durText}</span>
        </div>
      `;
      btn.addEventListener('click', () => selectAlternativeRecord(item));
      els.altList.appendChild(btn);
    }
  }

  function renderVolumeUI() {
    if (!els.bpVolBtn || !els.bpVolRange) return;
    const pct = state.muted ? 0 : Math.round(Math.max(0, Math.min(1, state.volume)) * 100);
    if (Number(els.bpVolRange.value) !== pct) {
      els.bpVolRange.value = String(pct);
    }
    const frac = pct / 100;
    if (els.bpVolFill) els.bpVolFill.style.transform = `scaleX(${frac.toFixed(3)})`;
    if (els.bpVolThumb) els.bpVolThumb.style.left = `calc(${frac} * (100% - 12px) + 6px)`;

    if (state.muted || pct === 0) {
      els.bpVolBtn.innerHTML = ICON_VOLUME_MUTE;
      els.bpVolBtn.title = 'Включить звук';
    } else if (pct < 50) {
      els.bpVolBtn.innerHTML = ICON_VOLUME_LOW;
      els.bpVolBtn.title = `Громкость ${pct}% (нажмите, чтобы выключить)`;
    } else {
      els.bpVolBtn.innerHTML = ICON_VOLUME_HIGH;
      els.bpVolBtn.title = `Громкость ${pct}% (нажмите, чтобы выключить)`;
    }
  }

  function renderLyrics() {
    if (!els.lyricsScroll) return;

    const { title, artist } = state.track;
    els.lyricsTitle.textContent = title || 'Нет активного трека';
    els.lyricsArtist.textContent = artist || '—';

    const { status, mode, lines, plainText, error, meta } = state.lyrics;
    const baseSrc = meta?.sourceLabel || (meta?.source === 'liriqo' ? `LiriQo · ${meta?.upstreamProvider || meta?.provider || ''}` : 'LRCLIB');

    if (mode === 'synced') {
      els.lyricsBadge.textContent = `${baseSrc} · Synced`;
    } else if (mode === 'plain') {
      els.lyricsBadge.textContent = `${baseSrc} · Plain`;
    } else if (mode === 'instrumental') {
      els.lyricsBadge.textContent = `${baseSrc} · Instrumental`;
    } else {
      els.lyricsBadge.textContent = state.useLiriQoFallback ? 'LRCLIB · LiriQo' : 'LRCLIB';
    }

    updateAutoCorrectUI();
    renderDiagnosticsPanel();
    updateAlternativesUI();
    renderTranslateButtonUI();

    if (status === 'idle') {
      els.lyricsScroll.innerHTML = `
        <div class="lyrics-state">
          <div class="lyrics-state-title">Включите трек на SoundCloud</div>
          <div class="lyrics-state-sub">Текст песни автоматически загрузится из LRCLIB и LiriQo.</div>
        </div>
      `;
      return;
    }

    if (status === 'loading') {
      els.lyricsScroll.innerHTML = `
        <div class="lyrics-state">
          <div class="md3-linear-loader" role="progressbar" aria-label="Загрузка текста">
            <div class="md3-linear-bar is-primary"></div>
            <div class="md3-linear-bar is-secondary"></div>
          </div>
          <div class="lyrics-state-sub">Ищем текст песни в LRCLIB${state.useLiriQoFallback ? ' и LiriQo' : ''}...</div>
        </div>
      `;
      return;
    }

    if (status === 'error') {
      els.lyricsScroll.innerHTML = `
        <div class="lyrics-state">
          <div class="lyrics-state-title">Не удалось загрузить текст</div>
          <div class="lyrics-state-sub">${escapeHtml(error)}</div>
        </div>
      `;
      return;
    }

    if (status === 'not_found') {
      const hasAlts = state.lyrics.alternatives && state.lyrics.alternatives.length > 0;
      els.lyricsScroll.innerHTML = `
        <div class="lyrics-state">
          <div class="lyrics-state-title">Текст не найден</div>
          <div class="lyrics-state-sub">${
            hasAlts
              ? 'В LRCLIB нет точного совпадения, но найдены похожие варианты. Откройте «Поиск» сверху, чтобы выбрать или уточнить запрос.'
              : 'В LRCLIB нет точного совпадения. Нажмите «Поиск» сверху — название песни подставится автоматически.'
          }</div>
          <button class="md3-filled-btn" id="nf-open-search-btn" style="height:36px;padding:0 18px;font-size:13px;">${
            hasAlts ? 'Открыть «Поиск» и варианты' : 'Открыть «Поиск»'
          }</button>
        </div>
      `;
      const nfBtn = els.lyricsScroll.querySelector('#nf-open-search-btn');
      if (nfBtn) {
        nfBtn.addEventListener('click', () => {
          if (els._openSearchBar) els._openSearchBar(hasAlts);
        });
      }
      return;
    }

    updateActionsMenuUI();

    if (mode === 'instrumental') {
      stopKaraokeRaf();
      els.lyricsScroll.innerHTML = `
        <div class="lyrics-state">
          <div class="lyrics-state-title">Инструментальный трек</div>
          <div class="lyrics-state-sub">У этой композиции нет вокального текста.</div>
        </div>
      `;
      return;
    }

    if (mode === 'synced') {
      els.lyricsScroll.dataset.transSig = '';
      els.lyricsScroll.innerHTML = '';
      renderSyncedLinesDOM();
      renderTranslateButtonUI();
      updateActiveLyricLine(true);
      ensureKaraokeRaf();
      return;
    }

    if (mode === 'plain') {
      stopKaraokeRaf();
      renderPlainLyricsDOM();
      renderTranslateButtonUI();
    }
  }

  function renderBottomPanel() {
    if (!els.bpTitle) return;
    const t = state.track;

    els.bpTitle.textContent = t.title || 'Нет трека';
    els.bpArtist.textContent = t.artist || 'SoundCloud';
    if (els.coverTitle) els.coverTitle.textContent = t.title || 'Нет трека';
    if (els.coverArtist) els.coverArtist.textContent = t.artist || 'SoundCloud';

    if (t.artwork) {
      if (els.bpArt.dataset.lastSrc !== t.artwork) {
        els.bpArt.dataset.lastSrc = t.artwork;
        els.bpArt.src = t.artwork;
      }
      els.bpArt.style.display = 'block';
      if (els.coverArtImg) {
        if (els.coverArtImg.dataset.lastSrc !== t.artwork) {
          els.coverArtImg.dataset.lastSrc = t.artwork;
          els.coverArtImg.src = t.artwork;
        }
        els.coverArtImg.style.display = 'block';
      }
    } else {
      els.bpArt.removeAttribute('src');
      els.bpArt.dataset.lastSrc = '';
      els.bpArt.style.display = 'none';
      if (els.coverArtImg) {
        els.coverArtImg.removeAttribute('src');
        els.coverArtImg.dataset.lastSrc = '';
        els.coverArtImg.style.display = 'none';
      }
    }

    els.bpPlay.innerHTML = t.isPlaying ? ICON_PAUSE : ICON_PLAY;
    els.bpPlay.classList.toggle('is-playing', t.isPlaying);
    if (els.coverPlay) {
      els.coverPlay.innerHTML = t.isPlaying ? ICON_PAUSE : ICON_PLAY;
      els.coverPlay.classList.toggle('is-playing', t.isPlaying);
    }
    const vinylSpin = Boolean(t.isPlaying && state.customTheme?.vinylEnabled !== false);
    els.bpVinylDisc?.classList.toggle('is-spinning', vinylSpin);
    els.coverVinylDisc?.classList.toggle('is-spinning', vinylSpin);
    syncLikeButtonsUI();

    const curText = t.timePassedText || formatTime(t.currentTime);
    const durText = t.durationText || formatTime(t.duration);
    els.bpTimeCur.textContent = curText;
    els.bpTimeDur.textContent = durText;
    if (els.coverTimeCur) els.coverTimeCur.textContent = curText;
    if (els.coverTimeDur) els.coverTimeDur.textContent = durText;

    const pct = t.duration > 0 ? Math.max(0, Math.min(100, (t.currentTime / t.duration) * 100)) : 0;
    els.bpSliderFill.style.width = `${pct}%`;
    if (els.coverSliderFill) els.coverSliderFill.style.width = `${pct}%`;
    renderVolumeUI();
  }

function openModal() {
    ensureModal();
    state.isOpen = true;
    document.documentElement.dataset.scLyricsOpen = '1';
    document.documentElement.classList.add('sc-lyrics-scroll-lock');
    document.body?.classList.add('sc-lyrics-scroll-lock');
    els.scrim.classList.add('is-open');
    document.getElementById(BTN_ID)?.classList.add('is-active');
    const volRes = callBridge('GET_VOLUME');
    if (volRes && volRes.ok && Number.isFinite(volRes.volume)) {
      state.volume = volRes.volume;
      state.muted = Boolean(volRes.muted);
    }
    syncPlayerState();
    renderBottomPanel();
    renderLyrics();
    renderQueue();
    syncQueue(false);
    ensureKaraokeRaf();
    checkForExtensionUpdate(false);
    if (state.discordEnabled) {
      if (!state.discordConnected) {
        connectAndSyncDiscordRpc(false, true);
      } else {
        syncDiscordActivityIfNeeded(true);
      }
    }
  }

  function closeModal() {
    if (!els.scrim) return;
    if (els._closeSettingsMenu) els._closeSettingsMenu();
    if (els._closeActionsMenu) els._closeActionsMenu();
    stopKaraokeRaf();
    stopLyricsScrollRaf();
    state.isOpen = false;
    delete document.documentElement.dataset.scLyricsOpen;
    document.documentElement.classList.remove('sc-lyrics-scroll-lock');
    document.body?.classList.remove('sc-lyrics-scroll-lock');
    els.scrim.classList.remove('is-open');
    document.getElementById(BTN_ID)?.classList.remove('is-active');
  }

  function toggleModal() {
    if (state.isOpen) closeModal();
    else openModal();
  }

  function isBarLightTheme(el) {
    let cur = el;
    while (cur && cur !== document.body) {
      const bg = getComputedStyle(cur).backgroundColor;
      const m = bg && bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
      if (m && (m[4] === undefined || parseFloat(m[4]) > 0.2)) {
        const lum = 0.299 * +m[1] + 0.587 * +m[2] + 0.114 * +m[3];
        return lum > 140;
      }
      cur = cur.parentElement;
    }
    return false;
  }

  function injectPlayerButton() {
    if (document.getElementById(BTN_ID)) return;

    const container =
      document.querySelector('.playControls__elements') ||
      document.querySelector('.playControls__inner') ||
      document.querySelector('.playControls');

    if (!container) return;

    const btn = document.createElement('button');
    btn.id = BTN_ID;
    btn.type = 'button';
    btn.className = 'sc-lyrics-bar-btn';
    if (isBarLightTheme(container)) {
      btn.classList.add('is-light-bar');
    }
    btn.title = 'Текст песни и очередь (SoundLyrics)';
    btn.setAttribute('aria-label', 'Открыть текст песни и очередь');
    btn.innerHTML = ICON_NOTES;
    if (state.isOpen) btn.classList.add('is-active');

    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleModal();
    });

    container.appendChild(btn);
    syncSiteVinylDisc();
  }

function syncPlayerState() {
    if (!isExtensionContextValid()) {
      if (syncTimer) {
        clearInterval(syncTimer);
        syncTimer = null;
      }
      stopKaraokeRaf();
      stopLyricsScrollRaf();
      return;
    }
    const prevDuration = state.track.duration;
    const next = readTrackFromDOM();

    if (state.isOpen) {
      const bridged = callBridge('GET_QUEUE');
      if (bridged && bridged.ok) {
        if (bridged.activeMeta && Number.isFinite(bridged.activeMeta.currentTimeSec)) {
          next.currentTime = bridged.activeMeta.currentTimeSec;
        }
        if (bridged.activeMeta && Number.isFinite(bridged.activeMeta.durationSec) && bridged.activeMeta.durationSec > 5) {
          next.duration = bridged.activeMeta.durationSec;
        }
        if (
          bridged.volumeMeta &&
          bridged.volumeMeta.ok &&
          Date.now() > volumeAdjustingUntil &&
          Number.isFinite(bridged.volumeMeta.volume)
        ) {
          state.volume = bridged.volumeMeta.volume;
          state.muted = Boolean(bridged.volumeMeta.muted);
        }
        if (Array.isArray(bridged.items) && bridged.items.length > 0) {
          const prevCurIdx = state.queue.findIndex((q) => q.isCurrent || q.isActive);
          const nextCurIdx = bridged.items.findIndex((q) => q.isCurrent);
          if (bridged.items.length !== state.queue.length || prevCurIdx !== nextCurIdx) {
            state.queue = bridged.items.map((x) => ({ ...x, isActive: Boolean(x.isCurrent) }));
            renderQueue();
          }
        }
      } else if (Date.now() > volumeAdjustingUntil) {
        const volRes = callBridge('GET_VOLUME');
        if (volRes && volRes.ok && Number.isFinite(volRes.volume)) {
          state.volume = volRes.volume;
          state.muted = Boolean(volRes.muted);
        }
      }
    }

    const nextKey = `${next.artist}::${next.title}`;
    const trackChanged = nextKey !== state.trackKey && Boolean(next.title);

    const prevInterp = !trackChanged && lastAccurateClockVal >= 0 ? getInterpolatedCurrentTime() : -1;
    state.track = next;
    if (Number.isFinite(next.currentTime)) {
      if (
        !trackChanged &&
        next.isPlaying &&
        prevInterp >= 0 &&
        prevInterp > next.currentTime &&
        prevInterp - next.currentTime < 0.35
      ) {
        lastAccurateClockVal = prevInterp;
        lastAccurateClockPerf = performance.now();
      } else {
        lastAccurateClockVal = next.currentTime;
        lastAccurateClockPerf = performance.now();
      }
    }

    if (trackChanged) {
      state.trackKey = nextKey;
      state.lastSearchQuery = '';
      state.lastSearchTrackKey = '';
      lastDomTimeVal = -1;
      lastDomTickPerf = 0;
      lastAccurateClockVal = -1;
      lastAccurateClockPerf = 0;
      if (els.searchInput) {
        els.searchInput.value = cleanSongTitleForSearch(next.title) || next.title || '';
        els._updateSearchClearBtn?.();
      }
      if (els.searchResults) {
        els.searchResults.innerHTML = '';
      }
      if (state.searchOpen && els.searchInput && els.searchInput.value.trim()) {
        state.lastSearchQuery = els.searchInput.value;
        state.lastSearchTrackKey = nextKey;
      }
      fetchLyricsForCurrentTrack();
      if (state.isOpen) {
        syncQueue(false);
      }
    } else if (next.duration > 0 && Math.abs(next.duration - prevDuration) > 1 && state.lyrics.mode === 'synced') {
      if (state.lyrics.syncStage === 0) {
        triggerProgressiveSync();
      } else {
        recomputeLyricsTimeline();
      }
    }

    if (state.isOpen) {
      renderBottomPanel();
      updateActiveLyricLine(false);
      ensureKaraokeRaf();
    } else {
      stopKaraokeRaf();
    }

    if (state.discordEnabled) {
      syncDiscordActivityIfNeeded(false);
    }
    syncSiteVinylDisc();
  }

  function handleModalHotkey(detail) {
    if (!state.isOpen || !detail || !detail.action) return;
    const action = detail.action;

    if (action === 'toggle-play') {
      els.bpPlay?.click();
      return;
    }

    if (action === 'seek-delta') {
      const cur = getInterpolatedCurrentTime();
      const maxDur = state.track.duration > 0 ? state.track.duration : Infinity;
      const target = Math.max(0, Math.min(maxDur, cur + (Number(detail.delta) || 0)));
      seekToSeconds(target);
      renderBottomPanel();
      updateActiveLyricLine(false);
      return;
    }

    if (action === 'volume-delta') {
      const base = state.muted ? 0 : state.volume;
      const nextVol = Math.max(0, Math.min(1, Math.round((base + (Number(detail.delta) || 0)) * 100) / 100));
      els._setPlayerVolumeNormalized?.(nextVol);
      return;
    }

    if (action === 'toggle-translate') {
      onTranslateButtonClick();
      return;
    }

    if (action === 'open-search') {
      els._openSearchBar?.(false);
    }
  }

  function init() {
    injectPlayerButton();

    if (isExtensionContextValid() && chrome.storage?.local) {
      chrome.storage.local.get(
        [
          'scLyricsAdblockEnabled',
          'scLyricsDiscordEnabled',
          'scLyricsDiscordClientId',
          'scLyricsDiscordListenBtn',
          'scLyricsDiscordProjectBtn',
          'scLyricsDiscordTimestamps',
          'scLyricsDiscordShowLyric'
        ],
        (res) => {
          if (!isExtensionContextValid()) return;
          const adblockEnabled = typeof res?.scLyricsAdblockEnabled === 'boolean' ? res.scLyricsAdblockEnabled : true;
          applyAdblockState(adblockEnabled, { notifyBackground: true });
          if (typeof res?.scLyricsDiscordEnabled === 'boolean') {
            state.discordEnabled = res.scLyricsDiscordEnabled;
          }
          if (typeof res?.scLyricsDiscordClientId === 'string' && res.scLyricsDiscordClientId.trim()) {
            state.discordClientId = res.scLyricsDiscordClientId.trim();
          }
          if (typeof res?.scLyricsDiscordListenBtn === 'boolean') {
            state.discordShowListenBtn = res.scLyricsDiscordListenBtn;
          }
          if (typeof res?.scLyricsDiscordProjectBtn === 'boolean') {
            state.discordShowProjectBtn = res.scLyricsDiscordProjectBtn;
          }
          if (typeof res?.scLyricsDiscordTimestamps === 'boolean') {
            state.discordShowTimestamps = res.scLyricsDiscordTimestamps;
          }
          if (typeof res?.scLyricsDiscordShowLyric === 'boolean') {
            state.discordShowLyricLine = res.scLyricsDiscordShowLyric;
          }
          if (state.discordEnabled) {
            connectAndSyncDiscordRpc(false, false);
          }
        }
      );

      chrome.storage.onChanged?.addListener((changes, areaName) => {
        if (areaName !== 'local' || !changes?.scLyricsAdblockEnabled) return;
        const next = changes.scLyricsAdblockEnabled.newValue !== false;
        if (next !== state.adblockEnabled) {
          applyAdblockState(next, { notifyBackground: false });
          els.settingAdblockSwitch?.classList.toggle('is-on', next);
        }
      });
    }

    const observer = new MutationObserver(() => {
      injectPlayerButton();
    });
    observer.observe(document.body, { childList: true, subtree: true });

    chrome.runtime.onMessage.addListener((message) => {
      if (!message) return;
      if (message.type === 'DISCORD_STATUS_UPDATE' && message.status) {
        handleDiscordStatusResponse(message.status, false);
        return;
      }
      if (message.type !== 'SYNC_STAGE_UPDATE') return;
      if (message.requestKey !== state.trackKey || !message.result) return;
      if ((message.stage || 0) < state.lyrics.syncStage) return;
      applySyncResult(message.result, message.stage, message.scTrack);
    });

    const handleEscapePress = () => {
      if (!state.isOpen) return;
      if (state.customOverlayOpen) {
        closeCustomizationModal();
        return;
      }
      if (state.searchTutorialOpen) {
        closeSearchTutorial();
        return;
      }
      if (state.discordTutorialOpen) {
        closeDiscordTutorial(false);
        return;
      }
      if (state.actionsMenuOpen && els._closeActionsMenu) {
        els._closeActionsMenu();
        return;
      }
      if (state.customApiOpen && els._closeCustomApiModal) {
        els._closeCustomApiModal();
        return;
      }
      if (state.telegramMenuOpen && els._closeTelegramMenu) {
        els._closeTelegramMenu();
        return;
      }
      if (state.settingsOpen && els._closeSettingsMenu) {
        els._closeSettingsMenu();
        return;
      }
      if (state.coverMode && els._setCoverMode) {
        els._setCoverMode(false);
        return;
      }
      closeModal();
    };

    window.addEventListener('sc-lyrics-close-request', handleEscapePress);
    window.addEventListener('sc-lyrics-select-all', selectAllLyricsText);
    window.addEventListener('sc-lyrics-hotkey', (ev) => {
      handleModalHotkey(ev?.detail);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && state.isOpen) {
        handleEscapePress();
      }
    });

    syncTimer = setInterval(syncPlayerState, 200);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
