((root, factory) => {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SoundLyricsTranslationService = factory();
  }
})(typeof self !== 'undefined' ? self : this, () => {
  'use strict';

  const TRANSLATION_ALGO_VERSION = 'v1';

  const COMMON_SINGLE_WORDS = new Set([
    'empty', 'alone', 'love', 'home', 'pain', 'life', 'time', 'night', 'dream',
    'fire', 'rain', 'cold', 'blue', 'black', 'white', 'dead', 'gone', 'high',
    'slow', 'fast', 'real', 'fake', 'stay', 'away', 'back', 'down', 'lost',
    'dark', 'light', 'feel', 'hurt', 'cry', 'run', 'fly', 'die', 'die', 'you',
    'girl', 'boy', 'baby', 'angel', 'ghost', 'demon', 'stars', 'moon', 'sun',
    'future', 'weeknd', 'drake', 'queen', 'king', 'prince', 'chase', 'hope'
  ]);

  const TIMESTAMP_REGEX = /\[(\d{1,3}:\d{2}(?:[.:]\d{1,3})?)\]/g;
  const LRC_META_TAG_REGEX = /^\[(ti|ar|al|by|au|re|ve|length|offset):[^\]]*\]$/i;

  function fnvHashPair(str) {
    let h1 = 2166136261;
    let h2 = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      h1 ^= c;
      h1 = Math.imul(h1, 16777619);
      h2 ^= c + i;
      h2 = Math.imul(h2, 16777619);
    }
    return `${(h1 >>> 0).toString(36)}${(h2 >>> 0).toString(36)}_${str.length}`;
  }

  function isNonTranslatableLine(text) {
    const s = String(text || '').trim();
    if (!s) return true;
    return /^[\s.…·•\-–—~_=+♪♫🎵🎶()[\]{}]+$/.test(s);
  }

  function resolveTargetLanguage({ mode = 'synced', rawLines = [], lrcText = '', plainText = '', targetLang = 'auto' } = {}) {
    const requested = String(targetLang || 'auto').toLowerCase();
    if (requested === 'ru' || requested === 'en') {
      return requested;
    }

    let sample = '';
    if (mode === 'synced' && Array.isArray(rawLines) && rawLines.length > 0) {
      sample = rawLines.map((l) => l?.text || '').join('\n');
    } else if (lrcText && typeof lrcText === 'string') {
      sample = lrcText.replace(TIMESTAMP_REGEX, '');
    } else {
      sample = String(plainText || '');
    }

    const cyrCount = (sample.match(/[\u0400-\u04FF]/g) || []).length;
    const latCount = (sample.match(/[A-Za-z]/g) || []).length;
    let totalLetters = cyrCount + latCount;
    try {
      totalLetters = (sample.match(/\p{L}/gu) || []).length || totalLetters;
    } catch {
    }

    if (cyrCount > 0 && (cyrCount >= latCount || cyrCount / Math.max(1, totalLetters) >= 0.35)) {
      return 'en';
    }
    return 'ru';
  }

  function extractDistinctiveProperNouns(meta = {}) {
    const rawCandidates = [
      meta.primaryArtist,
      meta.publisherArtist,
      ...(Array.isArray(meta.featArtists) ? meta.featArtists : [])
    ];
    if (meta.artistName && !meta.primaryArtist) {
      rawCandidates.push(meta.artistName);
    }

    const terms = [];
    const seen = new Set();

    for (const raw of rawCandidates) {
      if (!raw || typeof raw !== 'string') continue;
      const parts = raw.split(/\s*(?:&|,|\/|\bx\b|\bwith\b|\bfeat\.?|\bft\.?)\s*/i);
      for (const p of parts) {
        const clean = p.trim();
        if (clean.length < 4) continue;
        const lower = clean.toLowerCase();
        if (seen.has(lower)) continue;

        const words = clean.split(/\s+/).filter(Boolean);
        const isMultiWord = words.length >= 2;
        const hasUpperOrDigitOrMixed = /[A-Z]{2,}|[0-9]|[a-z][A-Z]/.test(clean);
        if (!isMultiWord && COMMON_SINGLE_WORDS.has(lower) && !hasUpperOrDigitOrMixed) {
          continue;
        }
        if (words.length === 1 && !hasUpperOrDigitOrMixed && clean.length < 6) {
          continue;
        }

        seen.add(lower);
        terms.push(clean);
      }
    }

    terms.sort((a, b) => b.length - a.length);
    return terms.slice(0, 8);
  }

  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function protectProperNounsInLines(lines, terms) {
    if (!terms || terms.length === 0) {
      return { maskedLines: lines.slice(), placeholderMaps: lines.map(() => []) };
    }
    const placeholderMaps = [];
    const maskedLines = lines.map((line) => {
      const map = [];
      let out = line;
      for (const term of terms) {
        const rx = new RegExp(`(^|[^\\p{L}\\p{N}])(${escapeRegex(term)})(?=$|[^\\p{L}\\p{N}])`, 'giu');
        if (rx.test(out)) {
          rx.lastIndex = 0;
          out = out.replace(rx, (_full, prefix, matched) => {
            const idx = map.length;
            map.push(matched);
            return `${prefix}《${idx}》`;
          });
        }
      }
      placeholderMaps.push(map);
      return out;
    });
    return { maskedLines, placeholderMaps };
  }

  function restorePlaceholders(text, map) {
    if (!map || map.length === 0) return text;
    let out = text;
    for (let i = 0; i < map.length; i++) {
      const tokenRx = new RegExp(`《\\s*${i}\\s*》`, 'g');
      out = out.replace(tokenRx, map[i]);
    }
    return out;
  }

  function cleanTranslatedLine(origLine, translatedLine) {
    let clean = String(translatedLine || '')
      .replace(/\s{2,}/g, ' ')
      .trim();

    const origTrim = String(origLine || '').trim();
    if (
      clean.endsWith('.') &&
      !clean.endsWith('...') &&
      origTrim &&
      !/[.!?…]$/.test(origTrim)
    ) {
      clean = clean.slice(0, -1).trimEnd();
    }
    return clean || origTrim;
  }

  class GoogleGtxTranslationProvider {
    constructor({ fetchImpl = null, timeoutMs = 12000 } = {}) {
      this.name = 'google_gtx';
      this.fetchImpl = fetchImpl || ((...args) => fetch(...args));
      this.timeoutMs = timeoutMs;
    }

    async translateBatch(lines, { targetLang = 'ru', sourceLang = 'auto', signal = null } = {}) {
      if (!Array.isArray(lines) || lines.length === 0) {
        return { translatedLines: [], detectedSourceLang: sourceLang };
      }

      const payloadText = lines.map((l) => String(l).replace(/\r?\n/g, ' ')).join('\n');
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(
        sourceLang
      )}&tl=${encodeURIComponent(targetLang)}&dt=t`;

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.timeoutMs);
      const onOuterAbort = () => controller.abort();
      signal?.addEventListener('abort', onOuterAbort, { once: true });

      try {
        const res = await this.fetchImpl(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
            Accept: 'application/json'
          },
          body: new URLSearchParams({ q: payloadText }).toString(),
          signal: controller.signal
        });

        if (res.status === 429) {
          const err = new Error('Превышен лимит запросов к переводчику (HTTP 429)');
          err.code = 'RATE_LIMITED';
          err.status = 429;
          throw err;
        }
        if (!res.ok) {
          const err = new Error(`Ошибка переводчика (HTTP ${res.status})`);
          err.code = 'HTTP_ERROR';
          err.status = res.status;
          throw err;
        }

        const data = await res.json();
        if (!Array.isArray(data) || !Array.isArray(data[0])) {
          const err = new Error('Некорректный формат ответа переводчика');
          err.code = 'INVALID_RESPONSE';
          throw err;
        }

        const joined = data[0].map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : '')).join('');
        const detectedSourceLang = typeof data[2] === 'string' ? data[2] : sourceLang;
        return {
          translatedLines: joined.split('\n'),
          detectedSourceLang
        };
      } catch (err) {
        if (err?.name === 'AbortError') {
          const e = new Error('Превышено время ожидания перевода');
          e.code = 'TIMEOUT';
          throw e;
        }
        throw err;
      } finally {
        clearTimeout(timer);
        signal?.removeEventListener('abort', onOuterAbort);
      }
    }
  }

  class MyMemoryTranslationProvider {
    constructor({ fetchImpl = null, timeoutMs = 10000 } = {}) {
      this.name = 'mymemory';
      this.fetchImpl = fetchImpl || ((...args) => fetch(...args));
      this.timeoutMs = timeoutMs;
    }

    async translateBatch(lines, { targetLang = 'ru', sourceLang = 'en', signal = null } = {}) {
      const src = sourceLang && sourceLang !== 'auto' ? sourceLang : targetLang === 'ru' ? 'en' : 'ru';
      if (src.toLowerCase() === targetLang.toLowerCase()) {
        return { translatedLines: lines.slice(), detectedSourceLang: src };
      }
      const out = [];
      for (const line of lines) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), this.timeoutMs);
        const onOuterAbort = () => controller.abort();
        signal?.addEventListener('abort', onOuterAbort, { once: true });
        try {
          const u = new URL('https://api.mymemory.translated.net/get');
          u.searchParams.set('q', String(line));
          u.searchParams.set('langpair', `${src}|${targetLang}`);
          const res = await this.fetchImpl(u.href, { signal: controller.signal });
          if (!res.ok) throw new Error(`MyMemory HTTP ${res.status}`);
          const json = await res.json();
          const txt = json?.responseData?.translatedText;
          if (!txt || json?.responseStatus >= 400) {
            throw new Error(json?.responseDetails || 'MyMemory error');
          }
          out.push(txt);
        } finally {
          clearTimeout(timer);
          signal?.removeEventListener('abort', onOuterAbort);
        }
      }
      return { translatedLines: out, detectedSourceLang: src };
    }
  }

  class TranslationService {
    constructor({
      providers = null,
      storageAdapter = null,
      algoVersion = TRANSLATION_ALGO_VERSION,
      maxBatchLines = 22,
      maxBatchChars = 1400,
      memoryCacheLimit = 100
    } = {}) {
      this.providers = Array.isArray(providers) && providers.length > 0
        ? providers
        : [new GoogleGtxTranslationProvider(), new MyMemoryTranslationProvider()];
      this.storageAdapter = storageAdapter;
      this.algoVersion = algoVersion;
      this.maxBatchLines = maxBatchLines;
      this.maxBatchChars = maxBatchChars;
      this.memoryCacheLimit = memoryCacheLimit;
      this.memoryCache = new Map();
      this.inflight = new Map();
    }

    setProviders(providers) {
      if (Array.isArray(providers) && providers.length > 0) {
        this.providers = providers;
      }
    }

    computeSourceHash({ mode = 'synced', lrcText = '', rawLines = [], plainText = '' } = {}) {
      let canonical = '';
      if (mode === 'synced' && Array.isArray(rawLines) && rawLines.length > 0) {
        canonical = `synced::${rawLines.map((l) => `${Number(l.rawTime ?? l.time ?? 0).toFixed(2)}:${l.text || ''}`).join('\n')}`;
      } else if (lrcText && typeof lrcText === 'string') {
        canonical = `lrc::${lrcText.trim()}`;
      } else {
        canonical = `plain::${String(plainText || '').trim()}`;
      }
      return fnvHashPair(canonical);
    }

    buildCacheKey(sourceHash, targetLang) {
      const tl = String(targetLang || 'ru').toLowerCase() === 'en' ? 'en' : 'ru';
      return `tx:${this.algoVersion}:${tl}:${sourceHash}`;
    }

    _setMemoryCache(key, value) {
      if (this.memoryCache.has(key)) this.memoryCache.delete(key);
      else if (this.memoryCache.size >= this.memoryCacheLimit) {
        const oldest = this.memoryCache.keys().next().value;
        this.memoryCache.delete(oldest);
      }
      this.memoryCache.set(key, value);
    }

    async getCachedTranslation({ mode = 'synced', lrcText = '', rawLines = [], plainText = '', targetLang = 'auto' } = {}) {
      const effectiveLang = resolveTargetLanguage({ mode, rawLines, lrcText, plainText, targetLang });
      const sourceHash = this.computeSourceHash({ mode, lrcText, rawLines, plainText });
      const cacheKey = this.buildCacheKey(sourceHash, effectiveLang);

      if (this.memoryCache.has(cacheKey)) {
        return { cacheKey, sourceHash, effectiveLang, entry: this.memoryCache.get(cacheKey), fromCache: 'memory' };
      }

      if (this.storageAdapter && typeof this.storageAdapter.get === 'function') {
        const stored = await this.storageAdapter.get(cacheKey);
        if (stored && stored.sourceHash === sourceHash) {
          this._setMemoryCache(cacheKey, stored);
          return { cacheKey, sourceHash, effectiveLang, entry: stored, fromCache: 'storage' };
        }
      }

      return { cacheKey, sourceHash, effectiveLang, entry: null, fromCache: null };
    }

    async _translateWithProviders(lines, opts) {
      let lastError = null;
      for (const provider of this.providers) {
        try {
          return await provider.translateBatch(lines, opts);
        } catch (err) {
          lastError = err;
          if (err?.code === 'ABORTED' || opts?.signal?.aborted) throw err;
        }
      }
      throw lastError || new Error('Не удалось выполнить перевод');
    }

    async _translateChunkGuaranteed(lines, opts, detectedLangs) {
      if (!lines || lines.length === 0) return [];
      const res = await this._translateWithProviders(lines, opts);
      if (res.detectedSourceLang) detectedLangs.add(res.detectedSourceLang);

      if (Array.isArray(res.translatedLines) && res.translatedLines.length === lines.length) {
        return res.translatedLines;
      }

      if (lines.length === 1) {
        const single = Array.isArray(res.translatedLines)
          ? res.translatedLines.join(' ').trim()
          : String(res.translatedLines || lines[0]);
        return [single || lines[0]];
      }

      const mid = Math.ceil(lines.length / 2);
      const left = await this._translateChunkGuaranteed(lines.slice(0, mid), opts, detectedLangs);
      const right = await this._translateChunkGuaranteed(lines.slice(mid), opts, detectedLangs);
      return [...left, ...right];
    }

    async _translateNonEmptyLines(nonEmptyEntries, { targetLang, meta, signal }) {
      const terms = extractDistinctiveProperNouns(meta);
      const rawTexts = nonEmptyEntries.map((e) => e.text);
      const { maskedLines, placeholderMaps } = protectProperNounsInLines(rawTexts, terms);

      const uniqueIndices = [];
      const uniqueTextToIdx = new Map();
      const entryToUnique = new Array(maskedLines.length);

      for (let i = 0; i < maskedLines.length; i++) {
        const key = maskedLines[i];
        if (uniqueTextToIdx.has(key)) {
          entryToUnique[i] = uniqueTextToIdx.get(key);
        } else {
          const uIdx = uniqueIndices.length;
          uniqueIndices.push(i);
          uniqueTextToIdx.set(key, uIdx);
          entryToUnique[i] = uIdx;
        }
      }

      const uniqueMaskedTexts = uniqueIndices.map((idx) => maskedLines[idx]);

      const batches = [];
      let curBatch = [];
      let curChars = 0;
      for (const txt of uniqueMaskedTexts) {
        if (
          curBatch.length > 0 &&
          (curBatch.length >= this.maxBatchLines || curChars + txt.length > this.maxBatchChars)
        ) {
          batches.push(curBatch);
          curBatch = [];
          curChars = 0;
        }
        curBatch.push(txt);
        curChars += txt.length + 1;
      }
      if (curBatch.length > 0) batches.push(curBatch);

      const detectedLangs = new Set();
      const uniqueTranslated = [];
      for (const batch of batches) {
        if (signal?.aborted) {
          const err = new Error('Перевод отменён');
          err.code = 'ABORTED';
          throw err;
        }
        const chunkOut = await this._translateChunkGuaranteed(batch, { targetLang, sourceLang: 'auto', signal }, detectedLangs);
        uniqueTranslated.push(...chunkOut);
      }

      const restoredByEntry = maskedLines.map((origMasked, i) => {
        const uIdx = entryToUnique[i];
        const rawOut = uniqueTranslated[uIdx] ?? rawTexts[i];
        const withNouns = restorePlaceholders(rawOut, placeholderMaps[i]);
        return cleanTranslatedLine(rawTexts[i], withNouns);
      });

      return {
        translatedEntries: restoredByEntry,
        detectedSourceLang: Array.from(detectedLangs)[0] || 'auto'
      };
    }

    async translateLrcText(lrcText, { targetLang = 'ru', meta = {}, signal = null } = {}) {
      const sourceLines = String(lrcText || '').split(/\r?\n/);
      const parsedSlots = [];
      const toTranslate = [];

      for (let i = 0; i < sourceLines.length; i++) {
        const raw = sourceLines[i];
        const trimmed = raw.trim();
        if (!trimmed || LRC_META_TAG_REGEX.test(trimmed)) {
          parsedSlots.push({ kind: 'verbatim', raw });
          continue;
        }

        const tags = [];
        let m;
        TIMESTAMP_REGEX.lastIndex = 0;
        while ((m = TIMESTAMP_REGEX.exec(raw)) !== null) {
          tags.push(m[0]);
        }
        const body = raw.replace(TIMESTAMP_REGEX, '').trim();
        if (isNonTranslatableLine(body)) {
          parsedSlots.push({ kind: 'verbatim', raw });
          continue;
        }

        const slotIdx = parsedSlots.length;
        parsedSlots.push({ kind: 'lyric', tagsPrefix: tags.join(''), text: body });
        toTranslate.push({ slotIdx, text: body });
      }

      let detectedSourceLang = 'auto';
      if (toTranslate.length > 0) {
        const res = await this._translateNonEmptyLines(toTranslate, { targetLang, meta, signal });
        detectedSourceLang = res.detectedSourceLang;
        for (let k = 0; k < toTranslate.length; k++) {
          parsedSlots[toTranslate[k].slotIdx].translated = res.translatedEntries[k];
        }
      }

      const translatedLrc = parsedSlots
        .map((s) => (s.kind === 'verbatim' ? s.raw : `${s.tagsPrefix}${s.translated}`))
        .join('\n');

      return {
        translatedLrc,
        detectedSourceLang,
        linePairs: toTranslate.map((t, k) => ({
          original: t.text,
          translated: parsedSlots[t.slotIdx].translated
        }))
      };
    }

    async translateLyricsPayload({
      mode = 'synced',
      rawLines = [],
      lrcText = '',
      plainText = '',
      targetLang = 'auto',
      meta = {},
      cacheOnly = false,
      signal = null
    } = {}) {
      const requestedTargetLang = String(targetLang || 'auto').toLowerCase();
      const cached = await this.getCachedTranslation({ mode, lrcText, rawLines, plainText, targetLang: requestedTargetLang });
      const tl = cached.effectiveLang;
      if (cached.entry) {
        return { ok: true, cached: true, fromCache: cached.fromCache, requestedTargetLang, ...cached.entry };
      }
      if (cacheOnly) {
        return { ok: true, cached: false, cacheMiss: true, targetLang: tl, requestedTargetLang };
      }

      if (this.inflight.has(cached.cacheKey)) {
        return this.inflight.get(cached.cacheKey);
      }

      const work = (async () => {
        let resultEntry = null;

        if (mode === 'synced' && Array.isArray(rawLines) && rawLines.length > 0) {
          const toTranslate = [];
          for (let i = 0; i < rawLines.length; i++) {
            const txt = String(rawLines[i]?.text || '');
            if (!isNonTranslatableLine(txt)) {
              toTranslate.push({ idx: i, text: txt });
            }
          }
          if (toTranslate.length === 0) {
            throw new Error('В этом треке нет строк для перевода');
          }

          const { translatedEntries, detectedSourceLang } = await this._translateNonEmptyLines(
            toTranslate,
            { targetLang: tl, meta, signal }
          );

          const alignedLines = new Array(rawLines.length).fill('');
          const textToTranslated = new Map();
          for (let k = 0; k < toTranslate.length; k++) {
            alignedLines[toTranslate[k].idx] = translatedEntries[k];
            textToTranslated.set(toTranslate[k].text.trim(), translatedEntries[k]);
          }

          let translatedLrc = '';
          if (lrcText) {
            translatedLrc = String(lrcText)
              .split(/\r?\n/)
              .map((rawLine) => {
                const trimmed = rawLine.trim();
                if (!trimmed || LRC_META_TAG_REGEX.test(trimmed)) return rawLine;
                const tags = [];
                let m;
                TIMESTAMP_REGEX.lastIndex = 0;
                while ((m = TIMESTAMP_REGEX.exec(rawLine)) !== null) tags.push(m[0]);
                const body = rawLine.replace(TIMESTAMP_REGEX, '').trim();
                if (isNonTranslatableLine(body)) return rawLine;
                const mapped = textToTranslated.get(body);
                return mapped ? `${tags.join('')}${mapped}` : rawLine;
              })
              .join('\n');
          }

          resultEntry = {
            cacheKey: cached.cacheKey,
            sourceHash: cached.sourceHash,
            algoVersion: this.algoVersion,
            targetLang: tl,
            detectedSourceLang,
            mode: 'synced',
            translatedLines: alignedLines,
            translatedLrc,
            provider: this.providers[0]?.name || 'custom',
            savedAt: Date.now()
          };
        } else {
          const plainLines = String(plainText || '').split(/\r?\n/);
          const toTranslate = [];
          for (let i = 0; i < plainLines.length; i++) {
            if (!isNonTranslatableLine(plainLines[i])) {
              toTranslate.push({ idx: i, text: plainLines[i].trim() });
            }
          }
          if (toTranslate.length === 0) {
            throw new Error('Текст для перевода отсутствует');
          }

          const { translatedEntries, detectedSourceLang } = await this._translateNonEmptyLines(
            toTranslate,
            { targetLang: tl, meta, signal }
          );

          const translatedPlainLines = plainLines.map((l) => (isNonTranslatableLine(l) ? l : ''));
          for (let k = 0; k < toTranslate.length; k++) {
            translatedPlainLines[toTranslate[k].idx] = translatedEntries[k];
          }

          resultEntry = {
            cacheKey: cached.cacheKey,
            sourceHash: cached.sourceHash,
            algoVersion: this.algoVersion,
            targetLang: tl,
            detectedSourceLang,
            mode: 'plain',
            translatedLines: translatedPlainLines,
            translatedPlainText: translatedPlainLines.join('\n'),
            provider: this.providers[0]?.name || 'custom',
            savedAt: Date.now()
          };
        }

        this._setMemoryCache(cached.cacheKey, resultEntry);
        if (this.storageAdapter && typeof this.storageAdapter.set === 'function') {
          await this.storageAdapter.set(cached.cacheKey, resultEntry).catch(() => {});
        }

        return { ok: true, cached: false, ...resultEntry };
      })().finally(() => {
        this.inflight.delete(cached.cacheKey);
      });

      this.inflight.set(cached.cacheKey, work);
      return work;
    }

    async _fetchGtxRomanizationChunk(lines, { sourceLang = 'auto', signal = null } = {}) {
      if (!Array.isArray(lines) || lines.length === 0) return [];
      const payloadText = lines.map((l) => String(l || '').replace(/\r?\n/g, ' ')).join('\n');
      const sl = sourceLang || 'auto';
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(
        sl
      )}&tl=en&dt=rm&q=${encodeURIComponent(payloadText)}`;

      const controller = new AbortController();
      const timeoutMs = this.providers[0]?.timeoutMs || 10000;
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      const onOuterAbort = () => controller.abort();
      if (signal) {
        if (signal.aborted) {
          clearTimeout(timer);
          throw new Error('Операция отменена');
        }
        signal.addEventListener('abort', onOuterAbort, { once: true });
      }

      try {
        const fetchFn = this.providers[0]?.fetchImpl || ((...args) => fetch(...args));
        const res = await fetchFn(url, { method: 'GET', cache: 'no-store', signal: controller.signal });
        if (!res.ok) {
          throw new Error(`Romanization HTTP ${res.status}`);
        }
        const data = await res.json();
        if (!Array.isArray(data) || !Array.isArray(data[0])) {
          throw new Error('Malformed GTX romanization response');
        }
        const romText = data[0]
          .map((seg) => (Array.isArray(seg) && typeof seg[3] === 'string' ? seg[3] : ''))
          .filter(Boolean)
          .join('');
        const splitLines = romText.split(/\r?\n/);

        if (splitLines.length === lines.length) {
          return splitLines.map((s) => s.trim());
        }
        if (lines.length === 1) {
          return [romText.replace(/\r?\n/g, ' ').trim()];
        }
        const mid = Math.ceil(lines.length / 2);
        const [left, right] = await Promise.all([
          this._fetchGtxRomanizationChunk(lines.slice(0, mid), { sourceLang: sl, signal }),
          this._fetchGtxRomanizationChunk(lines.slice(mid), { sourceLang: sl, signal })
        ]);
        return [...left, ...right];
      } finally {
        clearTimeout(timer);
        if (signal) signal.removeEventListener('abort', onOuterAbort);
      }
    }

    async romanizeLyricsPayload({
      mode = 'synced',
      rawLines = [],
      lrcText = '',
      plainText = '',
      upstreamRomanization = '',
      cacheOnly = false,
      signal = null
    } = {}) {
      const HAS_JP_KR_RE = /[\u3040-\u30FF\uAC00-\uD7AF\u3130-\u318F]/;
      const HAS_ANY_ROMANIZABLE_RE = /[\u3040-\u30FF\uAC00-\uD7AF\u3130-\u318F\u4E00-\u9FFF]/;
      const HAS_KANJI_RE = /[\u4E00-\u9FFF]/;

      const baseLines =
        mode === 'synced' && Array.isArray(rawLines) && rawLines.length > 0
          ? rawLines.map((l) => String(l?.text || ''))
          : String(plainText || '').split(/\r?\n/);

      const upstreamSplit = typeof upstreamRomanization === 'string' && upstreamRomanization.trim()
        ? upstreamRomanization.trim().split(/\r?\n/)
        : [];
      const nonEmptyIndices = [];
      for (let i = 0; i < baseLines.length; i++) {
        if (baseLines[i].trim()) nonEmptyIndices.push(i);
      }

      const prefilled = new Array(baseLines.length).fill('');
      let hasAnyUpstream = false;
      if (mode === 'synced' && Array.isArray(rawLines)) {
        for (let i = 0; i < rawLines.length; i++) {
          const r = String(rawLines[i]?.romanization || '').trim();
          if (r && r.toLowerCase() !== baseLines[i].trim().toLowerCase()) {
            prefilled[i] = r;
            hasAnyUpstream = true;
          }
        }
      }
      if (!hasAnyUpstream && upstreamSplit.length > 0) {
        if (upstreamSplit.length === baseLines.length) {
          for (let i = 0; i < baseLines.length; i++) {
            const r = upstreamSplit[i].trim();
            if (r && r.toLowerCase() !== baseLines[i].trim().toLowerCase()) {
              prefilled[i] = r;
              hasAnyUpstream = true;
            }
          }
        } else if (upstreamSplit.length === nonEmptyIndices.length) {
          for (let k = 0; k < nonEmptyIndices.length; k++) {
            const i = nonEmptyIndices[k];
            const r = upstreamSplit[k].trim();
            if (r && r.toLowerCase() !== baseLines[i].trim().toLowerCase()) {
              prefilled[i] = r;
              hasAnyUpstream = true;
            }
          }
        }
      }

      const combinedText = baseLines.join('\n');
      const isJpOrKrTrack = HAS_JP_KR_RE.test(combinedText);
      const isJapaneseTrack = /[\u3040-\u30FF]/.test(combinedText);
      const isKoreanTrack = /[\uAC00-\uD7AF\u3130-\u318F]/.test(combinedText);
      const slHint = isJapaneseTrack && !isKoreanTrack ? 'ja' : isKoreanTrack && !isJapaneseTrack ? 'ko' : 'auto';

      const sourceHash = this.computeSourceHash({ mode, lrcText, rawLines, plainText });
      const cacheKey = `scLyricsTrCache:rm:${TRANSLATION_ALGO_VERSION}:${sourceHash}:${slHint}`;

      const missingIndices = [];
      for (let i = 0; i < baseLines.length; i++) {
        const line = baseLines[i].trim();
        if (!line) continue;
        const needsRom = isJpOrKrTrack ? HAS_ANY_ROMANIZABLE_RE.test(line) : false;
        if (needsRom && !prefilled[i]) {
          missingIndices.push(i);
        }
      }

      if (hasAnyUpstream && missingIndices.length === 0) {
        return {
          ok: true,
          cached: false,
          fromUpstream: true,
          cacheKey,
          sourceHash,
          slHint,
          romanizedLines: prefilled
        };
      }

      if (!isJpOrKrTrack && !hasAnyUpstream) {
        return {
          ok: true,
          cached: false,
          notApplicable: true,
          cacheKey,
          sourceHash,
          slHint,
          romanizedLines: prefilled
        };
      }

      const memHit = this.memoryCache.has(cacheKey) ? this.memoryCache.get(cacheKey) : null;
      if (memHit) {
        return { ok: true, cached: true, fromCache: 'memory', ...memHit };
      }
      if (this.storageAdapter && typeof this.storageAdapter.get === 'function') {
        const diskHit = await this.storageAdapter.get(cacheKey);
        if (diskHit && Array.isArray(diskHit.romanizedLines)) {
          this._setMemoryCache(cacheKey, diskHit);
          return { ok: true, cached: true, fromCache: 'storage', ...diskHit };
        }
      }

      if (cacheOnly) {
        return { ok: true, cached: false, cacheMiss: true, cacheKey, sourceHash, slHint };
      }

      if (this.inflight.has(cacheKey)) {
        return this.inflight.get(cacheKey);
      }

      const work = (async () => {
        const searchHelper =
          (typeof self !== 'undefined' && self.SoundLyricsSearch) ||
          (typeof globalThis !== 'undefined' && globalThis.SoundLyricsSearch) ||
          (() => {
            try {
              return typeof require === 'function' ? require('./lyrics_search.js') : null;
            } catch {
              return null;
            }
          })();

        const romanizedLines = [...prefilled];
        const uniqueTexts = [];
        const uniqueMap = new Map();
        const idxToUnique = new Map();

        for (const idx of missingIndices) {
          const txt = baseLines[idx].trim();
          if (!HAS_KANJI_RE.test(txt) && !/[\uAC00-\uD7AF]/.test(txt) && searchHelper?.kanaToRomaji) {
            const rom = searchHelper.kanaToRomaji(txt).trim();
            if (rom && rom.toLowerCase() !== txt.toLowerCase()) {
              romanizedLines[idx] = rom;
            }
            continue;
          }
          if (!uniqueMap.has(txt)) {
            uniqueMap.set(txt, uniqueTexts.length);
            uniqueTexts.push(txt);
          }
          idxToUnique.set(idx, uniqueMap.get(txt));
        }

        if (uniqueTexts.length > 0) {
          const batches = [];
          let cur = [];
          let chars = 0;
          for (const t of uniqueTexts) {
            if (cur.length > 0 && (cur.length >= this.maxBatchLines || chars + t.length > this.maxBatchChars)) {
              batches.push(cur);
              cur = [];
              chars = 0;
            }
            cur.push(t);
            chars += t.length + 1;
          }
          if (cur.length > 0) batches.push(cur);

          const outUnique = [];
          let networkFailed = false;
          for (const b of batches) {
            try {
              const res = await this._fetchGtxRomanizationChunk(b, { sourceLang: slHint, signal });
              outUnique.push(...res);
            } catch {
              networkFailed = true;
              break;
            }
          }

          if (networkFailed) {
            outUnique.length = 0;
            for (const txt of uniqueTexts) {
              let rom = txt;
              if (searchHelper?.hangulToRomaja) rom = searchHelper.hangulToRomaja(rom);
              if (searchHelper?.kanaToRomaji) rom = searchHelper.kanaToRomaji(rom);
              outUnique.push(rom !== txt ? rom.trim() : '');
            }
          }

          for (const [idx, uIdx] of idxToUnique.entries()) {
            const rom = String(outUnique[uIdx] || '').trim();
            if (rom && rom.toLowerCase() !== baseLines[idx].trim().toLowerCase()) {
              romanizedLines[idx] = rom;
            }
          }
        }

        const entry = {
          cacheKey,
          sourceHash,
          algoVersion: TRANSLATION_ALGO_VERSION,
          slHint,
          mode,
          romanizedLines,
          savedAt: Date.now()
        };
        this._setMemoryCache(cacheKey, entry);
        if (this.storageAdapter && typeof this.storageAdapter.set === 'function') {
          await this.storageAdapter.set(cacheKey, entry).catch(() => {});
        }
        return { ok: true, cached: false, ...entry };
      })().finally(() => {
        this.inflight.delete(cacheKey);
      });

      this.inflight.set(cacheKey, work);
      return work;
    }
  }

  return {
    TRANSLATION_ALGO_VERSION,
    TranslationService,
    GoogleGtxTranslationProvider,
    MyMemoryTranslationProvider,
    resolveTargetLanguage,
    extractDistinctiveProperNouns,
    protectProperNounsInLines,
    restorePlaceholders,
    cleanTranslatedLine,
    isNonTranslatableLine
  };
});
