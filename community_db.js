(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SoundLyricsCommunityDB = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const DEFAULT_PAGES_BASE = 'https://crone720.github.io/SoundLyrics/v1';
  const DEFAULT_WORKER_BASE = 'https://soundlyrics-db-gateway.fullfunny360.workers.dev';

  const STORAGE_MANIFEST_KEY = 'scLyricsCommunityManifestCache';
  const STORAGE_CATALOG_KEY = 'scLyricsCommunityCatalogCache';
  const STORAGE_CONFIG_KEY = 'scLyricsCommunityConfig';
  const MANIFEST_TTL_MS = 60 * 1000;
  const EMPTY_MANIFEST_TTL_MS = 15 * 1000;
  const NEGATIVE_BACKOFF_MS = 30 * 1000;

  const utf8 = new TextEncoder();

  const CYR_TO_LAT = {
    а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh',
    з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o',
    п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts',
    ч: 'ch', ш: 'sh', щ: 'shch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya'
  };

  const KANA_DIGRAPHS = {
    きゃ: 'kya', きゅ: 'kyu', きょ: 'kyo', ぎゃ: 'gya', ぎゅ: 'gyu', ぎょ: 'gyo',
    しゃ: 'sha', しゅ: 'shu', しょ: 'sho', じゃ: 'ja', じゅ: 'ju', じょ: 'jo',
    ちゃ: 'cha', ちゅ: 'chu', ちょ: 'cho', ぢゃ: 'ja', ぢゅ: 'ju', ぢょ: 'jo',
    にゃ: 'nya', にゅ: 'nyu', にょ: 'nyo', ひゃ: 'hya', ひゅ: 'hyu', ひょ: 'hyo',
    びゃ: 'bya', びゅ: 'byu', びょ: 'byo', ぴゃ: 'pya', ぴゅ: 'pyu', ぴょ: 'pyo',
    みゃ: 'mya', みゅ: 'myu', みょ: 'myo', りゃ: 'rya', りゅ: 'ryu', りょ: 'ryo',
    ふぁ: 'fa', ふぃ: 'fi', ふぇ: 'fe', ふぉ: 'fo',
    てぃ: 'ti', でぃ: 'di', ゔぁ: 'va', ゔぃ: 'vi', ゔぇ: 've', ゔぉ: 'vo',
    うぃ: 'wi', うぇ: 'we', うぉ: 'wo', しぇ: 'she', ちぇ: 'che', じぇ: 'je'
  };

  const KANA_MONO = {
    あ: 'a', い: 'i', う: 'u', え: 'e', お: 'o',
    ぁ: 'a', ぃ: 'i', ぅ: 'u', ぇ: 'e', ぉ: 'o',
    か: 'ka', き: 'ki', く: 'ku', け: 'ke', こ: 'ko',
    が: 'ga', ぎ: 'gi', ぐ: 'gu', げ: 'ge', ご: 'go',
    さ: 'sa', し: 'shi', す: 'su', せ: 'se', そ: 'so',
    ざ: 'za', じ: 'ji', ず: 'zu', ぜ: 'ze', ぞ: 'zo',
    た: 'ta', ち: 'chi', つ: 'tsu', て: 'te', と: 'to',
    だ: 'da', ぢ: 'ji', づ: 'zu', で: 'de', ど: 'do',
    な: 'na', に: 'ni', ぬ: 'nu', ね: 'ne', の: 'no',
    は: 'ha', ひ: 'hi', ふ: 'fu', へ: 'he', ほ: 'ho',
    ば: 'ba', び: 'bi', ぶ: 'bu', べ: 'be', ぼ: 'bo',
    ぱ: 'pa', ぴ: 'pi', ぷ: 'pu', ぺ: 'pe', ぽ: 'po',
    ま: 'ma', み: 'mi', む: 'mu', め: 'me', も: 'mo',
    や: 'ya', ゆ: 'yu', よ: 'yo', ゃ: 'ya', ゅ: 'yu', ょ: 'yo',
    ら: 'ra', り: 'ri', る: 'ru', れ: 're', ろ: 'ro',
    わ: 'wa', ゐ: 'wi', ゑ: 'we', を: 'o', ん: 'n', ゔ: 'vu'
  };

  const STOP_TOKENS = new Set([
    'the', 'a', 'an', 'of', 'in', 'on', 'to', 'for', 'and', 'or', 'feat', 'ft',
    'и', 'в', 'на', 'с', 'по', 'к', 'из', 'от', 'у', 'за'
  ]);

  let runtimeConfig = {
    pagesBase: DEFAULT_PAGES_BASE,
    workerBase: DEFAULT_WORKER_BASE,
    fetchImpl: null,
    storageAdapter: null,
    searchModule: null
  };

  let manifestMem = null;
  let manifestInflight = null;
  let manifestFailedAt = 0;

  let catalogMem = null;
  let catalogInflight = null;

  const urlShardCache = new Map();
  const searchShardCache = new Map();
  const lrcFileCache = new Map();

  function setBounded(map, key, val, limit = 120) {
    if (map.has(key)) map.delete(key);
    else if (map.size >= limit) {
      const oldest = map.keys().next().value;
      map.delete(oldest);
    }
    map.set(key, val);
  }

  function getFetch() {
    return runtimeConfig.fetchImpl || globalThis.fetch.bind(globalThis);
  }

  function getSearchModule() {
    return runtimeConfig.searchModule || (typeof self !== 'undefined' ? self.SoundLyricsSearch : null) || null;
  }

  function getStorage() {
    if (runtimeConfig.storageAdapter) return runtimeConfig.storageAdapter;
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      return {
        get: (keys) => chrome.storage.local.get(keys).catch(() => ({})),
        set: (obj) => chrome.storage.local.set(obj).catch(() => {})
      };
    }
    return {
      get: async () => ({}),
      set: async () => {}
    };
  }

  function normalizeBaseUrl(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    try {
      const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return '';
      return (u.origin + u.pathname).replace(/\/+$/, '');
    } catch {
      return '';
    }
  }

  function configure(opts = {}) {
    if (opts.pagesBase !== undefined) {
      const clean = normalizeBaseUrl(opts.pagesBase);
      runtimeConfig.pagesBase = clean || DEFAULT_PAGES_BASE;
    }
    if (opts.workerBase !== undefined) {
      runtimeConfig.workerBase = normalizeBaseUrl(opts.workerBase);
    }
    if (opts.fetchImpl !== undefined) runtimeConfig.fetchImpl = opts.fetchImpl;
    if (opts.storageAdapter !== undefined) runtimeConfig.storageAdapter = opts.storageAdapter;
    if (opts.searchModule !== undefined) runtimeConfig.searchModule = opts.searchModule;
  }

  function clearMemoryCaches() {
    manifestMem = null;
    manifestInflight = null;
    manifestFailedAt = 0;
    catalogMem = null;
    catalogInflight = null;
    urlShardCache.clear();
    searchShardCache.clear();
    lrcFileCache.clear();
  }

  async function getEffectiveEndpoints() {
    let pagesBase = runtimeConfig.pagesBase || DEFAULT_PAGES_BASE;
    let workerBase = runtimeConfig.workerBase || DEFAULT_WORKER_BASE;
    try {
      const stored = await getStorage().get([STORAGE_CONFIG_KEY]);
      const cfg = stored?.[STORAGE_CONFIG_KEY];
      if (cfg && typeof cfg === 'object') {
        if (cfg.pagesBase) {
          const p = normalizeBaseUrl(cfg.pagesBase);
          if (p) pagesBase = p;
        }
        if (cfg.workerBase) {
          const w = normalizeBaseUrl(cfg.workerBase);
          if (w) workerBase = w;
        }
      }
    } catch {
    }
    return { pagesBase, workerBase };
  }

  async function saveEndpoints({ pagesBase, workerBase } = {}) {
    const cur = await getEffectiveEndpoints();
    const next = {
      pagesBase: pagesBase !== undefined ? (normalizeBaseUrl(pagesBase) || DEFAULT_PAGES_BASE) : cur.pagesBase,
      workerBase: workerBase !== undefined ? normalizeBaseUrl(workerBase) : cur.workerBase
    };
    await getStorage().set({ [STORAGE_CONFIG_KEY]: next });
    clearMemoryCaches();
    return next;
  }

  function fnv1a32(str, seed = 2166136261) {
    const bytes = utf8.encode(String(str));
    let h = seed >>> 0;
    for (let i = 0; i < bytes.length; i++) {
      h ^= bytes[i];
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  function shardHex(key) {
    return (fnv1a32(key) & 0xff).toString(16).padStart(2, '0');
  }

  function decodeBase64ToBytes(b64) {
    if (!b64 || typeof b64 !== 'string') return null;
    try {
      const binary = atob(b64);
      const out = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        out[i] = binary.charCodeAt(i);
      }
      return out;
    } catch {
      return null;
    }
  }

  function hydrateBloom(bloomObj) {
    if (!bloomObj || !bloomObj.bits || !bloomObj.k || !bloomObj.data) return null;
    const bytes = decodeBase64ToBytes(bloomObj.data);
    if (!bytes) return null;
    return {
      bits: Number(bloomObj.bits),
      k: Number(bloomObj.k),
      bytes
    };
  }

  function bloomHas(bloom, key) {
    if (!bloom || !bloom.bytes || !bloom.bits || !bloom.k || !key) return false;
    const str = String(key);
    const h1 = fnv1a32(str, 2166136261);
    const h2 = (fnv1a32(str, (2166136261 ^ 0x9e3779b9) >>> 0) | 1) >>> 0;
    for (let i = 0; i < bloom.k; i++) {
      const bitIdx = ((h1 + Math.imul(i, h2)) >>> 0) % bloom.bits;
      if ((bloom.bytes[bitIdx >>> 3] & (1 << (bitIdx & 7))) === 0) {
        return false;
      }
    }
    return true;
  }

  function normalizeUnicode(str) {
    if (!str) return '';
    return String(str)
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[’‘`´]/g, "'")
      .replace(/[“”«»]/g, '"')
      .replace(/[‐‑–—―]/g, '-')
      .replace(/ё/g, 'е')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .normalize('NFC')
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function toScriptNormalizedLatin(str) {
    const base = normalizeUnicode(str).replace(/[\u30A1-\u30F6]/g, (ch) =>
      String.fromCharCode(ch.charCodeAt(0) - 0x60)
    );
    let res = base;
    if (/[\u0400-\u04FF]/.test(res)) {
      let cyrOut = '';
      for (const ch of res) cyrOut += CYR_TO_LAT[ch] !== undefined ? CYR_TO_LAT[ch] : ch;
      res = cyrOut;
    }
    if (/[\u3040-\u309F]/.test(res)) {
      let kanaOut = '';
      for (let i = 0; i < res.length; i++) {
        const ch = res[i];
        if (ch === 'っ') {
          const next = KANA_DIGRAPHS[res.slice(i + 1, i + 3)] || KANA_MONO[res[i + 1]] || '';
          if (next) kanaOut += next[0];
          continue;
        }
        if (ch === 'ー') {
          const last = kanaOut[kanaOut.length - 1];
          if (last && /[aeiou]/.test(last)) kanaOut += last;
          continue;
        }
        const pair = res.slice(i, i + 2);
        if (KANA_DIGRAPHS[pair]) {
          kanaOut += KANA_DIGRAPHS[pair];
          i++;
          continue;
        }
        kanaOut += KANA_MONO[ch] || ch;
      }
      res = kanaOut;
    }
    return res
      .replace(/shch/g, 'sh')
      .replace(/kh/g, 'h')
      .replace(/yu/g, 'u')
      .replace(/iu/g, 'u')
      .replace(/ya/g, 'a')
      .replace(/ia/g, 'a')
      .replace(/ts/g, 'c')
      .replace(/ph/g, 'f')
      .replace(/w/g, 'v')
      .replace(/y/g, 'i')
      .replace(/(.)\1+/g, '$1')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function extractSearchTokens(text) {
    const tokens = new Set();
    for (const src of [normalizeUnicode(text), toScriptNormalizedLatin(text)]) {
      for (const part of src.split(' ')) {
        if (part.length >= 2 && part.length <= 48) {
          tokens.add(part);
        }
      }
    }
    return [...tokens];
  }

  function normalizeScUrlPath(rawUrl) {
    const s = String(rawUrl || '').trim();
    if (!s) return '';
    try {
      const u = /^https?:\/\//i.test(s) ? new URL(s) : new URL(`https://soundcloud.com/${s.replace(/^\/+/, '')}`);
      if (!/(?:^|\.)soundcloud\.com$/i.test(u.hostname)) return '';
      const parts = u.pathname.replace(/^\/+|\/+$/g, '').toLowerCase().split('/').filter(Boolean);
      if (parts.length < 2) return '';
      return `${parts[0]}/${parts[1]}`;
    } catch {
      return '';
    }
  }

  function parseLrcMetaAndPlain(lrcText) {
    const headers = {};
    const plainLines = [];
    const tsRe = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
    const headerRe = /^\[([a-zA-Z_][a-zA-Z0-9_-]*):(.*)\]$/;
    let maxTimeSec = 0;
    let timedCount = 0;

    for (const rawLine of String(lrcText || '').replace(/^\uFEFF/, '').split(/\r?\n/)) {
      const trimmed = rawLine.trim();
      if (!trimmed) continue;
      tsRe.lastIndex = 0;
      const matches = [...trimmed.matchAll(tsRe)];
      if (matches.length > 0) {
        timedCount++;
        for (const m of matches) {
          const t = parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
          if (t > maxTimeSec) maxTimeSec = t;
        }
        const text = trimmed.replace(tsRe, '').trim();
        if (text) plainLines.push(text);
        continue;
      }
      const hm = trimmed.match(headerRe);
      if (hm) {
        headers[hm[1].toLowerCase()] = hm[2].trim();
      }
    }

    return {
      headers,
      plainLyrics: plainLines.join('\n'),
      timedCount,
      maxTimeSec
    };
  }

  function buildCommunityRecord({ lrcText, relPath, stub = null, exactScMatch = false }) {
    const parsed = parseLrcMetaAndPlain(lrcText);
    if (parsed.timedCount === 0 && !parsed.plainLyrics) return null;

    const h = parsed.headers;
    const scId = String(h.sc_id || stub?.scId || '').trim();
    const author = String(h.by || stub?.by || '').trim();
    const duration = Number(h.sc_duration) || Number(stub?.d) || parsed.maxTimeSec || 0;
    const trackName = h.ti || stub?.t || '';
    const artistName = h.ar || stub?.a || '';
    const albumName = h.al || stub?.al || '';
    const stableId = scId
      ? `community:sc:${scId}`
      : `community:${stub?.id || fnv1a32(relPath).toString(36)}`;

    const showAuthor = author && !/^anonymous$/i.test(author) && !/^soundlyrics/i.test(author);

    return {
      id: stableId,
      scId: scId || null,
      trackName,
      artistName,
      albumName,
      duration: Math.round(duration),
      instrumental: false,
      syncedLyrics: parsed.timedCount > 0 ? String(lrcText).trim() : '',
      plainLyrics: parsed.plainLyrics,
      timedLines: [],
      romanization: '',
      source: 'community',
      provider: 'github_pages',
      upstreamProvider: 'community',
      syncLevel: parsed.timedCount > 0 ? 'line' : 'plain',
      hasWordTiming: false,
      author,
      exactScMatch: Boolean(exactScMatch),
      communityPath: relPath,
      sourceLabel: showAuthor ? `SoundLyrics DB · ${author}` : 'SoundLyrics DB'
    };
  }

  async function fetchWithTimeout(url, options = {}, timeoutMs = 8000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await getFetch()(url, { ...options, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  }

  function getEffectiveManifestTtl(manifest) {
    return (manifest?.totalTracks || 0) === 0 ? EMPTY_MANIFEST_TTL_MS : MANIFEST_TTL_MS;
  }

  async function loadManifest({ force = false } = {}) {
    const { pagesBase } = await getEffectiveEndpoints();
    const now = Date.now();

    if (
      !force &&
      manifestMem &&
      manifestMem.pagesBase === pagesBase &&
      now - manifestMem.fetchedAt < getEffectiveManifestTtl(manifestMem.manifest)
    ) {
      return manifestMem;
    }

    if (!force && manifestFailedAt && now - manifestFailedAt < NEGATIVE_BACKOFF_MS) {
      return manifestMem && manifestMem.pagesBase === pagesBase ? manifestMem : null;
    }

    if (manifestInflight) return manifestInflight;

    manifestInflight = (async () => {
      let cached = manifestMem && manifestMem.pagesBase === pagesBase ? manifestMem : null;
      if (!cached) {
        const stored = await getStorage().get([STORAGE_MANIFEST_KEY]);
        const fromDisk = stored?.[STORAGE_MANIFEST_KEY];
        if (fromDisk && fromDisk.pagesBase === pagesBase && fromDisk.manifest) {
          cached = {
            ...fromDisk,
            idBloomHydrated: hydrateBloom(fromDisk.manifest.idBloom),
            urlBloomHydrated: hydrateBloom(fromDisk.manifest.urlBloom)
          };
          if (!force && now - (cached.fetchedAt || 0) < getEffectiveManifestTtl(cached.manifest)) {
            manifestMem = cached;
            return cached;
          }
        }
      }

      const headers = { Accept: 'application/json' };
      if (!force && cached?.etag) {
        headers['If-None-Match'] = cached.etag;
      }

      try {
        const res = await fetchWithTimeout(`${pagesBase}/manifest.json`, {
          headers,
          cache: 'no-cache'
        }, 7000);

        if (res.status === 304 && cached) {
          cached.fetchedAt = Date.now();
          manifestMem = cached;
          manifestFailedAt = 0;
          await getStorage().set({
            [STORAGE_MANIFEST_KEY]: {
              pagesBase,
              etag: cached.etag,
              manifest: cached.manifest,
              fetchedAt: cached.fetchedAt
            }
          });
          return cached;
        }

        if (!res.ok) {
          manifestFailedAt = Date.now();
          return cached || null;
        }

        const manifest = await res.json();
        if (!manifest || typeof manifest !== 'object' || typeof manifest.totalTracks !== 'number') {
          manifestFailedAt = Date.now();
          return cached || null;
        }

        const etag = res.headers?.get?.('etag') || '';
        const entry = {
          pagesBase,
          etag,
          manifest,
          fetchedAt: Date.now(),
          idBloomHydrated: hydrateBloom(manifest.idBloom),
          urlBloomHydrated: hydrateBloom(manifest.urlBloom)
        };

        if (cached && cached.manifest?.version !== manifest.version) {
          catalogMem = null;
          urlShardCache.clear();
          searchShardCache.clear();
        }

        manifestMem = entry;
        manifestFailedAt = 0;
        await getStorage().set({
          [STORAGE_MANIFEST_KEY]: {
            pagesBase,
            etag,
            manifest,
            fetchedAt: entry.fetchedAt
          }
        });
        return entry;
      } catch {
        manifestFailedAt = Date.now();
        return cached || null;
      } finally {
        manifestInflight = null;
      }
    })();

    return manifestInflight;
  }

  async function fetchLrcByRelPath(pagesBase, relPath, cacheTag = '') {
    const cleanRel = String(relPath || '').replace(/^\/+/, '');
    if (!cleanRel) return null;
    const cacheKey = `${pagesBase}::${cleanRel}::${cacheTag}`;
    if (lrcFileCache.has(cacheKey)) {
      return lrcFileCache.get(cacheKey);
    }
    const qs = cacheTag ? `?v=${encodeURIComponent(cacheTag)}` : '';
    try {
      const res = await fetchWithTimeout(`${pagesBase}/${cleanRel}${qs}`, {
        headers: { Accept: 'text/plain; charset=utf-8' }
      }, 8000);
      if (!res.ok) return null;
      const text = await res.text();
      if (!text || text.length < 10) return null;
      setBounded(lrcFileCache, cacheKey, text, 120);
      return text;
    } catch {
      return null;
    }
  }

  async function lookupExact({ scTrackId = null, trackUrl = '' } = {}) {
    const state = await loadManifest();
    if (!state || !state.manifest || state.manifest.totalTracks <= 0) return null;

    const { pagesBase, manifest, idBloomHydrated, urlBloomHydrated } = state;
    const version = manifest.version || '';

    const scIdStr = String(scTrackId || '').trim();
    if (/^\d{4,16}$/.test(scIdStr) && bloomHas(idBloomHydrated, scIdStr)) {
      const shard = scIdStr.slice(-2).padStart(2, '0');
      const relPath = `tracks/sc/${shard}/${scIdStr}.lrc`;
      const lrcText = await fetchLrcByRelPath(pagesBase, relPath, version);
      if (lrcText) {
        const rec = buildCommunityRecord({ lrcText, relPath, exactScMatch: true });
        if (rec) return rec;
      }
    }

    const normUrl = normalizeScUrlPath(trackUrl);
    if (normUrl && bloomHas(urlBloomHydrated, normUrl)) {
      const uShard = shardHex(normUrl);
      const shardKey = `${pagesBase}::${version}::${uShard}`;
      let shardMap = urlShardCache.get(shardKey);
      if (!shardMap) {
        try {
          const res = await fetchWithTimeout(
            `${pagesBase}/by-url/${uShard}.json?v=${encodeURIComponent(version)}`,
            { headers: { Accept: 'application/json' } },
            6000
          );
          shardMap = res.ok ? await res.json() : {};
        } catch {
          shardMap = {};
        }
        setBounded(urlShardCache, shardKey, shardMap, 64);
      }
      const relPath = shardMap && typeof shardMap === 'object' ? shardMap[normUrl] : '';
      if (relPath) {
        const lrcText = await fetchLrcByRelPath(pagesBase, relPath, version);
        if (lrcText) {
          const rec = buildCommunityRecord({ lrcText, relPath, exactScMatch: true });
          if (rec) return rec;
        }
      }
    }

    return null;
  }

  async function loadCompactCatalog(pagesBase, version) {
    if (catalogMem && catalogMem.pagesBase === pagesBase && catalogMem.version === version) {
      return catalogMem.tracks;
    }
    if (catalogInflight) return catalogInflight;

    catalogInflight = (async () => {
      try {
        const stored = await getStorage().get([STORAGE_CATALOG_KEY]);
        const disk = stored?.[STORAGE_CATALOG_KEY];
        if (disk && disk.pagesBase === pagesBase && disk.version === version && Array.isArray(disk.tracks)) {
          catalogMem = disk;
          return disk.tracks;
        }
      } catch {
      }

      try {
        const res = await fetchWithTimeout(
          `${pagesBase}/search/catalog.json?v=${encodeURIComponent(version)}`,
          { headers: { Accept: 'application/json' } },
          10000
        );
        if (!res.ok) return [];
        const json = await res.json();
        const tracks = Array.isArray(json?.tracks) ? json.tracks : [];
        const packed = { pagesBase, version, tracks };
        catalogMem = packed;
        await getStorage().set({ [STORAGE_CATALOG_KEY]: packed });
        return tracks;
      } catch {
        return [];
      } finally {
        catalogInflight = null;
      }
    })();

    return catalogInflight;
  }

  async function loadShardedCandidates(pagesBase, version, queryText) {
    const rawTokens = extractSearchTokens(queryText);
    if (rawTokens.length === 0) return [];

    const rankedTokens = rawTokens
      .slice()
      .sort((a, b) => {
        const stopA = STOP_TOKENS.has(a) ? 1 : 0;
        const stopB = STOP_TOKENS.has(b) ? 1 : 0;
        if (stopA !== stopB) return stopA - stopB;
        return b.length - a.length;
      })
      .slice(0, 6);

    const shardToTokens = new Map();
    for (const tok of rankedTokens) {
      const sh = shardHex(tok);
      if (!shardToTokens.has(sh)) {
        if (shardToTokens.size >= 4) continue;
        shardToTokens.set(sh, []);
      }
      shardToTokens.get(sh).push(tok);
    }

    const fetchPromises = [];
    for (const [sh, toks] of shardToTokens.entries()) {
      const cacheKey = `${pagesBase}::${version}::${sh}`;
      fetchPromises.push((async () => {
        let bucket = searchShardCache.get(cacheKey);
        if (!bucket) {
          try {
            const res = await fetchWithTimeout(
              `${pagesBase}/search/buckets/${sh}.json?v=${encodeURIComponent(version)}`,
              { headers: { Accept: 'application/json' } },
              7000
            );
            bucket = res.ok ? await res.json() : { tracks: [], index: {} };
          } catch {
            bucket = { tracks: [], index: {} };
          }
          setBounded(searchShardCache, cacheKey, bucket, 64);
        }
        const matched = [];
        const tracks = Array.isArray(bucket?.tracks) ? bucket.tracks : [];
        const idxMap = bucket?.index || {};
        for (const t of toks) {
          const indices = idxMap[t];
          if (Array.isArray(indices)) {
            for (const i of indices) {
              if (tracks[i]) matched.push(tracks[i]);
            }
          }
        }
        return matched;
      })());
    }

    const batches = await Promise.all(fetchPromises);
    const byId = new Map();
    for (const batch of batches) {
      for (const stub of batch) {
        if (!stub || !stub.p) continue;
        const prev = byId.get(stub.p);
        if (prev) {
          prev._tokenHits++;
        } else {
          byId.set(stub.p, { ...stub, _tokenHits: 1 });
        }
      }
    }
    return [...byId.values()];
  }

  function scoreStubFallback(stub, queryTokens, queryLatinTokens) {
    const hayNorm = normalizeUnicode(`${stub.a} ${stub.t} ${stub.by || ''}`);
    const hayLatin = toScriptNormalizedLatin(`${stub.a} ${stub.t} ${stub.by || ''}`);
    let hits = 0;
    let total = 0;
    for (const tok of queryTokens) {
      total++;
      if (hayNorm.includes(tok)) hits += 1;
    }
    for (const tok of queryLatinTokens) {
      if (hayLatin.includes(tok)) hits += 0.85;
    }
    if (hits <= 0) return -1;
    return (hits / Math.max(1, total)) * 60 + (stub._tokenHits || 0) * 5;
  }

  async function searchFuzzy({ query = '', meta = null, duration = 0, limit = 3, forceManifestRefresh = false } = {}) {
    const state = await loadManifest({ force: Boolean(forceManifestRefresh) });
    if (!state || !state.manifest || state.manifest.totalTracks <= 0) return [];

    const { pagesBase, manifest } = state;
    const version = manifest.version || '';

    const searchText = String(
      query || [meta?.primaryArtist, meta?.mainTitle, meta?.publisherArtist].filter(Boolean).join(' ')
    ).trim();
    if (!searchText) return [];

    const stubs = manifest.searchMode === 'sharded'
      ? await loadShardedCandidates(pagesBase, version, searchText)
      : await loadCompactCatalog(pagesBase, version);

    if (!stubs || stubs.length === 0) return [];

    const searchMod = getSearchModule();
    const qNormTokens = normalizeUnicode(searchText).split(' ').filter((x) => x.length >= 2);
    const qLatinTokens = toScriptNormalizedLatin(searchText).split(' ').filter((x) => x.length >= 2);

    const scored = [];
    for (const stub of stubs) {
      if (!stub || !stub.p) continue;
      let score = -999;

      if (meta && searchMod && typeof searchMod.scoreCandidateRecord === 'function') {
        const fakeRec = {
          id: stub.id,
          trackName: stub.t || '',
          artistName: stub.a || '',
          duration: stub.d || 0,
          syncedLyrics: '[00:01.00]x',
          source: 'community'
        };
        const ev = searchMod.scoreCandidateRecord(fakeRec, meta, duration, null);
        if (ev.relevant && ev.score > 25) {
          score = ev.score;
        }
      } else {
        score = scoreStubFallback(stub, qNormTokens, qLatinTokens);
      }

      if (score > 15) {
        scored.push({ stub, score });
      }
    }

    if (scored.length === 0) return [];
    scored.sort((a, b) => b.score - a.score);
    const topStubs = scored.slice(0, Math.max(1, Math.min(12, limit)));

    const fetched = await Promise.all(
      topStubs.map(async ({ stub }) => {
        const lrcText = await fetchLrcByRelPath(pagesBase, stub.p, stub.h || version);
        if (!lrcText) return null;
        return buildCommunityRecord({
          lrcText,
          relPath: stub.p,
          stub,
          exactScMatch: false
        });
      })
    );

    return fetched.filter(Boolean);
  }

  function hasLeadingZeroBits(hashBytes, bits) {
    const fullBytes = Math.floor(bits / 8);
    const remBits = bits % 8;
    for (let i = 0; i < fullBytes; i++) {
      if (hashBytes[i] !== 0) return false;
    }
    if (remBits > 0) {
      const mask = (0xff << (8 - remBits)) & 0xff;
      if ((hashBytes[fullBytes] & mask) !== 0) return false;
    }
    return true;
  }

  const SHA256_K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ]);

  const powW = new Int32Array(64);
  const powBlock = new Uint8Array(64);

  function sha256FirstWordSingleBlock(str) {

    const len = str.length;
    powBlock.fill(0);
    for (let i = 0; i < len; i++) {
      powBlock[i] = str.charCodeAt(i) & 0xff;
    }
    powBlock[len] = 0x80;
    const bitLen = len * 8;
    powBlock[60] = (bitLen >>> 24) & 0xff;
    powBlock[61] = (bitLen >>> 16) & 0xff;
    powBlock[62] = (bitLen >>> 8) & 0xff;
    powBlock[63] = bitLen & 0xff;

    for (let i = 0; i < 16; i++) {
      const o = i * 4;
      powW[i] = (powBlock[o] << 24) | (powBlock[o + 1] << 16) | (powBlock[o + 2] << 8) | powBlock[o + 3];
    }
    for (let i = 16; i < 64; i++) {
      const w15 = powW[i - 15];
      const w2 = powW[i - 2];
      const s0 = ((w15 >>> 7) | (w15 << 25)) ^ ((w15 >>> 18) | (w15 << 14)) ^ (w15 >>> 3);
      const s1 = ((w2 >>> 17) | (w2 << 15)) ^ ((w2 >>> 19) | (w2 << 13)) ^ (w2 >>> 10);
      powW[i] = (powW[i - 16] + s0 + powW[i - 7] + s1) | 0;
    }

    let a = 0x6a09e667 | 0;
    let b = 0xbb67ae85 | 0;
    let c = 0x3c6ef372 | 0;
    let d = 0xa54ff53a | 0;
    let e = 0x510e527f | 0;
    let f = 0x9b05688c | 0;
    let g = 0x1f83d9ab | 0;
    let h = 0x5be0cd19 | 0;

    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + powW[i]) | 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) | 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) | 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) | 0;
    }

    return ((0x6a09e667 + a) >>> 0);
  }

  async function solvePowChallenge(challenge, maxIterations = 8_000_000) {
    const nonce = String(challenge?.nonce || '');
    const difficulty = Math.max(1, Math.min(28, Number(challenge?.difficulty) || 18));
    if (!nonce) throw new Error('Invalid PoW challenge');

    const prefix = `${nonce}:`;
    const mask = difficulty >= 32 ? 0xffffffff : (~((1 << (32 - difficulty)) - 1)) >>> 0;
    const chunkSize = 25_000;

    for (let sol = 0; sol < maxIterations; sol++) {
      const candidate = prefix + sol;
      if (candidate.length <= 55) {
        const h0 = sha256FirstWordSingleBlock(candidate);
        if ((h0 & mask) === 0) {
          return String(sol);
        }
      } else {
        const buf = await crypto.subtle.digest('SHA-256', utf8.encode(candidate));
        if (hasLeadingZeroBits(new Uint8Array(buf), difficulty)) {
          return String(sol);
        }
      }
      if ((sol & 0x7fff) === 0x7fff && sol > 0) {
        await new Promise((r) => setTimeout(r, 0));
      }
    }
    throw new Error('Не удалось решить PoW-проверку в пределах лимита');
  }

  async function fetchWorkerHealth(workerBase = '') {
    const endpoints = await getEffectiveEndpoints();
    const apiBase = normalizeBaseUrl(workerBase) || endpoints.workerBase;
    if (!apiBase) return { ok: false, turnstileEnabled: false };
    try {
      const res = await fetchWithTimeout(`${apiBase}/v1/health`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store'
      }, 5000);
      if (!res.ok) return { ok: false, turnstileEnabled: false };
      const data = await res.json().catch(() => null);
      return {
        ok: Boolean(data?.ok),
        configured: Boolean(data?.configured),
        turnstileEnabled: Boolean(data?.turnstileEnabled),
        turnstileSiteKey: String(data?.turnstileSiteKey || '')
      };
    } catch {
      return { ok: false, turnstileEnabled: false };
    }
  }

  async function submitLyricsToPr({
    lrc,
    track = {},
    author = '',
    note = '',
    clientVersion = '1.1.0',
    workerBase = '',
    turnstileToken = ''
  }) {
    const endpoints = await getEffectiveEndpoints();
    const apiBase = normalizeBaseUrl(workerBase) || endpoints.workerBase;
    if (!apiBase) {
      return {
        ok: false,
        code: 'WORKER_NOT_CONFIGURED',
        error: 'Укажите URL Cloudflare Worker (workers.dev) для публикации PR'
      };
    }

    const cleanTurnstile = String(turnstileToken || '').trim();
    let powPayload = null;

    if (!cleanTurnstile) {

      let challenge = null;
      try {
        const chRes = await fetchWithTimeout(`${apiBase}/v1/challenge`, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          cache: 'no-store'
        }, 10000);
        const chJson = await chRes.json().catch(() => null);
        if (!chRes.ok || !chJson?.ok) {
          return {
            ok: false,
            code: chJson?.code || 'CHALLENGE_ERROR',
            error: chJson?.error || `Worker вернул HTTP ${chRes.status} на /v1/challenge`
          };
        }
        if (chJson.turnstileRequired) {
          return {
            ok: false,
            code: 'TURNSTILE_REQUIRED',
            error: 'Пройдите капчу Cloudflare Turnstile перед отправкой'
          };
        }
        if (!chJson.nonce) {
          return {
            ok: false,
            code: 'CHALLENGE_ERROR',
            error: 'Некорректный ответ /v1/challenge'
          };
        }
        challenge = chJson;
      } catch (err) {
        return {
          ok: false,
          code: 'NETWORK_ERROR',
          error: err?.name === 'AbortError'
            ? 'Превышено время ожидания сервера публикации'
            : `Не удалось подключиться к Worker (${err?.message || 'сетевая ошибка'})`
        };
      }

      try {
        const solution = await solvePowChallenge(challenge);
        powPayload = {
          nonce: challenge.nonce,
          ts: challenge.ts,
          difficulty: challenge.difficulty,
          sig: challenge.sig,
          solution
        };
      } catch (err) {
        return {
          ok: false,
          code: 'POW_SOLVE_FAILED',
          error: err?.message || 'Ошибка криптографической проверки (PoW)'
        };
      }
    }

    try {
      const submitBody = {
        track: {
          title: track.title || '',
          artist: track.artist || '',
          album: track.album || '',
          scId: track.scId || track.scTrackId || '',
          scUrl: track.scUrl || track.trackUrl || '',
          duration: Number(track.duration) || 0,
          uploader: track.uploader || ''
        },
        lrc: String(lrc || ''),
        author: String(author || '').trim(),
        note: String(note || '').trim(),
        clientVersion: String(clientVersion || '1.1.0')
      };
      if (cleanTurnstile) submitBody.turnstileToken = cleanTurnstile;
      if (powPayload) submitBody.pow = powPayload;

      const subRes = await fetchWithTimeout(`${apiBase}/v1/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify(submitBody)
      }, 25000);

      const data = await subRes.json().catch(() => null);
      if (!subRes.ok || !data?.ok) {
        return {
          ok: false,
          status: subRes.status,
          code: data?.code || 'SUBMIT_ERROR',
          error: data?.error || `Ошибка публикации (HTTP ${subRes.status})`,
          prUrl: data?.prUrl || '',
          prNumber: data?.prNumber || null
        };
      }

      return {
        ok: true,
        prNumber: data.prNumber,
        prUrl: data.prUrl,
        path: data.path,
        branch: data.branch,
        isUpdate: Boolean(data.isUpdate)
      };
    } catch (err) {
      return {
        ok: false,
        code: 'NETWORK_ERROR',
        error: err?.name === 'AbortError'
          ? 'Превышено время ожидания создания Pull Request'
          : `Ошибка отправки в Worker (${err?.message || 'сетевая ошибка'})`
      };
    }
  }

  return {
    DEFAULT_PAGES_BASE,
    DEFAULT_WORKER_BASE,
    configure,
    clearMemoryCaches,
    getEffectiveEndpoints,
    saveEndpoints,
    fnv1a32,
    shardHex,
    bloomHas,
    hydrateBloom,
    normalizeUnicode,
    toScriptNormalizedLatin,
    extractSearchTokens,
    normalizeScUrlPath,
    parseLrcMetaAndPlain,
    loadManifest,
    lookupExact,
    searchFuzzy,
    solvePowChallenge,
    fetchWorkerHealth,
    submitLyricsToPr
  };
});
