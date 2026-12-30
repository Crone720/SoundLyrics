(() => {
  'use strict';

  const ADBLOCK_LS_KEY = 'scLyricsAdblockEnabled';
  let adblockEnabled = true;
  try {
    adblockEnabled = window.localStorage.getItem(ADBLOCK_LS_KEY) !== '0';
  } catch {
    adblockEnabled = true;
  }

  function applyAdblockRootClass(enabled) {
    try {
      if (document.documentElement) {
        document.documentElement.classList.toggle('sc-lyrics-adblock-on', Boolean(enabled));
      }
    } catch {
    }
  }

  function setAdblockEnabled(enabled) {
    adblockEnabled = enabled !== false;
    try {
      window.localStorage.setItem(ADBLOCK_LS_KEY, adblockEnabled ? '1' : '0');
    } catch {
    }
    applyAdblockRootClass(adblockEnabled);
  }

  applyAdblockRootClass(adblockEnabled);

  const AD_URL_PATTERNS = [
    /(?:^|\/\/|\.)(?:promoted|ads|api-ads)\.soundcloud\.com(?:\/|$|\?)/i,
    /(?:^|\/\/|\.)api(?:-v2)?\.soundcloud\.com\/(?:audio-ad|ads(?:\/|\?|$)|ad-|promoted)/i,
    /(?:^|\/\/|\.)soundcloud\.com\/(?:ads\/|audio-ad|visual-ad)/i,
    /(?:^|\/\/|\.)(?:adswizz\.com|tritondigital\.com|doubleclick\.net|googlesyndication\.com|googleadservices\.com|imasdk\.googleapis\.com|googletagservices\.com|adservice\.google\.com|amazon-adsystem\.com|adnxs\.com|rubiconproject\.com|pubmatic\.com|openx\.net|criteo\.(?:com|net)|casalemedia\.com|adsrvr\.org|moatads\.com|adsafeprotected\.com|doubleverify\.com|2mdn\.net|advertising\.com|adform\.net|taboola\.com|outbrain\.com|indexww\.com|smartadserver\.com|innovid\.com|serving-sys\.com|flashtalking\.com|spotxchange\.com|spotx\.tv|springserve\.com|teads\.tv|quantserve\.com|scorecardresearch\.com|3lift\.com|bidswitch\.net)(?:\/|$|\?)/i
  ];

  function isBlockedAdUrl(rawUrl) {
    if (!adblockEnabled || !rawUrl) return false;
    const url = String(rawUrl);
    for (let i = 0; i < AD_URL_PATTERNS.length; i++) {
      if (AD_URL_PATTERNS[i].test(url)) return true;
    }
    return false;
  }

  if (typeof window.fetch === 'function') {
    const nativeFetch = window.fetch.bind(window);
    window.fetch = function slFetchWrapper(input, init) {
      try {
        const url = typeof input === 'string' ? input : (input && input.url) || '';
        if (isBlockedAdUrl(url)) {
          return Promise.resolve(
            new Response('{}', {
              status: 200,
              statusText: 'OK',
              headers: { 'Content-Type': 'application/json' }
            })
          );
        }
      } catch {
      }
      return nativeFetch(input, init);
    };
  }

  if (typeof window.XMLHttpRequest === 'function') {
    const nativeOpen = window.XMLHttpRequest.prototype.open;
    const nativeSend = window.XMLHttpRequest.prototype.send;
    const nativeSetHeader = window.XMLHttpRequest.prototype.setRequestHeader;
    const nativeAbort = window.XMLHttpRequest.prototype.abort;

    window.XMLHttpRequest.prototype.open = function slXhrOpen(method, url, ...rest) {
      this.__slBlockedAd = isBlockedAdUrl(url);
      if (this.__slBlockedAd) {
        this.__slBlockedUrl = String(url || '');
        return;
      }
      return nativeOpen.call(this, method, url, ...rest);
    };

    window.XMLHttpRequest.prototype.setRequestHeader = function slXhrSetHeader(name, value) {
      if (this.__slBlockedAd) return;
      return nativeSetHeader.call(this, name, value);
    };

    window.XMLHttpRequest.prototype.abort = function slXhrAbort() {
      if (this.__slBlockedAd) return;
      return nativeAbort.call(this);
    };

    window.XMLHttpRequest.prototype.send = function slXhrSend(body) {
      if (this.__slBlockedAd) {
        const xhr = this;
        const payload = xhr.responseType === 'json' ? {} : '{}';
        try {
          Object.defineProperty(xhr, 'readyState', { configurable: true, value: 4 });
          Object.defineProperty(xhr, 'status', { configurable: true, value: 200 });
          Object.defineProperty(xhr, 'statusText', { configurable: true, value: 'OK' });
          Object.defineProperty(xhr, 'responseText', { configurable: true, value: '{}' });
          Object.defineProperty(xhr, 'response', { configurable: true, value: payload });
          Object.defineProperty(xhr, 'responseURL', { configurable: true, value: xhr.__slBlockedUrl || '' });
        } catch {
        }
        queueMicrotask(() => {
          try {
            if (typeof xhr.onreadystatechange === 'function') xhr.onreadystatechange(new Event('readystatechange'));
            xhr.dispatchEvent(new Event('readystatechange'));
            if (typeof xhr.onload === 'function') xhr.onload(new ProgressEvent('load'));
            xhr.dispatchEvent(new ProgressEvent('load'));
            if (typeof xhr.onloadend === 'function') xhr.onloadend(new ProgressEvent('loadend'));
            xhr.dispatchEvent(new ProgressEvent('loadend'));
          } catch {
          }
        });
        return;
      }
      return nativeSend.call(this, body);
    };
  }

  let cachedPlayQueue = null;
  let cachedVolumeCtrl = null;

  function findWebpackExport(predicate) {
    const wp = window.webpackJsonp;
    if (!Array.isArray(wp)) return null;

    let found = null;
    try {
      const chunkId = '__sl_probe_' + Date.now() + '_' + Math.floor(Math.random() * 1e4);
      wp.push([
        [chunkId],
        {
          [chunkId]: (_mod, _exp, req) => {
            const cache = req && req.c;
            if (!cache) return;
            for (const id of Object.keys(cache)) {
              const exp = cache[id] && cache[id].exports;
              if (exp && predicate(exp)) {
                found = exp;
                break;
              }
            }
          }
        },
        [[chunkId]]
      ]);
    } catch {
      return null;
    }
    return found;
  }

  function findPlayQueue() {
    if (cachedPlayQueue && typeof cachedPlayQueue.getQueue === 'function') {
      return cachedPlayQueue;
    }
    const found = findWebpackExport(
      (exp) =>
        typeof exp.getQueue === 'function' &&
        typeof exp.getQueueState === 'function' &&
        typeof exp.setCurrentItem === 'function'
    );
    if (found) cachedPlayQueue = found;
    return found;
  }

  function findVolumeController() {
    if (cachedVolumeCtrl && typeof cachedVolumeCtrl.getVolume === 'function') {
      return cachedVolumeCtrl;
    }
    const found = findWebpackExport(
      (exp) =>
        typeof exp.getVolume === 'function' &&
        typeof exp.setVolume === 'function' &&
        typeof exp.getMuted === 'function' &&
        typeof exp.setVolumeAndMuted === 'function'
    );
    if (found) cachedVolumeCtrl = found;
    return found;
  }

  let lastNonZeroVolume = 0.75;

  function readVolumeState() {
    const vc = findVolumeController();
    if (vc) {
      try {
        const vol = Number(vc.getVolume());
        const muted = Boolean(vc.getMuted());
        if (Number.isFinite(vol)) {
          const clamped = Math.max(0, Math.min(1, vol));
          if (!muted && clamped > 0.01) lastNonZeroVolume = clamped;
          return {
            ok: true,
            volume: clamped,
            muted
          };
        }
      } catch {
      }
    }

    const slider = document.querySelector('.volume__sliderWrapper[aria-valuenow]');
    const volContainer = document.querySelector('.volume');
    if (slider) {
      const raw = Number(slider.getAttribute('aria-valuenow'));
      if (Number.isFinite(raw)) {
        const max = Number(slider.getAttribute('aria-valuemax')) || 1;
        const norm = Math.max(0, Math.min(1, max > 1 ? raw / max : raw));
        const muted = Boolean(volContainer && volContainer.classList.contains('muted')) || norm <= 0;
        if (!muted && norm > 0.01) lastNonZeroVolume = norm;
        return {
          ok: true,
          volume: norm,
          muted
        };
      }
    }

    const audio = document.querySelector('audio');
    if (audio) {
      const clamped = Math.max(0, Math.min(1, Number(audio.volume) || 1));
      const muted = Boolean(audio.muted);
      if (!muted && clamped > 0.01) lastNonZeroVolume = clamped;
      return {
        ok: true,
        volume: clamped,
        muted
      };
    }
    return { ok: false, volume: 1, muted: false };
  }

  function applyVolumeState(payload = {}) {
    const vol = Math.max(0, Math.min(1, Number(payload.volume)));
    if (!Number.isFinite(vol)) return { ok: false };
    const muted = typeof payload.muted === 'boolean' ? payload.muted : vol <= 0.001;
    if (!muted && vol > 0.01) lastNonZeroVolume = vol;

    const vc = findVolumeController();
    if (vc) {
      try {
        vc.setVolumeAndMuted({ volume: vol, muted });
        return { ok: true, volume: vc.getVolume(), muted: vc.getMuted() };
      } catch {
      }
    }

    const audio = document.querySelector('audio');
    if (audio) {
      audio.volume = vol;
      audio.muted = muted;
      return { ok: true, volume: vol, muted };
    }
    return { ok: false };
  }

  function toggleMuteState(payload = {}) {
    const vc = findVolumeController();
    const fallbackRestore = Number.isFinite(Number(payload.restoreVolume)) && Number(payload.restoreVolume) > 0.01
      ? Math.max(0.05, Math.min(1, Number(payload.restoreVolume)))
      : (lastNonZeroVolume > 0.01 ? lastNonZeroVolume : 0.75);

    if (vc) {
      try {
        const wasMuted = Boolean(vc.getMuted());
        const curVol = Number(vc.getVolume()) || 0;
        if (wasMuted || curVol <= 0.01) {
          const targetVol = curVol > 0.01 ? curVol : fallbackRestore;
          vc.setVolumeAndMuted({ volume: targetVol, muted: false });
          lastNonZeroVolume = targetVol;
        } else {
          lastNonZeroVolume = curVol;
          vc.setVolumeAndMuted({ volume: curVol, muted: true });
        }
        return { ok: true, volume: vc.getVolume(), muted: vc.getMuted() };
      } catch {
      }
    }
    const muteBtn = document.querySelector('.volume__button');
    if (muteBtn) {
      muteBtn.click();
      return readVolumeState();
    }
    const audio = document.querySelector('audio');
    if (audio) {
      if (audio.muted || audio.volume <= 0.01) {
        audio.muted = false;
        audio.volume = audio.volume > 0.01 ? audio.volume : fallbackRestore;
      } else {
        lastNonZeroVolume = audio.volume;
        audio.muted = true;
      }
      return { ok: true, volume: audio.volume, muted: audio.muted };
    }
    return { ok: false };
  }

  function readRepeatMode() {
    const pq = findPlayQueue();
    if (pq && typeof pq.getQueueState === 'function') {
      try {
        const st = pq.getQueueState();
        if (st && typeof st.repeatMode === 'string') {
          return st.repeatMode;
        }
      } catch {
      }
    }
    const btn = document.querySelector('.repeatControl');
    if (btn) {
      if (btn.classList.contains('m-one')) return 'one';
      if (btn.classList.contains('m-all')) return 'all';
    }
    return 'none';
  }

  function setRepeatOneState(enable) {
    const targetMode = enable ? 'one' : 'none';
    const pq = findPlayQueue();
    if (pq && typeof pq.setRepeatMode === 'function') {
      try {
        pq.setRepeatMode(targetMode);
        return { ok: true, repeatMode: readRepeatMode() };
      } catch {
      }
    }
    const btn = document.querySelector('.repeatControl');
    if (btn) {
      for (let i = 0; i < 3; i++) {
        const cur = readRepeatMode();
        if ((enable && cur === 'one') || (!enable && cur !== 'one')) {
          return { ok: true, repeatMode: cur };
        }
        btn.click();
      }
      return { ok: true, repeatMode: readRepeatMode() };
    }
    return { ok: false, repeatMode: targetMode };
  }

  function extractQueuePayload() {
    const pq = findPlayQueue();
    if (!pq) return { ok: false };

    const queue = pq.getQueue();
    const state = pq.getQueueState() || {};
    const models = queue && Array.isArray(queue.models) ? queue.models : [];
    const currentIndex = typeof state.currentIndex === 'number' ? state.currentIndex : -1;

    const items = models.map((item, idx) => {
      const sound = item && item.sound ? item.sound : item;
      const getAttr = (k) => (sound && typeof sound.get === 'function' ? sound.get(k) : sound && sound[k]);
      const title = String(getAttr('title') || '').trim();
      const userObj = getAttr('user') || {};
      const pubMeta = getAttr('publisher_metadata') || {};
      const artist = String(userObj.username || pubMeta.artist || '').trim();
      const rawArt = String(getAttr('artwork_url') || userObj.avatar_url || '');
      const artwork = rawArt ? rawArt.replace(/-large\b/, '-t120x120') : '';

      return {
        source: 'sc-internal-queue',
        queueIndex: idx,
        id: sound && sound.id ? sound.id : null,
        title,
        artist,
        artwork,
        isCurrent: idx === currentIndex,
        isHistory: currentIndex >= 0 && idx < currentIndex,
        isUpcoming: currentIndex >= 0 ? idx > currentIndex : true
      };
    }).filter((x) => x.title);

    let activeMeta = null;
    try {
      const curSound = typeof pq.getCurrentSound === 'function' ? pq.getCurrentSound() : null;
      if (curSound) {
        const getAttr = (k) => (typeof curSound.get === 'function' ? curSound.get(k) : curSound[k]);
        const posMs = typeof curSound.currentTime === 'function' ? curSound.currentTime() : null;
        const durMs = typeof curSound.duration === 'function' ? curSound.duration() : getAttr('duration');
        const userObj = getAttr('user') || {};
        const pubMeta = getAttr('publisher_metadata') || {};
        const rawId = curSound.id ?? getAttr('id') ?? null;
        activeMeta = {
          id: rawId != null ? String(rawId) : null,
          title: String(getAttr('title') || '').trim(),
          permalinkUrl: String(getAttr('permalink_url') || ''),
          publisherArtist: String(pubMeta.artist || ''),
          username: String(userObj.username || ''),
          currentTimeSec: Number.isFinite(posMs) ? posMs / 1000 : null,
          durationSec: Number.isFinite(durMs) ? durMs / 1000 : null,
          isPlaying: typeof curSound.isPlaying === 'function' ? curSound.isPlaying() : null
        };
      }
    } catch {
      activeMeta = null;
    }

    return {
      ok: true,
      currentIndex,
      repeatMode: state.repeatMode || 'none',
      hasMoreAhead: typeof pq.hasMoreAhead === 'function' ? pq.hasMoreAhead() : false,
      items,
      activeMeta,
      volumeMeta: readVolumeState()
    };
  }

  function onKeyEvent(e) {
    if (document.documentElement.dataset.scLyricsOpen !== '1') return;

    const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
    const target = path[0] || e.target;
    const tag = target && target.tagName ? target.tagName.toUpperCase() : '';
    const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || (target && target.isContentEditable);
    const inModal = path.some((n) => n && n.id === 'sc-lyrics-host');

    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      if (e.type === 'keydown') {
        window.dispatchEvent(new CustomEvent('sc-lyrics-close-request'));
      }
      return;
    }

    if (e.ctrlKey || e.metaKey) {
      if (!isTyping && e.code === 'KeyA') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        if (e.type === 'keydown') {
          window.dispatchEvent(new CustomEvent('sc-lyrics-select-all'));
        }
      }
      return;
    }

    if (isTyping && inModal) {
      return;
    }

    e.stopPropagation();
    e.stopImmediatePropagation();

    if (!isTyping) {
      e.preventDefault();
      if (e.type === 'keydown' && !e.altKey) {
        let hotkeyDetail = null;
        if (e.code === 'Space' && !e.repeat) {
          hotkeyDetail = { action: 'toggle-play' };
        } else if (e.code === 'ArrowLeft') {
          hotkeyDetail = { action: 'seek-delta', delta: -5 };
        } else if (e.code === 'ArrowRight') {
          hotkeyDetail = { action: 'seek-delta', delta: 5 };
        } else if (e.code === 'ArrowUp') {
          hotkeyDetail = { action: 'volume-delta', delta: 0.05 };
        } else if (e.code === 'ArrowDown') {
          hotkeyDetail = { action: 'volume-delta', delta: -0.05 };
        } else if (e.code === 'KeyT' && !e.repeat) {
          hotkeyDetail = { action: 'toggle-translate' };
        } else if (!e.shiftKey && !e.repeat && (e.key === '/' || e.code === 'Slash')) {
          hotkeyDetail = { action: 'open-search' };
        }
        if (hotkeyDetail) {
          window.dispatchEvent(new CustomEvent('sc-lyrics-hotkey', { detail: hotkeyDetail }));
        }
      }
    }
  }

  window.addEventListener('keydown', onKeyEvent, true);
  window.addEventListener('keypress', onKeyEvent, true);
  window.addEventListener('keyup', onKeyEvent, true);

  window.addEventListener('sc-lyrics-cmd', (event) => {
    const { reqId, cmd, payload } = event.detail || {};
    if (!reqId) return;

    let response = { ok: false };
    try {
      if (cmd === 'GET_QUEUE') {
        response = extractQueuePayload();
      } else if (cmd === 'PLAY_QUEUE_INDEX') {
        const pq = findPlayQueue();
        const queue = pq && pq.getQueue();
        const state = pq && pq.getQueueState();
        const idx = payload && payload.queueIndex;
        if (pq && queue && typeof idx === 'number') {
          const item = queue.at(idx);
          if (item) {
            if (state && state.currentIndex === idx && typeof pq.toggleCurrent === 'function') {
              pq.toggleCurrent({ userInitiated: true });
            } else {
              pq.setCurrentItem(item, { userInitiated: true, seek: 0 });
            }
            response = { ok: true };
          }
        }
      } else if (cmd === 'SEEK_SECONDS') {
        const pq = findPlayQueue();
        const curSound = pq && typeof pq.getCurrentSound === 'function' ? pq.getCurrentSound() : null;
        if (curSound && typeof curSound.seek === 'function' && typeof payload?.seconds === 'number') {
          curSound.seek(Math.max(0, payload.seconds * 1000));
          response = { ok: true };
        }
      } else if (cmd === 'GET_VOLUME') {
        response = readVolumeState();
      } else if (cmd === 'SET_VOLUME') {
        response = applyVolumeState(payload || {});
      } else if (cmd === 'TOGGLE_MUTE') {
        response = toggleMuteState(payload || {});
      } else if (cmd === 'GET_REPEAT_MODE') {
        response = { ok: true, repeatMode: readRepeatMode() };
      } else if (cmd === 'SET_REPEAT_ONE') {
        response = setRepeatOneState(Boolean(payload?.enabled));
      } else if (cmd === 'SET_ADBLOCK') {
        setAdblockEnabled(payload?.enabled !== false);
        response = { ok: true, enabled: adblockEnabled };
      }
    } catch (err) {
      response = { ok: false, error: err?.message || 'Bridge error' };
    }

    window.dispatchEvent(new CustomEvent('sc-lyrics-res', { detail: { reqId, response } }));
  });
})();
