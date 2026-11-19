(() => {
  'use strict';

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

  function readVolumeState() {
    const vc = findVolumeController();
    if (vc) {
      try {
        const vol = Number(vc.getVolume());
        const muted = Boolean(vc.getMuted());
        if (Number.isFinite(vol)) {
          return {
            ok: true,
            volume: Math.max(0, Math.min(1, vol)),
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
        const norm = max > 1 ? raw / max : raw;
        return {
          ok: true,
          volume: Math.max(0, Math.min(1, norm)),
          muted: Boolean(volContainer && volContainer.classList.contains('muted')) || norm <= 0
        };
      }
    }

    const audio = document.querySelector('audio');
    if (audio) {
      return {
        ok: true,
        volume: Math.max(0, Math.min(1, Number(audio.volume) || 1)),
        muted: Boolean(audio.muted)
      };
    }
    return { ok: false, volume: 1, muted: false };
  }

  function applyVolumeState(payload = {}) {
    const vol = Math.max(0, Math.min(1, Number(payload.volume)));
    if (!Number.isFinite(vol)) return { ok: false };
    const muted = typeof payload.muted === 'boolean' ? payload.muted : vol <= 0.001;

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

  function toggleMuteState() {
    const vc = findVolumeController();
    if (vc) {
      try {
        const wasMuted = Boolean(vc.getMuted());
        const curVol = Number(vc.getVolume()) || 0;
        if (wasMuted && curVol <= 0.01) {
          vc.setVolumeAndMuted({ volume: 0.5, muted: false });
        } else {
          vc.toggleMuted();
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
    return { ok: false };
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
        activeMeta = {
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
        response = toggleMuteState();
      }
    } catch (err) {
      response = { ok: false, error: err?.message || 'Bridge error' };
    }

    window.dispatchEvent(new CustomEvent('sc-lyrics-res', { detail: { reqId, response } }));
  });
})();
