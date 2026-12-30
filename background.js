importScripts('sync_engine.js', 'lyrics_search.js', 'translation_service.js', 'community_db.js', 'word_annotation_service.js');

const LRCLIB_BASE = 'https://lrclib.net/api';
const LIRIQO_BASE = 'https://api.liriqo-alfarrizi.my.id/v1';
const CLIENT_HEADER = 'SoundLyrics/2.1.0 (https://github.com/soundlyrics)';
const CACHE_LIMIT = 150;

const lyricsCache = new Map();
const lrclibQueryCache = new Map();
const liriqoQueryCache = new Map();
const liriqoInflight = new Map();
const waveformCache = new Map();
const scTrackCache = new Map();
let cachedScClientId = null;
let cachedScClientIdAt = 0;
let liriqoCooldownUntil = 0;
let offscreenCreatePromise = null;

function setBoundedCache(map, key, value, limit = CACHE_LIMIT) {
  if (map.has(key)) map.delete(key);
  else if (map.size >= limit) {
    const oldest = map.keys().next().value;
    map.delete(oldest);
  }
  map.set(key, value);
}

async function lrclibFetch(path) {
  const res = await fetch(`${LRCLIB_BASE}${path}`, {
    headers: {
      'Lrclib-Client': CLIENT_HEADER,
      'Accept': 'application/json'
    }
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`LRCLIB HTTP ${res.status}`);
  }
  return res.json();
}

async function cachedLrclibSearch(query) {
  const q = String(query || '').trim();
  if (!q) return [];
  const key = q.toLowerCase();
  if (lrclibQueryCache.has(key)) {
    return lrclibQueryCache.get(key);
  }
  const params = new URLSearchParams({ q });
  const list = await lrclibFetch(`/search?${params.toString()}`);
  const arr = Array.isArray(list) ? list : [];
  setBoundedCache(lrclibQueryCache, key, arr, 200);
  return arr;
}

async function tryGetExact(artist, track, duration) {
  if (!track) return null;
  const params = new URLSearchParams();
  if (artist) params.set('artist_name', artist);
  params.set('track_name', track);
  if (duration && duration > 0) {
    params.set('duration', String(Math.round(duration)));
  }
  const data = await lrclibFetch(`/get?${params.toString()}`);
  if (data && (data.syncedLyrics || data.plainLyrics || data.instrumental)) {
    return data;
  }
  return null;
}

async function resolveScPublisherHint({ trackUrl, artist, title, duration }) {
  if (!trackUrl) return '';
  try {
    const sound = await resolveCurrentSoundCloudTrack({ trackUrl, artist, title, duration });
    return sound?.publisher_metadata?.artist || '';
  } catch {
    return '';
  }
}

async function executeMultiStageSearch({ artist, title, duration, trackUrl, publisherArtist = '', collectAllForAlternatives = false }) {
  const pubHint = publisherArtist || (await resolveScPublisherHint({ trackUrl, artist, title, duration }));
  const meta = self.SoundLyricsSearch.parseTrackMetadata(artist, title, pubHint);
  const queryPlan = self.SoundLyricsSearch.generateSearchQueries(meta);

  const rawPool = [];
  let ranked = [];
  let identity = { verified: false, reason: 'no-results' };

  for (let i = 0; i < queryPlan.length; i++) {
    const step = queryPlan[i];
    const batch = await cachedLrclibSearch(step.query);
    if (batch.length > 0) {
      rawPool.push(...batch);
      ranked = self.SoundLyricsSearch.rankCandidates(rawPool, meta, duration, self.SoundLyricsSyncEngine);

      if (ranked.length > 0) {
        identity = self.SoundLyricsSearch.verifyStrictTrackIdentity({
          record: ranked[0].record,
          meta,
          rankedList: ranked,
          scTrack: { duration },
          allCandidates: rawPool,
          syncEngine: self.SoundLyricsSyncEngine
        });
      }
    }

    if (!collectAllForAlternatives && i === 0 && identity.verified) {
      break;
    }
    if (collectAllForAlternatives && ranked.length >= 4 && i >= 2) {
      break;
    }
  }

  if (ranked.length === 0 && !meta.isSpeedModified && meta.mainTitle) {
    const exact = await tryGetExact(meta.primaryArtist, meta.mainTitle, duration);
    if (exact) {
      rawPool.push(exact);
      ranked = self.SoundLyricsSearch.rankCandidates(rawPool, meta, duration, self.SoundLyricsSyncEngine);
      if (ranked.length > 0) {
        identity = self.SoundLyricsSearch.verifyStrictTrackIdentity({
          record: ranked[0].record,
          meta,
          rankedList: ranked,
          scTrack: { duration },
          allCandidates: rawPool,
          syncEngine: self.SoundLyricsSyncEngine
        });
      }
    }
  }

  return {
    meta,
    pubHint,
    rawPool: self.SoundLyricsSearch.deduplicateCandidates(rawPool),
    ranked,
    identity
  };
}

async function fetchLiriQoTracks(params = {}, timeoutMs = 12000) {
  const url = new URL(`${LIRIQO_BASE}/lyrics`);
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '') continue;
    url.searchParams.set(k, String(v));
  }
  if (!url.searchParams.has('fast') && !url.searchParams.has('full')) {
    url.searchParams.set('fast', '1');
  }

  const cacheKey = url.searchParams.toString();
  if (liriqoQueryCache.has(cacheKey)) {
    return { tracks: liriqoQueryCache.get(cacheKey), rateLimited: false, error: '' };
  }

  if (Date.now() < liriqoCooldownUntil) {
    const waitSec = Math.ceil((liriqoCooldownUntil - Date.now()) / 1000);
    return { tracks: [], rateLimited: true, error: `LiriQo лимит запросов (повторите через ${waitSec}с)` };
  }

  if (liriqoInflight.has(cacheKey)) {
    return liriqoInflight.get(cacheKey);
  }

  const promise = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url.href, {
        headers: { Accept: 'application/json' },
        signal: controller.signal
      });
      if (res.status === 404) {
        setBoundedCache(liriqoQueryCache, cacheKey, [], 150);
        return { tracks: [], rateLimited: false, error: '' };
      }
      if (res.status === 429) {
        const ra = Number(res.headers.get('retry-after'));
        const coolSec = Number.isFinite(ra) && ra > 0 ? Math.min(60, ra) : 15;
        liriqoCooldownUntil = Date.now() + coolSec * 1000;
        return { tracks: [], rateLimited: true, error: `LiriQo HTTP 429 (повторите через ${coolSec}с)` };
      }
      if (!res.ok) {
        return { tracks: [], rateLimited: false, error: `LiriQo HTTP ${res.status}` };
      }

      const json = await res.json().catch(() => null);
      if (!json || typeof json !== 'object') {
        return { tracks: [], rateLimited: false, error: 'Некорректный ответ LiriQo' };
      }
      if (json.error) {
        if (/rate\s*limit/i.test(String(json.error))) {
          liriqoCooldownUntil = Date.now() + 15000;
          return { tracks: [], rateLimited: true, error: String(json.error) };
        }
        return { tracks: [], rateLimited: false, error: String(json.error) };
      }

      const normalized = self.SoundLyricsSearch.normalizeLiriQoResponse(json);
      if (normalized.length > 0 || json.count === 0) {
        setBoundedCache(liriqoQueryCache, cacheKey, normalized, 150);
      }
      return { tracks: normalized, rateLimited: false, error: '' };
    } catch (err) {
      const msg = err?.name === 'AbortError' ? 'Таймаут запроса LiriQo' : (err?.message || 'Сетевая ошибка LiriQo');
      return { tracks: [], rateLimited: false, error: msg };
    } finally {
      clearTimeout(timer);
      liriqoInflight.delete(cacheKey);
    }
  })();

  liriqoInflight.set(cacheKey, promise);
  return promise;
}

function buildLiriQoTrackParams(meta) {
  if (!meta) return null;
  const q = [meta.primaryArtist, meta.mainTitle].filter(Boolean).join(' ').trim();
  return q ? { Q: q, fast: 1 } : null;
}

async function findLyrics({ artist, title, duration, trackUrl, scTrackId = '', enableLiriQo = true }) {
  const cleanScId = String(scTrackId || '').trim();
  const cacheKey = `${cleanScId}::${artist || ''}::${title || ''}::${Math.round(duration || 0)}::lq=${enableLiriQo ? 1 : 0}`;
  if (lyricsCache.has(cacheKey)) {
    return { ok: true, ...lyricsCache.get(cacheKey), cached: true };
  }

  let resolvedScId = cleanScId;
  let resolvedSound = null;
  if (!resolvedScId && trackUrl && trackUrl.includes('soundcloud.com')) {
    try {
      resolvedSound = await resolveCurrentSoundCloudTrack({ trackUrl, artist, title, duration });
      if (resolvedSound?.id) resolvedScId = String(resolvedSound.id);
    } catch {
    }
  }

  if (self.SoundLyricsCommunityDB) {
    try {
      const exactCommunity = await self.SoundLyricsCommunityDB.lookupExact({
        scTrackId: resolvedScId,
        trackUrl
      });
      if (exactCommunity) {
        const pubHint = resolvedSound?.publisher_metadata?.artist || '';
        const meta = self.SoundLyricsSearch.parseTrackMetadata(artist, title, pubHint);
        const payload = {
          record: exactCommunity,
          allCandidates: [exactCommunity],
          alternatives: [],
          meta,
          identity: { verified: true, reason: 'community-exact-sc-id' },
          scPublisherArtist: pubHint
        };
        setBoundedCache(lyricsCache, cacheKey, payload);
        return { ok: true, ...payload, cached: false };
      }
    } catch {
    }
  }

  const initialMeta = self.SoundLyricsSearch.parseTrackMetadata(
    artist,
    title,
    resolvedSound?.publisher_metadata?.artist || ''
  );

  const [res, communityFuzzy] = await Promise.all([
    executeMultiStageSearch({
      artist,
      title,
      duration,
      trackUrl,
      publisherArtist: resolvedSound?.publisher_metadata?.artist || '',
      collectAllForAlternatives: false
    }),
    self.SoundLyricsCommunityDB
      ? self.SoundLyricsCommunityDB.searchFuzzy({ meta: initialMeta, duration, limit: 3 }).catch(() => [])
      : Promise.resolve([])
  ]);

  if (Array.isArray(communityFuzzy) && communityFuzzy.length > 0) {
    res.rawPool = self.SoundLyricsSearch.deduplicateCandidates([...res.rawPool, ...communityFuzzy]);
    res.ranked = self.SoundLyricsSearch.rankCandidates(
      res.rawPool,
      res.meta,
      duration,
      self.SoundLyricsSyncEngine
    );
    if (res.ranked.length > 0) {
      res.identity = self.SoundLyricsSearch.verifyStrictTrackIdentity({
        record: res.ranked[0].record,
        meta: res.meta,
        rankedList: res.ranked,
        scTrack: { duration },
        allCandidates: res.rawPool,
        syncEngine: self.SoundLyricsSyncEngine
      });
    }
  }

  const hasVerifiedKaraoke = Boolean(
    res.identity?.verified &&
    res.ranked[0]?.record?.syncedLyrics &&
    res.ranked[0]?.record?.hasWordTiming
  );
  if (!hasVerifiedKaraoke && enableLiriQo) {
    const lqParams = buildLiriQoTrackParams(res.meta, duration);
    if (lqParams) {
      const lqRes = await fetchLiriQoTracks(lqParams);
      if (lqRes.tracks.length > 0) {
        res.rawPool = self.SoundLyricsSearch.deduplicateCandidates([...res.rawPool, ...lqRes.tracks]);
        res.ranked = self.SoundLyricsSearch.rankCandidates(
          res.rawPool,
          res.meta,
          duration,
          self.SoundLyricsSyncEngine
        );
        if (res.ranked.length > 0) {
          res.identity = self.SoundLyricsSearch.verifyStrictTrackIdentity({
            record: res.ranked[0].record,
            meta: res.meta,
            rankedList: res.ranked,
            scTrack: { duration },
            allCandidates: res.rawPool,
            syncEngine: self.SoundLyricsSyncEngine
          });
        }
      }
    }
  }

  const bestRecord = res.ranked[0]?.record || null;
  const alternatives = res.ranked
    .filter((x) => !bestRecord || String(x.record.id) !== String(bestRecord.id))
    .slice(0, 3)
    .map((x) => ({ ...x.record, _matchScore: x.score }));

  const payload = {
    record: bestRecord,
    allCandidates: res.rawPool,
    alternatives,
    meta: res.meta,
    identity: res.identity,
    scPublisherArtist: res.pubHint
  };

  if (bestRecord || res.rawPool.length > 0) {
    setBoundedCache(lyricsCache, cacheKey, payload);
  }
  return { ok: true, ...payload, cached: false };
}

async function findAlternativeLyrics({
  artist,
  title,
  duration,
  trackUrl,
  publisherArtist = '',
  excludeIds = [],
  currentSyncedLyrics = '',
  currentPlainLyrics = '',
  currentHasWordTiming = false,
  enableLiriQo = true
}) {
  const pubHint = publisherArtist || (await resolveScPublisherHint({ trackUrl, artist, title, duration }));
  const meta = self.SoundLyricsSearch.parseTrackMetadata(artist, title, pubHint);
  const lqParams = enableLiriQo ? buildLiriQoTrackParams(meta, duration) : null;

  const [lrclibSettled, liriqoSettled, communitySettled] = await Promise.allSettled([
    executeMultiStageSearch({
      artist,
      title,
      duration,
      trackUrl,
      publisherArtist: pubHint,
      collectAllForAlternatives: true
    }),
    lqParams ? fetchLiriQoTracks(lqParams) : Promise.resolve({ tracks: [] }),
    self.SoundLyricsCommunityDB
      ? self.SoundLyricsCommunityDB.searchFuzzy({ meta, duration, limit: 4 })
      : Promise.resolve([])
  ]);

  const lrclibPool = lrclibSettled.status === 'fulfilled' ? lrclibSettled.value.rawPool : [];
  const liriqoPool = liriqoSettled.status === 'fulfilled' ? liriqoSettled.value.tracks || [] : [];
  const communityPool = communitySettled.status === 'fulfilled' && Array.isArray(communitySettled.value)
    ? communitySettled.value
    : [];

  const combinedPool = self.SoundLyricsSearch.deduplicateCandidates([...communityPool, ...lrclibPool, ...liriqoPool]);
  const ranked = self.SoundLyricsSearch.rankCandidates(
    combinedPool,
    meta,
    duration,
    self.SoundLyricsSyncEngine
  );

  const excluded = new Set((excludeIds || []).map(String));
  const normalizeLyricsBody = (s) => String(s || '').trim().replace(/\r?\n/g, '\n').replace(/[ \t]+/g, ' ');
  const curSyncedNorm = normalizeLyricsBody(currentSyncedLyrics);
  const curPlainNorm = normalizeLyricsBody(currentPlainLyrics);

  const filtered = ranked.filter((x) => {
    const rec = x.record;
    if (excluded.has(String(rec.id))) return false;
    const candSyncedNorm = normalizeLyricsBody(rec.syncedLyrics);
    const candPlainNorm = normalizeLyricsBody(rec.plainLyrics);
    if (curSyncedNorm && candSyncedNorm && candSyncedNorm === curSyncedNorm && Boolean(rec.hasWordTiming) === Boolean(currentHasWordTiming)) {
      return false;
    }
    if (!curSyncedNorm && curPlainNorm && !candSyncedNorm && candPlainNorm && candPlainNorm === curPlainNorm) {
      return false;
    }
    return true;
  });

  const alternatives = filtered.slice(0, 3).map((x) => ({
    ...x.record,
    _matchScore: x.score
  }));

  return {
    ok: true,
    alternatives,
    allCandidates: combinedPool,
    meta
  };
}

async function manualSearch(query, { artist = '', title = '', duration = 0 } = {}) {
  const list = await cachedLrclibSearch(query);
  const unique = self.SoundLyricsSearch.deduplicateCandidates(list);

  if (artist || title) {
    const meta = self.SoundLyricsSearch.parseTrackMetadata(artist, title || query);
    const ranked = self.SoundLyricsSearch.rankCandidates(unique, meta, duration, self.SoundLyricsSyncEngine);
    if (ranked.length > 0) {
      const rankedIds = new Set(ranked.map((r) => String(r.record.id)));
      const rest = unique.filter((u) => !rankedIds.has(String(u.id)));
      return {
        ok: true,
        results: [...ranked.map((r) => r.record), ...rest].slice(0, 20)
      };
    }
  }
  return { ok: true, results: unique.slice(0, 20) };
}

async function manualLiriQoSearch(query, { artist = '', title = '', duration = 0 } = {}) {
  const q = String(query || '').trim();
  if (!q) return { ok: true, results: [] };

  const res = await fetchLiriQoTracks({ Q: q, fast: 1 });
  if (res.error && res.tracks.length === 0) {
    return { ok: false, error: res.error, results: [] };
  }

  const unique = self.SoundLyricsSearch.deduplicateCandidates(res.tracks);
  if (artist || title) {
    const meta = self.SoundLyricsSearch.parseTrackMetadata(artist, title || q);
    const ranked = self.SoundLyricsSearch.rankCandidates(unique, meta, duration, self.SoundLyricsSyncEngine);
    if (ranked.length > 0) {
      const rankedIds = new Set(ranked.map((r) => String(r.record.id)));
      const rest = unique.filter((u) => !rankedIds.has(String(u.id)));
      return {
        ok: true,
        results: [...ranked.map((r) => r.record), ...rest].slice(0, 20)
      };
    }
  }
  return { ok: true, results: unique.slice(0, 20) };
}

async function manualCommunitySearch(query, { artist = '', title = '', duration = 0 } = {}) {
  if (!self.SoundLyricsCommunityDB) return { ok: true, results: [] };
  const q = String(query || '').trim();
  if (!q) return { ok: true, results: [] };
  const results = await self.SoundLyricsCommunityDB.searchFuzzy({
    query: q,
    meta: null,
    duration,
    limit: 10,
    forceManifestRefresh: true
  });
  return { ok: true, results: Array.isArray(results) ? results : [] };
}

async function handleCommunitySubmitLyrics(payload = {}) {
  if (!self.SoundLyricsCommunityDB) {
    return { ok: false, error: 'Модуль Community DB недоступен' };
  }
  const track = { ...(payload.track || {}) };
  if (!track.scId && !track.scTrackId && (track.scUrl || track.trackUrl || track.title)) {
    try {
      const sound = await resolveCurrentSoundCloudTrack({
        trackUrl: track.scUrl || track.trackUrl || '',
        artist: track.artist || '',
        title: track.title || '',
        duration: Number(track.duration) || 0
      });
      if (sound?.id) {
        track.scId = String(sound.id);
        if (!track.scUrl && sound.permalink_url) track.scUrl = sound.permalink_url;
        if (!track.uploader && sound.user?.username) track.uploader = sound.user.username;
        if ((!track.duration || track.duration <= 0) && sound.duration) {
          track.duration = sound.duration / 1000;
        }
      }
    } catch {
    }
  }
  const clientVersion = chrome.runtime.getManifest?.()?.version || '1.1.0';
  const res = await self.SoundLyricsCommunityDB.submitLyricsToPr({
    lrc: payload.lrc || '',
    track,
    author: payload.author || '',
    note: payload.note || '',
    workerBase: payload.workerBase || '',
    turnstileToken: payload.turnstileToken || '',
    clientVersion
  });
  return res;
}

async function getSoundCloudClientId() {
  const now = Date.now();
  if (cachedScClientId && now - cachedScClientIdAt < 12 * 3600 * 1000) {
    return cachedScClientId;
  }

  const stored = await chrome.storage.local.get(['scClientId', 'scClientIdAt']).catch(() => ({}));
  if (stored?.scClientId && stored?.scClientIdAt && now - stored.scClientIdAt < 12 * 3600 * 1000) {
    cachedScClientId = stored.scClientId;
    cachedScClientIdAt = stored.scClientIdAt;
    return cachedScClientId;
  }

  try {
    const homeRes = await fetch('https://soundcloud.com/discover');
    const html = await homeRes.text();
    const scripts = [...html.matchAll(/src="(https:\/\/a-v2\.sndcdn\.com\/assets\/[^"]+\.js)"/g)].map((m) => m[1]);
    for (const scriptUrl of scripts.slice(-6).reverse()) {
      const js = await (await fetch(scriptUrl)).text();
      const m = js.match(/client_id:"([a-zA-Z0-9]{32})"/);
      if (m && m[1]) {
        cachedScClientId = m[1];
        cachedScClientIdAt = now;
        chrome.storage.local.set({ scClientId: m[1], scClientIdAt: now }).catch(() => {});
        return m[1];
      }
    }
  } catch {
  }
  return null;
}

async function scApiFetch(url, retryOn401 = true) {
  let clientId = await getSoundCloudClientId();
  if (!clientId) return null;
  const sep = url.includes('?') ? '&' : '?';
  let res = await fetch(`${url}${sep}client_id=${clientId}`);
  if ((res.status === 401 || res.status === 403) && retryOn401) {
    cachedScClientId = null;
    await chrome.storage.local.remove(['scClientId', 'scClientIdAt']).catch(() => {});
    clientId = await getSoundCloudClientId();
    if (!clientId) return null;
    res = await fetch(`${url}${sep}client_id=${clientId}`);
  }
  if (!res.ok) return null;
  return res.json();
}

async function resolveCurrentSoundCloudTrack({ trackUrl, artist, title, duration }) {
  const key = trackUrl || `${artist}::${title}`;
  if (scTrackCache.has(key)) return scTrackCache.get(key);

  let sound = null;
  if (trackUrl && trackUrl.includes('soundcloud.com')) {
    const cleanUrl = trackUrl.split('?')[0];
    sound = await scApiFetch(`https://api-v2.soundcloud.com/resolve?url=${encodeURIComponent(cleanUrl)}`);
  }

  if (!sound && title) {
    const q = [artist, title].filter(Boolean).join(' ');
    const search = await scApiFetch(`https://api-v2.soundcloud.com/search/tracks?q=${encodeURIComponent(q)}&limit=8`);
    const items = search?.collection || [];
    if (items.length > 0) {
      sound = items.find((t) => duration > 0 && Math.abs(t.duration / 1000 - duration) <= 2.5) || items[0];
    }
  }

  if (sound && sound.id) {
    setBoundedCache(scTrackCache, key, sound, 50);
  }
  return sound;
}

async function findReferenceSoundCloudTrack({ artist, title, canonicalOrigDur, curTrackId, publisherArtist }) {
  const parsed = self.SoundLyricsSearch.parseTrackMetadata(artist, title, publisherArtist);
  const refArtist = parsed.publisherArtist || parsed.primaryArtist || '';
  const refTrackName = parsed.mainTitle || title;
  const q = [refArtist, refTrackName].filter(Boolean).join(' ').trim();
  if (!q) return null;

  const cacheKey = `ref::${q}::${Math.round(canonicalOrigDur || 0)}`;
  if (scTrackCache.has(cacheKey)) return scTrackCache.get(cacheKey);

  const search = await scApiFetch(`https://api-v2.soundcloud.com/search/tracks?q=${encodeURIComponent(q)}&limit=15`);
  const collection = search?.collection || [];
  if (collection.length === 0) return null;

  const norm = (s) => (s || '').toLowerCase().replace(/[^a-zа-яё0-9\s]/gi, ' ').replace(/\s+/g, ' ').trim();
  const targetT = norm(refTrackName);
  const targetA = norm(refArtist);

  let best = null;
  let bestScore = -1e9;

  for (const item of collection) {
    if (!item || item.id === curTrackId) continue;
    const itemDur = (item.duration || 0) / 1000;
    if (itemDur < 15) continue;

    const transcodings = item.media?.transcodings || [];
    const hasFullStream = transcodings.some((t) => !t.snipped && t.format?.protocol !== 'ctr-encrypted-hls');
    if (!hasFullStream && !item.waveform_url) continue;

    let score = 0;
    if (hasFullStream) score += 30;
    if (item.waveform_url) score += 15;

    const fullTitle = item.title || '';
    if (/\b(slowed|reverb|sped\s*up|speed\s*up|nightcore|daycore|cover|karaoke|instrumental|8d|loop|muffled)\b/i.test(fullTitle)) {
      score -= 80;
    }

    if (canonicalOrigDur > 15) {
      const diff = Math.abs(itemDur - canonicalOrigDur);
      if (diff <= 1.8) score += 65;
      else if (diff <= 4.0) score += 45;
      else if (diff <= 8.0) score += 15;
      else score -= 40;
    }

    const iTitle = norm(fullTitle);
    const iUser = norm(item.publisher_metadata?.artist || item.user?.username || '');
    if (targetT && iTitle.includes(targetT)) score += 25;
    if (targetA && (iTitle.includes(targetA) || iUser.includes(targetA))) score += 20;

    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }

  if (best && bestScore >= 25) {
    setBoundedCache(scTrackCache, cacheKey, best, 50);
    return best;
  }
  return null;
}

async function fetchWaveformSamples(waveformUrl) {
  if (!waveformUrl) return null;
  if (waveformCache.has(waveformUrl)) return waveformCache.get(waveformUrl);
  try {
    const res = await fetch(waveformUrl);
    if (!res.ok) return null;
    const data = await res.json();
    if (Array.isArray(data?.samples) && data.samples.length >= 20) {
      setBoundedCache(waveformCache, waveformUrl, data.samples, 60);
      return data.samples;
    }
  } catch {
    return null;
  }
  return null;
}

async function resolveAudioSegmentUrls(soundObj) {
  const transcodings = soundObj?.media?.transcodings || [];
  const candidates = transcodings.filter((t) => {
    if (!t || !t.url || t.snipped) return false;
    const proto = t.format?.protocol || '';
    const mime = t.format?.mime_type || '';
    if (proto.includes('encrypted')) return false;
    return proto === 'progressive' || (proto === 'hls' && mime.includes('mp4'));
  });

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => {
    const rank = (t) => {
      if (t.format?.protocol === 'progressive' && t.format?.mime_type?.includes('mpeg')) return 0;
      if (t.preset === 'aac_96k') return 1;
      if (t.preset === 'aac_160k') return 2;
      return 3;
    };
    return rank(a) - rank(b);
  });

  const chosen = candidates[0];
  const streamMeta = await scApiFetch(chosen.url);
  if (!streamMeta?.url) return null;

  if (chosen.format?.protocol === 'progressive') {
    return [streamMeta.url];
  }

  const m3u8Res = await fetch(streamMeta.url);
  if (!m3u8Res.ok) return null;
  const m3u8 = await m3u8Res.text();

  const urls = [];
  const mapMatch = m3u8.match(/#EXT-X-MAP:URI="([^"]+)"/);
  if (mapMatch && mapMatch[1]) urls.push(mapMatch[1]);
  for (const line of m3u8.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#')) {
      urls.push(trimmed);
    }
  }
  return urls.length > 0 ? urls : null;
}

function buildSoundCloudCoverCandidates(rawUrl) {
  const clean = String(rawUrl || '').trim();
  if (!clean) return [];
  const out = [];
  const add = (u) => {
    if (u && !out.includes(u)) out.push(u);
  };
  const replacedOrig = clean.replace(/-(?:large|t500x500|t300x300|t200x200|t120x120|t50x50|badge|small|tiny|mini)\.(jpg|jpeg|png|webp)(\?.*)?$/i, '-original.$1$2');
  const replaced500 = clean.replace(/-(?:large|original|t300x300|t200x200|t120x120|t50x50|badge|small|tiny|mini)\.(jpg|jpeg|png|webp)(\?.*)?$/i, '-t500x500.$1$2');
  add(replacedOrig);
  add(replaced500);
  add(clean);
  return out;
}

async function resolveDownloadTranscoding(soundObj) {
  const transcodings = soundObj?.media?.transcodings || [];
  const candidates = transcodings.filter((t) => {
    if (!t || !t.url || t.snipped) return false;
    const proto = t.format?.protocol || '';
    const mime = t.format?.mime_type || '';
    if (proto.includes('encrypted')) return false;
    return proto === 'progressive' || (proto === 'hls' && (mime.includes('mpeg') || mime.includes('mp4') || mime.includes('ogg')));
  });

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => {
    const rank = (t) => {
      const proto = t.format?.protocol || '';
      const mime = t.format?.mime_type || '';
      if (proto === 'progressive' && mime.includes('mpeg')) return 0;
      if (proto === 'hls' && mime.includes('mpeg')) return 1;
      if (proto === 'progressive') return 2;
      if (proto === 'hls' && mime.includes('mp4') && t.preset === 'aac_160k') return 3;
      if (proto === 'hls' && mime.includes('mp4')) return 4;
      if (proto === 'hls' && mime.includes('ogg')) return 5;
      return 6;
    };
    return rank(a) - rank(b);
  });

  for (const chosen of candidates) {
    try {
      const streamMeta = await scApiFetch(chosen.url);
      if (!streamMeta?.url) continue;

      const proto = chosen.format?.protocol || '';
      const mime = chosen.format?.mime_type || '';
      let ext = 'mp3';
      let outMime = 'audio/mpeg';
      if (mime.includes('mp4') || mime.includes('aac')) {
        ext = 'm4a';
        outMime = 'audio/mp4';
      } else if (mime.includes('ogg') || mime.includes('opus')) {
        ext = 'ogg';
        outMime = 'audio/ogg';
      }

      if (proto === 'progressive') {
        return { urls: [streamMeta.url], protocol: 'progressive', ext, mime: outMime };
      }

      const m3u8Res = await fetch(streamMeta.url);
      if (!m3u8Res.ok) continue;
      const m3u8 = await m3u8Res.text();
      const urls = [];
      const mapMatch = m3u8.match(/#EXT-X-MAP:URI="([^"]+)"/);
      if (mapMatch && mapMatch[1]) urls.push(mapMatch[1]);
      for (const line of m3u8.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (trimmed && !trimmed.startsWith('#')) {
          urls.push(trimmed);
        }
      }
      if (urls.length > 0) {
        return { urls, protocol: 'hls', ext, mime: outMime };
      }
    } catch {
    }
  }
  return null;
}

async function handleResolveLocalDownload(payload) {
  const { trackUrl, artist, title, duration, artwork, needAudio = true } = payload || {};
  const soundObj = await resolveCurrentSoundCloudTrack({ trackUrl, artist, title, duration });
  const rawArt = soundObj?.artwork_url || soundObj?.user?.avatar_url || artwork || '';
  const coverUrls = buildSoundCloudCoverCandidates(rawArt);
  const trackTitle = soundObj?.title || title || 'track';
  const trackArtist = soundObj?.user?.username || artist || '';
  const albumName = soundObj?.publisher_metadata?.album_title || '';

  if (!needAudio) {
    if (coverUrls.length === 0) {
      return { ok: false, error: 'У этого трека нет обложки' };
    }
    return {
      ok: true,
      title: trackTitle,
      artist: trackArtist,
      album: albumName,
      coverUrls
    };
  }

  if (!soundObj) {
    return { ok: false, error: 'Не удалось найти трек в SoundCloud API' };
  }

  const stream = await resolveDownloadTranscoding(soundObj);
  if (!stream) {
    return {
      ok: false,
      error: 'Этот трек защищён DRM (SoundCloud Go+) или доступен только как превью'
    };
  }

  return {
    ok: true,
    urls: stream.urls,
    protocol: stream.protocol,
    ext: stream.ext,
    mime: stream.mime,
    title: trackTitle,
    artist: trackArtist,
    album: albumName,
    coverUrls
  };
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function handleFetchBinaryBase64(url) {
  const cleanUrl = String(url || '').trim();
  if (!/^https?:\/\//i.test(cleanUrl)) {
    return { ok: false, error: 'Invalid URL' };
  }
  const res = await fetch(cleanUrl, {
    referrerPolicy: 'no-referrer',
    credentials: 'omit',
    headers: {
      Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8'
    }
  });
  if (!res.ok) {
    return { ok: false, status: res.status, error: `HTTP ${res.status}` };
  }
  const contentType = (res.headers.get('content-type') || 'image/jpeg').split(';')[0].trim();
  const buf = await res.arrayBuffer();
  const base64 = arrayBufferToBase64(buf);
  return {
    ok: true,
    contentType,
    base64
  };
}

async function ensureOffscreenDocument() {
  if (!chrome.offscreen) return false;
  try {
    const contexts = await chrome.runtime.getContexts?.({
      contextTypes: ['OFFSCREEN_DOCUMENT'],
      documentUrls: [chrome.runtime.getURL('offscreen.html')]
    });
    if (contexts && contexts.length > 0) return true;
  } catch {
  }

  if (!offscreenCreatePromise) {
    offscreenCreatePromise = chrome.offscreen
      .createDocument({
        url: 'offscreen.html',
        reasons: ['WORKERS'],
        justification: 'Run Web Audio API decoding and Web Worker DSP lyrics synchronization off the main thread'
      })
      .catch((err) => {
        if (!String(err?.message || '').includes('single offscreen')) {
          throw err;
        }
      })
      .finally(() => {
        offscreenCreatePromise = null;
      });
  }
  try {
    await offscreenCreatePromise;
    return true;
  } catch {
    return false;
  }
}

async function runSyncThroughOffscreenOrLocal(payload) {
  const hasOffscreen = await ensureOffscreenDocument();
  if (hasOffscreen) {
    try {
      const resp = await chrome.runtime.sendMessage({
        target: 'offscreen',
        type: 'OFFSCREEN_ANALYZE_SYNC',
        payload
      });
      if (resp && resp.ok && resp.result) {
        return resp.result;
      }
    } catch {
    }
  }

  return self.SoundLyricsSyncEngine.synchronizeLyrics({
    rawLines: payload.rawLines,
    lyricsMeta: payload.lyricsMeta,
    allCandidates: payload.allCandidates,
    scTrack: payload.scTrack,
    signals: {
      curWaveform: payload.signals?.curWaveform || null,
      refWaveform: payload.signals?.refWaveform || null,
      refDurationSec: payload.signals?.refDurationSec || 0,
      fallbackReason: payload.signals?.fallbackReason || (!hasOffscreen ? 'Offscreen API unavailable; running in Service Worker' : null)
    },
    options: payload.options
  });
}

async function handleProgressiveSync(payload, tabId) {
  const {
    requestKey,
    rawLines,
    lyricsMeta,
    allCandidates,
    scTrack,
    options
  } = payload;

  const consensus = self.SoundLyricsSyncEngine.resolveCanonicalDuration(lyricsMeta, allCandidates, 0);

  const curSound = await resolveCurrentSoundCloudTrack(scTrack);
  const refinedScTrack = {
    ...scTrack,
    duration: curSound?.duration ? curSound.duration / 1000 : scTrack.duration
  };

  const refSound = await findReferenceSoundCloudTrack({
    artist: lyricsMeta?.artistName || scTrack.artist,
    title: lyricsMeta?.trackName || scTrack.title,
    canonicalOrigDur: consensus.canonicalDuration,
    curTrackId: curSound?.id,
    publisherArtist: curSound?.publisher_metadata?.artist
  });

  const [curWaveform, refWaveform] = await Promise.all([
    fetchWaveformSamples(curSound?.waveform_url),
    fetchWaveformSamples(refSound?.waveform_url)
  ]);

  const refDurSec = refSound?.duration ? refSound.duration / 1000 : consensus.canonicalDuration;
  const curWfKey = curSound?.id ? `wf::${curSound.id}` : null;
  const refWfKey = refSound?.id ? `wf::${refSound.id}` : null;

  const stage1Result = await runSyncThroughOffscreenOrLocal({
    rawLines,
    lyricsMeta,
    allCandidates,
    scTrack: refinedScTrack,
    signals: {
      curWaveformKey: curWfKey,
      curWaveform,
      refWaveformKey: refWfKey,
      refWaveform,
      refDurationSec,
      fallbackReason: !curWaveform
        ? 'SoundCloud waveform not accessible; using canonical consensus'
        : (!refWaveform ? 'Reference original SoundCloud track not found; using canonical consensus' : null)
    },
    options
  });

  const canRunStage2Pcm = Boolean(
    options?.autoCorrect !== false &&
    curSound?.id &&
    (curSound.media?.transcodings?.length > 0)
  );

  if (tabId && canRunStage2Pcm) {
    chrome.tabs.sendMessage(tabId, {
      type: 'SYNC_STAGE_UPDATE',
      requestKey,
      stage: 1,
      scTrack: refinedScTrack,
      result: stage1Result
    }).catch(() => {});

    (async () => {
      try {
        const [curUrls, refUrls] = await Promise.all([
          resolveAudioSegmentUrls(curSound),
          refSound ? resolveAudioSegmentUrls(refSound) : Promise.resolve(null)
        ]);

        if (!curUrls && !refUrls) return;

        const stage2Result = await runSyncThroughOffscreenOrLocal({
          rawLines,
          lyricsMeta,
          allCandidates,
          scTrack: refinedScTrack,
          signals: {
            curWaveformKey: curWfKey,
            curWaveform,
            refWaveformKey: refWfKey,
            refWaveform,
            refDurationSec,
            curStream: curUrls ? { key: `pcm::${curSound.id}`, urls: curUrls } : null,
            refStream: refUrls && refSound?.id ? { key: `pcm::${refSound.id}`, urls: refUrls } : null
          },
          options
        });

        chrome.tabs.sendMessage(tabId, {
          type: 'SYNC_STAGE_UPDATE',
          requestKey,
          stage: 2,
          scTrack: refinedScTrack,
          result: stage2Result
        }).catch(() => {});
      } catch {
      }
    })();
  }

  return { stage: 1, scTrack: refinedScTrack, result: stage1Result };
}

const TRANSLATION_CACHE_KEY = 'scLyricsTranslationCache';
const TRANSLATION_CACHE_MAX_ITEMS = 80;
let translationStorageWriteQueue = Promise.resolve();

const translationStorageAdapter = {
  async get(key) {
    try {
      const res = await chrome.storage.local.get([TRANSLATION_CACHE_KEY]);
      const map = res && res[TRANSLATION_CACHE_KEY];
      return (map && map[key]) || null;
    } catch {
      return null;
    }
  },
  set(key, value) {
    translationStorageWriteQueue = translationStorageWriteQueue.then(async () => {
      try {
        const res = await chrome.storage.local.get([TRANSLATION_CACHE_KEY]);
        const map = (res && res[TRANSLATION_CACHE_KEY]) || {};
        map[key] = value;
        const entries = Object.entries(map);
        if (entries.length > TRANSLATION_CACHE_MAX_ITEMS) {
          entries.sort((a, b) => (b[1]?.savedAt || 0) - (a[1]?.savedAt || 0));
          const pruned = Object.fromEntries(entries.slice(0, TRANSLATION_CACHE_MAX_ITEMS));
          await chrome.storage.local.set({ [TRANSLATION_CACHE_KEY]: pruned });
        } else {
          await chrome.storage.local.set({ [TRANSLATION_CACHE_KEY]: map });
        }
      } catch {
      }
    });
    return translationStorageWriteQueue;
  }
};

const translationService = new self.SoundLyricsTranslationService.TranslationService({
  storageAdapter: translationStorageAdapter
});

const WORD_ANNOT_CACHE_KEY = 'scLyricsWordAnnotCache';
const WORD_ANNOT_CACHE_MAX_ITEMS = 400;
let wordAnnotStorageWriteQueue = Promise.resolve();

const wordAnnotStorageAdapter = {
  async get(key) {
    try {
      const res = await chrome.storage.local.get([WORD_ANNOT_CACHE_KEY]);
      const map = res && res[WORD_ANNOT_CACHE_KEY];
      return (map && map[key]) || null;
    } catch {
      return null;
    }
  },
  set(key, value) {
    wordAnnotStorageWriteQueue = wordAnnotStorageWriteQueue.then(async () => {
      try {
        const res = await chrome.storage.local.get([WORD_ANNOT_CACHE_KEY]);
        const map = (res && res[WORD_ANNOT_CACHE_KEY]) || {};
        map[key] = value;
        const entries = Object.entries(map);
        if (entries.length > WORD_ANNOT_CACHE_MAX_ITEMS) {
          entries.sort((a, b) => (b[1]?.savedAt || 0) - (a[1]?.savedAt || 0));
          const pruned = Object.fromEntries(entries.slice(0, WORD_ANNOT_CACHE_MAX_ITEMS));
          await chrome.storage.local.set({ [WORD_ANNOT_CACHE_KEY]: pruned });
        } else {
          await chrome.storage.local.set({ [WORD_ANNOT_CACHE_KEY]: map });
        }
      } catch {
      }
    });
    return wordAnnotStorageWriteQueue;
  }
};

const wordAnnotationService = new self.SoundLyricsWordAnnotationService.WordAnnotationService({
  storageAdapter: wordAnnotStorageAdapter
});

const UPDATE_CACHE_KEY = 'scLyricsUpdateCache';
const UPDATE_CACHE_TTL_MS = 30 * 60 * 1000;
const RELEASES_PAGE_URL = 'https://github.com/Crone720/SoundLyrics/releases';
const PROJECT_GITHUB_URL = 'https://github.com/Crone720/SoundLyrics';
const REMOTE_MANIFEST_URLS = [
  'https://raw.githubusercontent.com/Crone720/SoundLyrics/main/manifest.json',
  'https://raw.githubusercontent.com/Crone720/SoundLyrics/master/manifest.json'
];
let updateCacheMem = null;

const DISCORD_NATIVE_HOST = 'com.crone720.soundlyrics_rpc';
const DEFAULT_DISCORD_CLIENT_ID = '1573300461900144702';
let discordPort = null;
let discordConnected = false;
let discordUser = '';
let discordError = '';
let discordCurrentClientId = '';
let discordPendingConnect = null;
let lastDiscordPostedState = null;

function buildDiscordActivityDedupeKey(activity) {
  if (!activity || typeof activity !== 'object') return '';
  const assets = activity.assets || {};
  const buttons = Array.isArray(activity.buttons)
    ? activity.buttons.map((b) => `${b?.label || ''}=${b?.url || ''}`).join('|')
    : '';
  const normLargeText = String(assets.large_text || '').replace(/\s+/g, ' ').trim().toLowerCase();
  return JSON.stringify([
    activity.type || 0,
    activity.details || '',
    activity.state || '',
    assets.large_image || '',
    normLargeText,
    assets.small_image || '',
    assets.small_text || '',
    buttons,
    Boolean(activity.timestamps)
  ]);
}

function isSameDiscordActivity(prevState, nextActivity) {
  if (!prevState || !nextActivity) return false;
  const nextKey = buildDiscordActivityDedupeKey(nextActivity);
  if (prevState.key !== nextKey) return false;
  const prevTs = prevState.timestamps;
  const nextTs = nextActivity.timestamps;
  if (!prevTs && !nextTs) return true;
  if (!prevTs || !nextTs) return false;
  return (
    Math.abs((prevTs.start || 0) - (nextTs.start || 0)) <= 2 &&
    Math.abs((prevTs.end || 0) - (nextTs.end || 0)) <= 2
  );
}

function getDiscordStatus() {
  return {
    ok: discordConnected,
    connected: discordConnected,
    user: discordUser,
    error: discordError
  };
}

function broadcastDiscordStatus() {
  if (!chrome.tabs?.query) return;
  chrome.tabs.query({ url: '*://soundcloud.com/*' }, (tabs) => {
    if (chrome.runtime.lastError || !Array.isArray(tabs)) return;
    for (const tab of tabs) {
      if (tab?.id != null) {
        chrome.tabs.sendMessage(tab.id, {
          type: 'DISCORD_STATUS_UPDATE',
          status: getDiscordStatus()
        }).catch(() => {});
      }
    }
  });
}

function resolvePendingDiscord(status) {
  if (discordPendingConnect) {
    const fn = discordPendingConnect;
    discordPendingConnect = null;
    fn(status);
  }
}

function closeDiscordPort(errorMsg = '') {
  if (discordPort) {
    try {
      discordPort.disconnect();
    } catch {
    }
    discordPort = null;
  }
  discordConnected = false;
  discordUser = '';
  lastDiscordPostedState = null;
  if (errorMsg) discordError = errorMsg;
  resolvePendingDiscord(getDiscordStatus());
  broadcastDiscordStatus();
}

function ensureDiscordNativePort() {
  if (discordPort) return discordPort;
  if (!chrome.runtime?.connectNative) {
    discordError = 'Native Messaging недоступен';
    return null;
  }
  try {
    const port = chrome.runtime.connectNative(DISCORD_NATIVE_HOST);
    port.onMessage.addListener((msg) => {
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'STATUS') {
        discordConnected = Boolean(msg.connected);
        discordUser = msg.user || '';
        if (!discordConnected) lastDiscordPostedState = null;
        discordError = msg.connected ? '' : (msg.error || 'Не удалось подключиться к Discord');
        resolvePendingDiscord(getDiscordStatus());
        broadcastDiscordStatus();
      }
    });
    port.onDisconnect.addListener(() => {
      const lastErr = chrome.runtime.lastError?.message || '';
      discordPort = null;
      discordConnected = false;
      discordUser = '';
      lastDiscordPostedState = null;
      discordError = lastErr
        ? 'Не удалось подключиться к Discord (проверьте discord_rpc/install.bat)'
        : 'Соединение с Discord закрыто';
      resolvePendingDiscord(getDiscordStatus());
      broadcastDiscordStatus();
    });
    discordPort = port;
    return port;
  } catch {
    discordError = 'Не удалось подключиться к Discord';
    return null;
  }
}

async function connectDiscordRpc({ clientId = '', force = false } = {}) {
  const cleanId = String(clientId || discordCurrentClientId || DEFAULT_DISCORD_CLIENT_ID).trim();
  if (!/^\d{15,22}$/.test(cleanId)) {
    discordConnected = false;
    discordError = 'Укажите Discord Client ID в настройках';
    return getDiscordStatus();
  }
  if (discordConnected && discordPort && discordCurrentClientId === cleanId && !force) {
    return getDiscordStatus();
  }
  if (force && discordPort) {
    closeDiscordPort();
  }
  discordCurrentClientId = cleanId;
  const port = ensureDiscordNativePort();
  if (!port) {
    return getDiscordStatus();
  }

  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      if (discordPendingConnect) {
        discordError = 'Таймаут подключения к Discord';
        discordConnected = false;
        resolvePendingDiscord(getDiscordStatus());
      }
    }, 5000);

    discordPendingConnect = (status) => {
      clearTimeout(timer);
      resolve(status);
    };

    try {
      port.postMessage({ type: 'CONNECT', clientId: cleanId });
    } catch {
      clearTimeout(timer);
      closeDiscordPort('Не удалось подключиться к Discord');
      resolve(getDiscordStatus());
    }
  });
}

const DEFAULT_SOUNDCLOUD_ICON_URL = 'https://raw.githubusercontent.com/Crone720/SoundLyrics/main/icons/soundcloud_md3.png';
const DEFAULT_VINYL_ICON_URL = 'https://raw.githubusercontent.com/Crone720/SoundLyrics/main/icons/vinyl_disc.png';

function buildDiscordActivity(payload = {}) {
  if (payload.mode === 'browsing' && payload.pageActivity) {
    const page = payload.pageActivity || {};
    const details = String(page.details || 'На SoundCloud').trim().slice(0, 128) || 'На SoundCloud';
    const state = String(page.state || 'SoundCloud').trim().slice(0, 128) || 'SoundCloud';
    const pageUrl = String(page.url || '').trim();
    const pageImage = String(page.image || '').trim();

    const activity = {
      type: 2,
      details,
      state,
      assets: {
        large_image: /^https?:\/\//i.test(pageImage) ? pageImage : DEFAULT_SOUNDCLOUD_ICON_URL
      }
    };

    const buttons = [];
    if (payload.showListenBtn !== false && /^https?:\/\//i.test(pageUrl)) {
      buttons.push({ label: 'Открыть на SoundCloud', url: pageUrl });
    }
    if (payload.showProjectBtn !== false) {
      buttons.push({ label: 'SoundLyrics', url: PROJECT_GITHUB_URL });
    }
    if (buttons.length > 0) {
      activity.buttons = buttons.slice(0, 2);
    }

    return activity;
  }

  const track = payload.track || {};
  const title = String(track.title || 'SoundCloud').trim().slice(0, 128) || 'SoundCloud';
  const artist = String(track.artist || 'SoundCloud').trim().slice(0, 128) || 'SoundCloud';
  const artwork = String(track.artwork || '').trim();
  const trackUrl = String(track.trackUrl || '').trim();

  const assets = {
    large_image: /^https?:\/\//i.test(artwork) ? artwork : DEFAULT_SOUNDCLOUD_ICON_URL
  };
  if (payload.showLyricLine && payload.lyricLine) {
    assets.large_text = String(payload.lyricLine).replace(/\s+/g, ' ').trim().slice(0, 128);
  }
  if (payload.playlist && payload.playlist.title) {
    assets.small_image = DEFAULT_VINYL_ICON_URL;
    assets.small_text = `Плейлист: ${String(payload.playlist.title).trim()}`.slice(0, 128);
  }

  const activity = {
    type: 2,
    details: title,
    state: track.isPlaying ? artist : `${artist} (Пауза)`.slice(0, 128),
    assets
  };

  if (payload.showTimestamps !== false && track.isPlaying && Number(track.duration) > 0 && Number.isFinite(track.currentTime)) {
    const curSec = Math.max(0, Number(track.currentTime) || 0);
    const durSec = Math.max(curSec, Number(track.duration) || 0);
    const startTs = Math.round(Date.now() / 1000 - curSec);
    activity.timestamps = {
      start: startTs,
      end: Math.round(startTs + durSec)
    };
  }

  let listenUrl = trackUrl;
  if (listenUrl && payload.playlist && payload.playlist.url) {
    try {
      const plPath = new URL(payload.playlist.url).pathname.replace(/^\/+|\/+$/g, '');
      if (plPath && !/[?&]in=/i.test(listenUrl)) {
        listenUrl += (listenUrl.includes('?') ? '&' : '?') + `in=${plPath}`;
      }
    } catch {
    }
  }

  const buttons = [];
  if (payload.showListenBtn !== false && /^https?:\/\//i.test(listenUrl)) {
    buttons.push({ label: 'Слушать на SoundCloud', url: listenUrl });
  }
  if (payload.showProjectBtn !== false) {
    buttons.push({ label: 'SoundLyrics', url: PROJECT_GITHUB_URL });
  }
  if (buttons.length > 0) {
    activity.buttons = buttons.slice(0, 2);
  }

  return activity;
}

async function updateDiscordActivity(payload = {}) {
  const cleanId = String(payload.clientId || discordCurrentClientId || DEFAULT_DISCORD_CLIENT_ID).trim();
  let justConnected = false;
  if (!discordConnected || !discordPort || (cleanId && cleanId !== discordCurrentClientId)) {
    const status = await connectDiscordRpc({ clientId: cleanId, force: false });
    if (!status.connected) return status;
    justConnected = true;
  }
  const activity = buildDiscordActivity(payload);
  if (!justConnected && isSameDiscordActivity(lastDiscordPostedState, activity)) {
    return getDiscordStatus();
  }
  try {
    discordPort.postMessage({
      type: 'SET_ACTIVITY',
      clientId: discordCurrentClientId,
      activity
    });
    lastDiscordPostedState = {
      key: buildDiscordActivityDedupeKey(activity),
      timestamps: activity.timestamps ? { ...activity.timestamps } : null
    };
    return getDiscordStatus();
  } catch {
    closeDiscordPort('Не удалось подключиться к Discord');
    return getDiscordStatus();
  }
}

function disconnectDiscordRpc() {
  if (discordPort) {
    try {
      discordPort.postMessage({ type: 'DISCONNECT' });
    } catch {
    }
  }
  closeDiscordPort();
  return getDiscordStatus();
}

function isRemoteVersionNewer(remoteVer, currentVer) {
  const parseParts = (v) =>
    String(v || '')
      .trim()
      .replace(/^v/i, '')
      .split('.')
      .map((part) => {
        const m = String(part).match(/^\d+/);
        return m ? parseInt(m[0], 10) : 0;
      });
  const r = parseParts(remoteVer);
  const c = parseParts(currentVer);
  const len = Math.max(r.length, c.length);
  for (let i = 0; i < len; i++) {
    const rv = r[i] || 0;
    const cv = c[i] || 0;
    if (rv > cv) return true;
    if (rv < cv) return false;
  }
  return false;
}

async function checkManifestUpdate({ force = false } = {}) {
  const currentVersion = String(chrome.runtime.getManifest()?.version || '').trim().replace(/^v/i, '');
  const now = Date.now();

  if (!force && updateCacheMem && updateCacheMem.currentVersion === currentVersion && now - updateCacheMem.checkedAt < UPDATE_CACHE_TTL_MS) {
    return {
      ...updateCacheMem,
      hasUpdate: isRemoteVersionNewer(updateCacheMem.remoteVersion, currentVersion)
    };
  }

  if (!force) {
    try {
      const stored = await chrome.storage.local.get([UPDATE_CACHE_KEY]);
      const cached = stored?.[UPDATE_CACHE_KEY];
      if (cached && cached.currentVersion === currentVersion && now - (cached.checkedAt || 0) < UPDATE_CACHE_TTL_MS) {
        const normalized = {
          ...cached,
          hasUpdate: isRemoteVersionNewer(cached.remoteVersion, currentVersion)
        };
        updateCacheMem = normalized;
        return normalized;
      }
    } catch {
    }
  }

  let remoteVersion = '';
  for (const url of REMOTE_MANIFEST_URLS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    try {
      const res = await fetch(url, { cache: 'no-store', signal: controller.signal });
      clearTimeout(timer);
      if (!res.ok) continue;
      const json = await res.json();
      const v = String(json?.version || '').trim().replace(/^v/i, '');
      if (v) {
        remoteVersion = v;
        break;
      }
    } catch {
      clearTimeout(timer);
    }
  }

  if (!remoteVersion) {
    return {
      ok: false,
      currentVersion,
      remoteVersion: '',
      hasUpdate: false,
      releasesUrl: RELEASES_PAGE_URL
    };
  }

  const result = {
    ok: true,
    currentVersion,
    remoteVersion,
    hasUpdate: Boolean(currentVersion && isRemoteVersionNewer(remoteVersion, currentVersion)),
    releasesUrl: RELEASES_PAGE_URL,
    checkedAt: now
  };
  updateCacheMem = result;
  try {
    await chrome.storage.local.set({ [UPDATE_CACHE_KEY]: result });
  } catch {
  }
  return result;
}

const ADBLOCK_RULESET_ID = 'sc_adblock_rules';
const ADBLOCK_STORAGE_KEY = 'scLyricsAdblockEnabled';
const DEFAULT_TELEGRAM_API_BASE = 'https://soundlyrics.kyni.tech';
const EXPECTED_BACKEND_VIA = 'Soundlyrics Dev Backend';

function normalizeApiBaseUrl(raw) {
  let s = String(raw || '').trim();
  if (!s) return '';
  if (!/^https?:\/\//i.test(s)) {
    s = `https://${s}`;
  }
  try {
    const parsed = new URL(s);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    return parsed.origin + parsed.pathname.replace(/\/+$/, '');
  } catch {
    return '';
  }
}

async function getConfiguredTelegramApiBase() {
  try {
    const stored = await chrome.storage.local.get(['scLyricsTelegramApiBase']);
    const custom = normalizeApiBaseUrl(stored?.scLyricsTelegramApiBase || '');
    if (custom && /^https?:\/\/scapi\.runs-at\.dev(?:\/|$)/i.test(custom)) {
      chrome.storage.local.set({ scLyricsTelegramApiBase: DEFAULT_TELEGRAM_API_BASE }).catch(() => {});
      return DEFAULT_TELEGRAM_API_BASE;
    }
    return custom || DEFAULT_TELEGRAM_API_BASE;
  } catch {
    return DEFAULT_TELEGRAM_API_BASE;
  }
}

async function checkCustomTelegramApi(rawUrl) {
  const apiBase = normalizeApiBaseUrl(rawUrl);
  if (!apiBase) {
    return { ok: false, error: 'Укажите корректный URL сервера (например, https://api.example.com)' };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(`${apiBase}/v1/health`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
      cache: 'no-store',
      signal: controller.signal
    });
    clearTimeout(timer);
    if (!res.ok) {
      return { ok: false, error: `Сервер вернул HTTP ${res.status}`, needsReload: false };
    }
    const data = await res.json().catch(() => null);
    if (
      !data ||
      data.status !== 'ok' ||
      data.via !== EXPECTED_BACKEND_VIA ||
      typeof data.usernamebot !== 'string' ||
      !data.usernamebot.trim()
    ) {
      return {
        ok: false,
        error: 'Ответ /v1/health не соответствует Soundlyrics Dev Backend',
        needsReload: false
      };
    }
    return {
      ok: true,
      apiBase,
      via: data.via,
      usernamebot: data.usernamebot.trim().replace(/^@+/, '')
    };
  } catch (err) {
    clearTimeout(timer);
    if (err?.name === 'AbortError') {
      return { ok: false, error: 'Превышено время ожидания /v1/health', needsReload: false };
    }
    return {
      ok: false,
      error: 'Нет доступа к серверу. Проверьте URL или обновите расширение после добавления домена.',
      needsReload: true
    };
  }
}

async function callTelegramApi(path, body = {}, timeoutMs = 90000) {
  const apiBase = await getConfiguredTelegramApiBase();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${apiBase}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(body),
      signal: controller.signal
    });
    clearTimeout(timer);
    let data = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }
    if (!res.ok) {
      const detail = data?.detail || data?.error || `HTTP ${res.status}`;
      return { ok: false, status: res.status, error: String(detail) };
    }
    return { ok: true, ...(data || {}) };
  } catch (err) {
    clearTimeout(timer);
    if (err?.name === 'AbortError') {
      return { ok: false, error: 'Превышено время ожидания сервера' };
    }
    return { ok: false, error: err?.message || 'Ошибка соединения с сервером Telegram' };
  }
}

async function applyAdblockRuleset(enabled) {
  const isEnabled = enabled !== false;
  if (!chrome.declarativeNetRequest?.updateEnabledRulesets) {
    return { ok: false, enabled: isEnabled, error: 'declarativeNetRequest unavailable' };
  }
  try {
    await chrome.declarativeNetRequest.updateEnabledRulesets(
      isEnabled
        ? { enableRulesetIds: [ADBLOCK_RULESET_ID], disableRulesetIds: [] }
        : { enableRulesetIds: [], disableRulesetIds: [ADBLOCK_RULESET_ID] }
    );
    return { ok: true, enabled: isEnabled };
  } catch (err) {
    return { ok: false, enabled: isEnabled, error: err?.message || 'Failed to update ruleset' };
  }
}

async function syncAdblockFromStorage() {
  try {
    const stored = await chrome.storage.local.get([ADBLOCK_STORAGE_KEY]);
    const enabled = typeof stored?.[ADBLOCK_STORAGE_KEY] === 'boolean' ? stored[ADBLOCK_STORAGE_KEY] : true;
    return await applyAdblockRuleset(enabled);
  } catch {
    return { ok: false, enabled: true };
  }
}

chrome.runtime.onInstalled.addListener(() => {
  syncAdblockFromStorage();
  if (self.SoundLyricsCommunityDB) {
    self.SoundLyricsCommunityDB.clearMemoryCaches();
  }
  chrome.storage.local.remove(['scLyricsCommunityManifestCache', 'scLyricsCommunityCatalogCache']).catch(() => {});
});

chrome.runtime.onStartup.addListener(() => {
  syncAdblockFromStorage();
});

syncAdblockFromStorage();

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || !message.type || message.target === 'offscreen') return false;

  if (message.type === 'SET_ADBLOCK_ENABLED') {
    const enabled = message.payload?.enabled !== false;
    chrome.storage.local
      .set({ [ADBLOCK_STORAGE_KEY]: enabled })
      .catch(() => {})
      .then(() => applyAdblockRuleset(enabled))
      .then(sendResponse)
      .catch(() => sendResponse({ ok: false, enabled }));
    return true;
  }

  if (message.type === 'GET_ADBLOCK_STATUS') {
    syncAdblockFromStorage()
      .then(sendResponse)
      .catch(() => sendResponse({ ok: false, enabled: true }));
    return true;
  }

  if (message.type === 'TELEGRAM_WELCOME') {
    callTelegramApi('/v1/welcome', { token: String(message.payload?.token || '').trim() }, 15000)
      .then(sendResponse)
      .catch(() => sendResponse({ ok: false, error: 'Ошибка проверки токена' }));
    return true;
  }

  if (message.type === 'TELEGRAM_CHECK_API') {
    checkCustomTelegramApi(message.payload?.url || '')
      .then(sendResponse)
      .catch(() => sendResponse({ ok: false, error: 'Ошибка проверки API сервера' }));
    return true;
  }

  if (message.type === 'OPEN_EXTENSIONS_PAGE') {
    const targetUrl = String(message.payload?.url || 'chrome://extensions');
    try {
      chrome.tabs.create({ url: targetUrl }, () => {
        sendResponse({ ok: !chrome.runtime.lastError });
      });
    } catch {
      sendResponse({ ok: false });
    }
    return true;
  }

  if (message.type === 'TELEGRAM_SEND_MUSIC') {
    callTelegramApi('/v1/sendMusic', message.payload || {}, 120000)
      .then(sendResponse)
      .catch(() => sendResponse({ ok: false, error: 'Ошибка отправки трека' }));
    return true;
  }

  if (message.type === 'TELEGRAM_SEND_LYRICS') {
    callTelegramApi('/v1/sendLyrics', message.payload || {}, 30000)
      .then(sendResponse)
      .catch(() => sendResponse({ ok: false, error: 'Ошибка отправки текста' }));
    return true;
  }

  if (message.type === 'CHECK_UPDATE') {
    checkManifestUpdate(message.payload || {})
      .then(sendResponse)
      .catch(() => sendResponse({ ok: false, hasUpdate: false, releasesUrl: RELEASES_PAGE_URL }));
    return true;
  }

  if (message.type === 'DISCORD_RPC_CONNECT') {
    connectDiscordRpc(message.payload || {})
      .then(sendResponse)
      .catch(() => sendResponse(getDiscordStatus()));
    return true;
  }

  if (message.type === 'DISCORD_RPC_UPDATE') {
    updateDiscordActivity(message.payload || {})
      .then(sendResponse)
      .catch(() => sendResponse(getDiscordStatus()));
    return true;
  }

  if (message.type === 'DISCORD_RPC_DISCONNECT') {
    sendResponse(disconnectDiscordRpc());
    return false;
  }

  if (message.type === 'DISCORD_RPC_STATUS') {
    sendResponse(getDiscordStatus());
    return false;
  }

  if (message.type === 'TRANSLATE_LYRICS') {
    translationService
      .translateLyricsPayload(message.payload || {})
      .then(sendResponse)
      .catch((err) =>
        sendResponse({
          ok: false,
          error: err?.message || 'Не удалось перевести текст',
          code: err?.code || 'TRANSLATION_ERROR'
        })
      );
    return true;
  }

  if (message.type === 'ROMANIZE_LYRICS') {
    translationService
      .romanizeLyricsPayload(message.payload || {})
      .then(sendResponse)
      .catch((err) =>
        sendResponse({
          ok: false,
          error: err?.message || 'Не удалось сформировать произношение'
        })
      );
    return true;
  }

  if (message.type === 'WORD_ANNOTATE_LOOKUP') {
    wordAnnotationService
      .lookupWord(message.payload || {})
      .then(sendResponse)
      .catch((err) =>
        sendResponse({
          ok: false,
          error: err?.message || 'Не удалось получить словарную статью'
        })
      );
    return true;
  }

  if (message.type === 'LRCLIB_FIND') {
    findLyrics(message.payload || {})
      .then(sendResponse)
      .catch((err) => sendResponse({ ok: false, error: err.message || 'LRCLIB error' }));
    return true;
  }

  if (message.type === 'LRCLIB_FIND_ALTERNATIVES') {
    findAlternativeLyrics(message.payload || {})
      .then(sendResponse)
      .catch((err) => sendResponse({ ok: false, error: err.message || 'LRCLIB alternatives error' }));
    return true;
  }

  if (message.type === 'LRCLIB_SEARCH') {
    manualSearch(message.query || '', message.context || {})
      .then(sendResponse)
      .catch((err) => sendResponse({ ok: false, error: err.message || 'LRCLIB search error' }));
    return true;
  }

  if (message.type === 'LIRIQO_SEARCH') {
    manualLiriQoSearch(message.query || '', message.context || {})
      .then(sendResponse)
      .catch((err) => sendResponse({ ok: false, error: err.message || 'LiriQo search error' }));
    return true;
  }

  if (message.type === 'COMMUNITY_SEARCH') {
    manualCommunitySearch(message.query || '', message.context || {})
      .then(sendResponse)
      .catch((err) => sendResponse({ ok: false, error: err.message || 'Community DB search error' }));
    return true;
  }

  if (message.type === 'COMMUNITY_SUBMIT_LYRICS') {
    handleCommunitySubmitLyrics(message.payload || {})
      .then(sendResponse)
      .catch((err) => sendResponse({ ok: false, error: err.message || 'Ошибка публикации PR' }));
    return true;
  }

  if (message.type === 'COMMUNITY_GET_CONFIG') {
    (async () => {
      const endpoints = await self.SoundLyricsCommunityDB.getEffectiveEndpoints();
      const [manifestState, workerHealth] = await Promise.all([
        self.SoundLyricsCommunityDB.loadManifest({ force: false }).catch(() => null),
        self.SoundLyricsCommunityDB.fetchWorkerHealth(endpoints.workerBase).catch(() => ({ ok: false, turnstileEnabled: false }))
      ]);
      return {
        ok: true,
        ...endpoints,
        totalTracks: manifestState?.manifest?.totalTracks ?? 0,
        indexVersion: manifestState?.manifest?.version || '',
        searchMode: manifestState?.manifest?.searchMode || '',
        turnstileEnabled: Boolean(workerHealth?.turnstileEnabled)
      };
    })()
      .then(sendResponse)
      .catch((err) => sendResponse({ ok: false, error: err.message || 'Config error' }));
    return true;
  }

  if (message.type === 'COMMUNITY_SAVE_CONFIG') {
    self.SoundLyricsCommunityDB.saveEndpoints(message.payload || {})
      .then((endpoints) => {
        lyricsCache.clear();
        sendResponse({ ok: true, ...endpoints });
      })
      .catch((err) => sendResponse({ ok: false, error: err.message || 'Config save error' }));
    return true;
  }

  if (message.type === 'COMMUNITY_REFRESH_INDEX') {
    self.SoundLyricsCommunityDB.clearMemoryCaches();
    lyricsCache.clear();
    self.SoundLyricsCommunityDB.loadManifest({ force: true })
      .then((st) => sendResponse({
        ok: Boolean(st?.manifest),
        totalTracks: st?.manifest?.totalTracks ?? 0,
        version: st?.manifest?.version || ''
      }))
      .catch((err) => sendResponse({ ok: false, error: err.message || 'Refresh error' }));
    return true;
  }

  if (message.type === 'RUN_AUDIO_SYNC') {
    handleProgressiveSync(message.payload || {}, sender?.tab?.id)
      .then((data) => sendResponse({ ok: true, ...data }))
      .catch((err) => sendResponse({ ok: false, error: err.message || 'Sync error' }));
    return true;
  }

  if (message.type === 'RECOMPUTE_SYNC') {
    runSyncThroughOffscreenOrLocal(message.payload || {})
      .then((result) => sendResponse({ ok: true, result }))
      .catch((err) => sendResponse({ ok: false, error: err.message || 'Recompute error' }));
    return true;
  }

  if (message.type === 'SC_RESOLVE_DOWNLOAD') {
    handleResolveLocalDownload(message.payload || {})
      .then(sendResponse)
      .catch((err) => sendResponse({ ok: false, error: err.message || 'SoundCloud resolve error' }));
    return true;
  }

  if (message.type === 'SC_FETCH_BINARY_BASE64') {
    handleFetchBinaryBase64(message.payload?.url)
      .then(sendResponse)
      .catch((err) => sendResponse({ ok: false, error: err.message || 'Fetch error' }));
    return true;
  }

  return false;
});
