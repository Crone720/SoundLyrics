((root, factory) => {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SoundLyricsWordAnnotationService = factory();
  }
})(typeof self !== 'undefined' ? self : this, () => {
  'use strict';

  const CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
  const MEMORY_CACHE_LIMIT = 300;
  const WIKI_UA = 'SoundLyrics-Extension/1.2 (https://github.com/Crone720/SoundLyrics)';

  const POS_RU_MAP = {
    verb: 'Глагол',
    noun: 'Существительное',
    adjective: 'Прилагательное',
    adverb: 'Наречие',
    pronoun: 'Местоимение',
    preposition: 'Предлог',
    conjunction: 'Союз',
    interjection: 'Междометие',
    particle: 'Частица',
    numeral: 'Числительное',
    article: 'Артикль',
    determiner: 'Определитель',
    'proper noun': 'Имя собственное',
    contraction: 'Сокращение',
    phrase: 'Фраза',
    prefix: 'Приставка',
    suffix: 'Суффикс',
    auxiliary: 'Вспом. глагол',
    'auxiliary verb': 'Вспом. глагол'
  };

  const GRAMMAR_REPLACEMENTS = [
    [/\bpast participle\b/gi, 'причастие прош. вр.'],
    [/\bpresent participle and gerund\b/gi, 'причастие наст. вр. / герундий'],
    [/\bpresent participle\b/gi, 'причастие наст. вр.'],
    [/\bgerund\b/gi, 'герундий'],
    [/\bsimple past and past participle\b/gi, 'прош. вр. и причастие прош. вр.'],
    [/\bsimple past\b/gi, 'прошедшее время'],
    [/\bpast tense form\b/gi, 'прошедшее время'],
    [/\bthird-person singular simple present indicative\b/gi, '3-е лицо ед. ч., наст. вр.'],
    [/\bthird-person singular\b/gi, '3-е лицо ед. ч.'],
    [/\bfirst-person singular\b/gi, '1-е лицо ед. ч.'],
    [/\bsecond-person singular\b/gi, '2-е лицо ед. ч.'],
    [/\bplural past indicative\b/gi, 'прошедшее время, мн. ч.'],
    [/\bneuter singular past indicative\b/gi, 'прошедшее время, ср. р.'],
    [/\bfeminine singular past indicative\b/gi, 'прошедшее время, ж. р.'],
    [/\bmasculine singular past indicative\b/gi, 'прошедшее время, м. р.'],
    [/\bpast indicative\b/gi, 'прошедшее время'],
    [/\bpresent indicative\b/gi, 'настоящее время'],
    [/\bfuture indicative\b/gi, 'будущее время'],
    [/\bimperative\b/gi, 'повелительное накл.'],
    [/\binstrumental plural\b/gi, 'творительный падеж, мн. ч.'],
    [/\binstrumental singular\b/gi, 'творительный падеж, ед. ч.'],
    [/\bgenitive plural\b/gi, 'родительный падеж, мн. ч.'],
    [/\bgenitive singular\b/gi, 'родительный падеж, ед. ч.'],
    [/\bdative plural\b/gi, 'дательный падеж, мн. ч.'],
    [/\bdative singular\b/gi, 'дательный падеж, ед. ч.'],
    [/\baccusative plural\b/gi, 'винительный падеж, мн. ч.'],
    [/\baccusative singular\b/gi, 'винительный падеж, ед. ч.'],
    [/\bprepositional plural\b/gi, 'предложный падеж, мн. ч.'],
    [/\bprepositional singular\b/gi, 'предложный падеж, ед. ч.'],
    [/\bnominative plural\b/gi, 'именительный падеж, мн. ч.'],
    [/\bcomparative\b/gi, 'сравнительная степень'],
    [/\bsuperlative\b/gi, 'превосходная степень'],
    [/\bplural\b/gi, 'мн. ч.'],
    [/\bsingular\b/gi, 'ед. ч.'],
    [/\bimperfective\/perfective\b/gi, 'несов./сов. вид'],
    [/\bimperfective\b/gi, 'несов. вид'],
    [/\bperfective\b/gi, 'сов. вид'],
    [/\bcontraction\b/gi, 'сокращение'],
    [/\bdiminutive\b/gi, 'уменьш. форма'],
    [/\binflection\b/gi, 'форма']
  ];

  const RU_WIKI_LABEL_MAP = {
    'разг.': 'разг.',
    'перен.': 'перен.',
    'жарг.': 'жарг.',
    'устар.': 'устар.',
    'книжн.': 'книжн.',
    'прост.': 'прост.',
    'вульг.': 'вульг.',
    'обсц.': 'обсц.',
    'бран.': 'бран.',
    'шутл.': 'шутл.',
    'ирон.': 'ирон.',
    'безл.': 'безл.',
    'поэт.': 'поэт.',
    'муз.': 'муз.',
    'несов.': 'несов.',
    'сов.': 'сов.'
  };

  function stripStressMarks(str) {
    return String(str || '').replace(/[\u0301\u0300]/g, '').trim();
  }

  function decodeHtmlEntities(str) {
    return String(str || '')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;|&apos;/gi, "'")
      .replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(Number(n)))
      .replace(/&#x([0-9a-f]+);/gi, (_m, h) => String.fromCharCode(parseInt(h, 16)));
  }

  function stripHtml(html) {
    return decodeHtmlEntities(String(html || '').replace(/<[^>]+>/g, ' '))
      .replace(/\s+/g, ' ')
      .trim();
  }

  function cleanLookupWord(raw) {
    return String(raw || '')
      .normalize('NFC')
      .replace(/[\r\n\t]+/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')
      .trim()
      .slice(0, 160);
  }

  function detectWordScriptLang(word, trackLangHint = '') {
    const s = String(word || '');
    if (/[\u0400-\u04FF]/.test(s)) return 'ru';
    if (/[\u3040-\u30FF]/.test(s)) return 'ja';
    if (/[\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F]/.test(s)) return 'ko';
    if (/[\u4E00-\u9FFF]/.test(s)) {
      const hint = String(trackLangHint || '').toLowerCase().slice(0, 2);
      return hint === 'zh' ? 'zh' : 'ja';
    }
    const hint = String(trackLangHint || '').toLowerCase().slice(0, 2);
    if (hint && hint !== 'ru' && hint !== 'auto' && /^[a-z]{2}$/.test(hint)) {
      return hint;
    }
    return 'en';
  }

  function translatePosToRu(pos) {
    const key = String(pos || '').trim().toLowerCase();
    return POS_RU_MAP[key] || (pos ? String(pos).trim() : '');
  }

  function translateGrammarToRu(rawPrefix) {
    let out = String(rawPrefix || '').trim();
    if (!out) return '';
    for (const [rx, rep] of GRAMMAR_REPLACEMENTS) {
      out = out.replace(rx, rep);
    }
    out = out
      .replace(/\bform\b/gi, 'форма')
      .replace(/\bof\s*$/i, '')
      .replace(/\s+/g, ' ')
      .replace(/^[,\s:;/-]+|[,\s:;/-]+$/g, '')
      .trim();
    return out;
  }

  function extractFormOfFromHtml(defHtml) {
    const html = String(defHtml || '');

    const linkBlock = html.match(/<span[^>]*form-of-definition-link[^>]*>([\s\S]*?)<\/span>/i);
    let lemmaDisplay = '';
    if (linkBlock) {
      const aMatch = linkBlock[1].match(/<a[^>]*>([\s\S]*?)<\/a>/i);
      lemmaDisplay = stripHtml(aMatch ? aMatch[1] : linkBlock[1]);
    }

    const plain = stripHtml(html);
    if (!lemmaDisplay) {

      const ofMatch = plain.match(
        /\b(?:form|participle|tense|plural|singular|genitive|dative|accusative|instrumental|prepositional|nominative|comparative|superlative|infinitive|imperative|indicative|subjunctive|gerund|diminutive|contraction|inflection|spelling)\b[^.;:]{0,60}\bof\s+([^\s().,;:!?/]+)/i
      );
      if (ofMatch && ofMatch[1]) {
        lemmaDisplay = ofMatch[1].trim();
      }
    }

    if (!lemmaDisplay) return null;
    const cleanLemma = stripStressMarks(lemmaDisplay);
    if (!cleanLemma || cleanLemma.length > 48) return null;

    const ofIdx = plain.toLowerCase().indexOf(' of ');
    const rawPrefix = ofIdx > 0 ? plain.slice(0, ofIdx) : '';
    const grammarNote = translateGrammarToRu(rawPrefix);

    return {
      lemma: cleanLemma,
      lemmaDisplay: lemmaDisplay.trim(),
      grammarNote
    };
  }

  function parseEnWiktionaryPayload(data, word, lang) {
    if (!data || typeof data !== 'object') return null;
    const bucket = data[lang] || (lang === 'en' ? data.en : null) || data.other || Object.values(data)[0];
    if (!Array.isArray(bucket) || bucket.length === 0) return null;

    let bestLemma = '';
    let bestLemmaDisplay = '';
    let bestGrammarNote = '';
    let primaryPos = '';
    const extraLemmas = [];
    const seenLemmas = new Set();
    const senses = [];

    for (const sec of bucket) {
      if (!sec || typeof sec !== 'object') continue;
      const posRu = translatePosToRu(sec.partOfSpeech || '');
      if (!primaryPos && posRu) primaryPos = posRu;

      const defs = Array.isArray(sec.definitions) ? sec.definitions : [];
      const meanings = [];

      for (const d of defs) {
        const html = String(d?.definition || '');
        if (!html) continue;
        const formOf = extractFormOfFromHtml(html);
        if (formOf && formOf.lemma.toLowerCase() !== stripStressMarks(word).toLowerCase()) {
          const lKey = formOf.lemma.toLowerCase();
          if (!bestLemma) {
            bestLemma = formOf.lemma;
            bestLemmaDisplay = formOf.lemmaDisplay;
            bestGrammarNote = formOf.grammarNote;
            if (posRu) primaryPos = posRu;
            seenLemmas.add(lKey);
          } else if (!seenLemmas.has(lKey) && extraLemmas.length < 1) {
            seenLemmas.add(lKey);
            extraLemmas.push({
              lemma: formOf.lemma,
              lemmaDisplay: formOf.lemmaDisplay,
              grammarNote: formOf.grammarNote,
              pos: posRu
            });
          }
          continue;
        }
        const plain = stripHtml(html).replace(/\s*\([^)]*synonym[^)]*\)/gi, '').trim();
        if (!plain || plain.length < 3) continue;
        if (formOf && plain.length < 90) continue;
        if (meanings.length < 3) {
          meanings.push(plain.slice(0, 220));
        }
      }

      if (meanings.length > 0 && senses.length < 3) {
        senses.push({ pos: posRu || 'Значение', meanings });
      }
    }

    return {
      lemma: bestLemma,
      lemmaDisplay: bestLemmaDisplay,
      grammarNote: bestGrammarNote,
      extraLemmas,
      partOfSpeech: primaryPos,
      senses
    };
  }

  function stripBalancedTemplates(text, depthGuard = 0) {
    if (depthGuard > 6) return String(text || '').replace(/\{\{[^}]*\}\}/g, '');
    let out = '';
    let i = 0;
    const len = text.length;
    while (i < len) {
      if (text[i] === '{' && text[i + 1] === '{') {
        let depth = 1;
        let j = i + 2;
        while (j < len && depth > 0) {
          if (text[j] === '{' && text[j + 1] === '{') {
            depth++;
            j += 2;
          } else if (text[j] === '}' && text[j + 1] === '}') {
            depth--;
            j += 2;
          } else {
            j++;
          }
        }
        const inner = text.slice(i + 2, Math.max(i + 2, j - 2));

        const parts = [];
        let cur = '';
        let nest = 0;
        for (let k = 0; k < inner.length; k++) {
          if (inner[k] === '{' && inner[k + 1] === '{') {
            nest++;
            cur += '{{';
            k++;
          } else if (inner[k] === '}' && inner[k + 1] === '}') {
            nest = Math.max(0, nest - 1);
            cur += '}}';
            k++;
          } else if (inner[k] === '|' && nest === 0) {
            parts.push(cur);
            cur = '';
          } else {
            cur += inner[k];
          }
        }
        parts.push(cur);

        const tplName = (parts[0] || '').trim().toLowerCase();
        if (tplName === '-' || tplName === '—' || tplName === 'ndash' || tplName === 'mdash') {
          out += ' — ';
        } else if (tplName === 'итп' || tplName === 'и т. п.') {
          out += 'и т. п.';
        } else if (tplName === 'итд' || tplName === 'и т. д.') {
          out += 'и т. д.';
        } else if (tplName === 'напр.' || tplName === 'например') {
          out += 'напр.';
        } else if (tplName === 'т. е.' || tplName === 'то есть') {
          out += 'т. е.';
        } else if (RU_WIKI_LABEL_MAP[tplName]) {
          out += `(${RU_WIKI_LABEL_MAP[tplName]}) `;
        } else if (tplName === 'помета' && parts[1]) {

          const cleanedTag = stripBalancedTemplates(parts[1], depthGuard + 1)
            .replace(/'''?/g, '')
            .replace(/\s+/g, ' ')
            .trim();
          if (cleanedTag && cleanedTag.length <= 24 && !cleanedTag.includes(';') && !/числит|падеж|мн\.|ед\./i.test(cleanedTag)) {
            out += `(${cleanedTag}) `;
          }
        } else if (tplName === 'выдел' && parts[1]) {
          out += stripBalancedTemplates(parts[1], depthGuard + 1);
        }
        i = j;
      } else {
        out += text[i++];
      }
    }
    return out;
  }

  function cleanRuWikiLine(rawLine) {
    let s = String(rawLine || '').replace(/^#+\s*/, '');
    s = s.replace(/<!--[\s\S]*?-->/g, '');
    s = s.replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '');
    s = s.replace(/<[^>]+>/g, '');
    s = stripBalancedTemplates(s);

    s = s.replace(/\{\{|\}\}/g, '');

    s = s.replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, '$2');
    s = s.replace(/\[\[([^\]]+)\]\]/g, '$1');
    s = s.replace(/'''?/g, '');

    s = s.replace(/\s*\|\|\s*,?\s*/g, '; ');

    s = s.replace(/^[\s:;,\-—]+/, '');
    s = s.replace(/\s+([,.;:!?])/g, '$1');
    s = s.replace(/\(\s*\)/g, '');
    s = s.replace(/\s{2,}/g, ' ').trim();
    return s;
  }

  function parseRuWiktionaryWikitext(wikitext, fallbackTitle = '') {
    const wt = String(wikitext || '');
    if (!wt) return null;

    let section = wt;
    const ruStart = wt.search(/^=\s*Русский\s*=/m);
    if (ruStart >= 0) {
      const rest = wt.slice(ruStart + 10);
      const nextLang = rest.search(/^=\s*[^=\n]+?\s*=\s*$/m);
      section = nextLang >= 0 ? rest.slice(0, nextLang) : rest;
    }

    let stressedHeadword = '';
    const syllMatch = section.match(/\{\{по-слогам\|([^}]+)\}\}/i);
    if (syllMatch) {
      const joined = syllMatch[1].replace(/[|.\s·]+/g, '').trim();
      if (joined && /[\u0301]/.test(joined)) stressedHeadword = joined;
    }
    if (!stressedHeadword && fallbackTitle) {
      const boldMatch = section.match(/'''([^\n']{2,50})'''/);
      if (boldMatch && stripStressMarks(boldMatch[1]).toLowerCase() === fallbackTitle.toLowerCase()) {
        stressedHeadword = boldMatch[1].trim();
      }
    }

    const meanings = [];
    const defHeaderRx = /={3,4}\s*Значение\s*={3,4}/g;
    let m;
    while ((m = defHeaderRx.exec(section)) !== null && meanings.length < 4) {
      const after = section.slice(m.index + m[0].length);
      const nextHeader = after.search(/\n={2,4}\s*[^=\n]+?\s*={2,4}/);
      const block = nextHeader >= 0 ? after.slice(0, nextHeader) : after;
      for (const line of block.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!/^#\s+/.test(trimmed)) continue;
        const cleaned = cleanRuWikiLine(trimmed);
        if (cleaned.length >= 4 && !/^отсутствует/i.test(cleaned)) {
          meanings.push(cleaned.slice(0, 240));
          if (meanings.length >= 4) break;
        }
      }
    }

    let partOfSpeech = '';
    if (/\{\{гл\s+ru/i.test(section) || /Глагол/i.test(section.slice(0, 600))) partOfSpeech = 'Глагол';
    else if (/\{\{сущ\s+ru/i.test(section) || /Существительное/i.test(section.slice(0, 600))) partOfSpeech = 'Существительное';
    else if (/\{\{прил\s+ru/i.test(section) || /Прилагательное/i.test(section.slice(0, 600))) partOfSpeech = 'Прилагательное';
    else if (/\{\{нар\s+ru/i.test(section) || /Наречие/i.test(section.slice(0, 600))) partOfSpeech = 'Наречие';

    return {
      stressedHeadword,
      partOfSpeech,
      meanings
    };
  }

  class WordAnnotationService {
    constructor({ fetchImpl = null, storageAdapter = null, timeoutMs = 7000 } = {}) {
      this.fetchImpl = fetchImpl || ((...args) => fetch(...args));
      this.storageAdapter = storageAdapter;
      this.timeoutMs = timeoutMs;
      this.memoryCache = new Map();
      this.inflight = new Map();
    }

    _setMemoryCache(key, value) {
      if (this.memoryCache.has(key)) this.memoryCache.delete(key);
      else if (this.memoryCache.size >= MEMORY_CACHE_LIMIT) {
        const oldest = this.memoryCache.keys().next().value;
        this.memoryCache.delete(oldest);
      }
      this.memoryCache.set(key, value);
    }

    async _fetchJson(url, headers = {}) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.timeoutMs);
      try {
        const res = await this.fetchImpl(url, {
          headers: { Accept: 'application/json', ...headers },
          signal: controller.signal
        });
        if (!res.ok) return null;
        return await res.json();
      } catch {
        return null;
      } finally {
        clearTimeout(timer);
      }
    }

    async _lookupEnWiktionary(word, lang) {
      const normalized = String(word || '').trim().replace(/\s+/g, '_');
      const candidates = [normalized];
      const lower = normalized.toLowerCase();
      if (lower !== normalized) candidates.push(lower);

      for (const w of candidates) {
        const data = await this._fetchJson(
          `https://en.wiktionary.org/api/rest_v1/page/definition/${encodeURIComponent(w)}`,
          { 'User-Agent': WIKI_UA }
        );
        const parsed = parseEnWiktionaryPayload(data, word, lang);
        if (parsed) return parsed;
      }
      return null;
    }

    async _lookupRuWiktionary(wordOrLemma) {
      const clean = stripStressMarks(wordOrLemma).toLowerCase().replace(/\s+/g, '_');
      if (!clean) return null;
      const url =
        `https://ru.wiktionary.org/w/api.php?action=parse&page=${encodeURIComponent(clean)}` +
        `&prop=wikitext&redirects=1&format=json&origin=*`;
      const data = await this._fetchJson(url, { 'User-Agent': WIKI_UA });
      const wt = data?.parse?.wikitext?.['*'];
      if (!wt) return null;
      const parsed = parseRuWiktionaryWikitext(wt, data?.parse?.title || clean);
      if (!parsed) return null;
      return {
        resolvedTitle: data?.parse?.title || clean,
        ...parsed
      };
    }

    async _lookupGoogleDict(word, sl, tl = 'ru') {
      const clean = String(word || '').trim();
      if (!clean || sl === tl) return null;
      const url =
        `https://translate.googleapis.com/translate_a/single?client=gtx` +
        `&sl=${encodeURIComponent(sl)}&tl=${encodeURIComponent(tl)}` +
        `&dt=t&dt=bd&dt=md&dt=rm&q=${encodeURIComponent(clean)}`;
      const data = await this._fetchJson(url);
      if (!Array.isArray(data)) return null;

      const translation = Array.isArray(data[0])
        ? data[0].map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : '')).join('').trim()
        : '';

      let translit = '';
      if (Array.isArray(data[0])) {
        const last = data[0][data[0].length - 1];
        if (Array.isArray(last) && typeof last[3] === 'string' && last[3].trim()) {
          translit = last[3].trim();
        }
      }

      const senses = [];
      if (Array.isArray(data[1])) {
        for (const group of data[1].slice(0, 3)) {
          if (!Array.isArray(group)) continue;
          const posRu = translatePosToRu(group[0] || '');
          const terms = Array.isArray(group[1]) ? group[1].filter(Boolean).slice(0, 5) : [];
          if (terms.length > 0) {
            senses.push({ pos: posRu || 'Значение', meanings: [terms.join(', ')] });
          }
        }
      }

      let detectedLemma = '';
      let detectedGrammar = '';
      if (Array.isArray(data[12])) {
        for (const defGroup of data[12]) {
          const firstDef = defGroup?.[1]?.[0]?.[0];
          if (typeof firstDef === 'string') {
            const form = extractFormOfFromHtml(firstDef);
            if (form && form.lemma.toLowerCase() !== clean.toLowerCase()) {
              detectedLemma = form.lemma;
              detectedGrammar = form.grammarNote;
              break;
            }
          }
        }
      }

      return {
        translation,
        translit,
        senses,
        detectedLemma,
        detectedGrammar,
        detectedLang: typeof data[2] === 'string' ? data[2] : sl
      };
    }

    async _lookupFreeDictEn(wordOrLemma) {
      const clean = String(wordOrLemma || '').trim().toLowerCase();
      if (!clean || !/^[a-z'-]+$/.test(clean)) return null;
      const data = await this._fetchJson(
        `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(clean)}`
      );
      if (!Array.isArray(data) || !data[0]) return null;
      const entry = data[0];
      let phonetic = String(entry.phonetic || '').trim();
      let audioUrl = '';
      if (Array.isArray(entry.phonetics)) {
        for (const p of entry.phonetics) {
          if (!phonetic && p?.text) phonetic = String(p.text).trim();
          if (!audioUrl && p?.audio && /^https?:\/\//i.test(p.audio)) audioUrl = String(p.audio).trim();
        }
      }
      return { phonetic, audioUrl };
    }

    async lookupWord({ word = '', trackLangHint = '', uiLang = 'ru' } = {}) {
      const cleanWord = cleanLookupWord(word);
      if (!cleanWord) {
        return { ok: false, error: 'Пустое слово' };
      }

      const lang = detectWordScriptLang(cleanWord, trackLangHint);
      const targetLang = uiLang === 'en' ? 'en' : 'ru';
      const cacheKey = `v2:${lang}:${targetLang}:${cleanWord.toLowerCase()}`;

      if (this.memoryCache.has(cacheKey)) {
        return { ...this.memoryCache.get(cacheKey), cached: true };
      }

      if (this.storageAdapter && typeof this.storageAdapter.get === 'function') {
        try {
          const disk = await this.storageAdapter.get(cacheKey);
          if (disk && disk.ok && Date.now() - (disk.savedAt || 0) < CACHE_TTL_MS) {
            this._setMemoryCache(cacheKey, disk);
            return { ...disk, cached: true };
          }
        } catch {
        }
      }

      if (this.inflight.has(cacheKey)) {
        return this.inflight.get(cacheKey);
      }

      const promise = this._performLookup({ cleanWord, lang, targetLang, cacheKey })
        .finally(() => this.inflight.delete(cacheKey));

      this.inflight.set(cacheKey, promise);
      return promise;
    }

    async _performLookup({ cleanWord, lang, targetLang, cacheKey }) {
      const isPhrase = /\s/.test(cleanWord);
      const sources = [];
      let lemma = cleanWord.toLowerCase();
      let lemmaDisplay = cleanWord;
      let grammarNote = '';
      let partOfSpeech = isPhrase ? 'Фраза' : '';
      let translation = '';
      let phonetic = '';
      let audioUrl = '';
      let senses = [];

      if (isPhrase) {
        const wordCount = cleanWord.split(/\s+/).filter(Boolean).length;
        const shouldCheckWiki = wordCount <= 4;
        const [enw, ruw, gtx] = await Promise.all([
          shouldCheckWiki ? this._lookupEnWiktionary(cleanWord, lang) : Promise.resolve(null),
          shouldCheckWiki && lang === 'ru' ? this._lookupRuWiktionary(cleanWord) : Promise.resolve(null),
          lang === 'ru'
            ? this._lookupGoogleDict(cleanWord, 'ru', 'en')
            : this._lookupGoogleDict(cleanWord, lang === 'en' ? 'en' : 'auto', targetLang)
        ]);

        if (enw) sources.push('Wiktionary');
        if (ruw?.meanings?.length) sources.push('Викисловарь');
        if (gtx?.translation) sources.push('Google Translate');

        if (ruw?.meanings?.length) {
          senses.push({ pos: 'Значение фразы', meanings: ruw.meanings.slice(0, 3) });
        }
        if (enw?.senses?.length && senses.length === 0) {
          senses.push(...enw.senses.slice(0, 2));
        }
        if (gtx?.senses?.length) {
          for (const g of gtx.senses.slice(0, 2)) {
            senses.push(g);
          }
        }

        if (gtx?.translation && gtx.translation.toLowerCase() !== cleanWord.toLowerCase()) {
          translation = gtx.translation;
        }
        if (gtx?.translit) phonetic = gtx.translit;
        if (enw?.partOfSpeech) partOfSpeech = enw.partOfSpeech;

        const hasPhraseData = Boolean(translation || senses.length > 0);
        if (!hasPhraseData) {
          return {
            ok: false,
            word: cleanWord,
            isPhrase: true,
            lang,
            error: 'Не удалось найти значение или перевод для выбранной фразы'
          };
        }

        const phraseResult = {
          ok: true,
          word: cleanWord,
          isPhrase: true,
          lemma: cleanWord.toLowerCase(),
          lemmaDisplay: '',
          isInflected: false,
          lang,
          partOfSpeech: partOfSpeech || 'Фраза',
          grammarNote: '',
          phonetic,
          audioUrl: '',
          translation,
          senses,
          source: sources.join(' · ') || 'Переводчик',
          savedAt: Date.now()
        };

        this._setMemoryCache(cacheKey, phraseResult);
        if (this.storageAdapter && typeof this.storageAdapter.set === 'function') {
          try {
            await this.storageAdapter.set(cacheKey, phraseResult);
          } catch {
          }
        }
        return { ...phraseResult, cached: false };
      }

      if (lang === 'ru') {

        const [enw, ruwDirect] = await Promise.all([
          this._lookupEnWiktionary(cleanWord, 'ru'),
          this._lookupRuWiktionary(cleanWord)
        ]);

        if (enw) sources.push('Wiktionary');
        if (enw?.lemma) {
          lemma = enw.lemma;
          lemmaDisplay = enw.lemmaDisplay || enw.lemma;
          grammarNote = enw.grammarNote || '';
        }
        if (enw?.partOfSpeech) partOfSpeech = enw.partOfSpeech;

        let ruwFinal = ruwDirect;
        if (ruwDirect?.resolvedTitle && ruwDirect.resolvedTitle.toLowerCase() !== cleanWord.toLowerCase() && !enw?.lemma) {
          lemma = ruwDirect.resolvedTitle;
          lemmaDisplay = ruwDirect.stressedHeadword || ruwDirect.resolvedTitle;
        }

        if (
          lemma.toLowerCase() !== cleanWord.toLowerCase() &&
          (!ruwFinal || !ruwFinal.meanings || ruwFinal.meanings.length === 0)
        ) {
          const ruwLemma = await this._lookupRuWiktionary(lemma);
          if (ruwLemma) ruwFinal = ruwLemma;
        }

        if (ruwFinal) {
          if (!sources.includes('Викисловарь')) sources.push('Викисловарь');
          if (ruwFinal.stressedHeadword) lemmaDisplay = ruwFinal.stressedHeadword;
          if (!partOfSpeech && ruwFinal.partOfSpeech) partOfSpeech = ruwFinal.partOfSpeech;
          if (ruwFinal.meanings && ruwFinal.meanings.length > 0) {
            senses.push({ pos: lemmaDisplay || partOfSpeech || 'Значение', meanings: ruwFinal.meanings.slice(0, 3) });
          }
        }

        const extraRu = enw?.extraLemmas?.[0];
        if (extraRu && extraRu.lemma && extraRu.lemma.toLowerCase() !== lemma.toLowerCase()) {
          const ruwExtra = await this._lookupRuWiktionary(extraRu.lemma);
          if (ruwExtra?.meanings?.length) {
            const extraTitle = ruwExtra.stressedHeadword || extraRu.lemmaDisplay || extraRu.lemma;
            if (lemmaDisplay && !lemmaDisplay.includes(extraTitle)) {
              lemmaDisplay = `${lemmaDisplay} / ${extraTitle}`;
            }
            senses.push({ pos: extraTitle, meanings: ruwExtra.meanings.slice(0, 2) });
          }
        }

        if (senses.length === 0 && enw?.senses?.length) {
          senses = enw.senses;
        }
        if (senses.length === 0) {
          const gtxEn = await this._lookupGoogleDict(lemma || cleanWord, 'ru', 'en');
          if (gtxEn?.translation && gtxEn.translation.toLowerCase() !== cleanWord.toLowerCase()) {
            translation = gtxEn.translation;
            sources.push('Google Dict');
          }
        }
      } else {

        const [enw, gtxWord, freeDictWord] = await Promise.all([
          this._lookupEnWiktionary(cleanWord, lang),
          this._lookupGoogleDict(cleanWord, lang === 'en' ? 'en' : 'auto', targetLang),
          lang === 'en' ? this._lookupFreeDictEn(cleanWord) : Promise.resolve(null)
        ]);

        if (enw) sources.push('Wiktionary');
        if (gtxWord) sources.push('Google Dict');

        if (enw?.lemma) {
          lemma = enw.lemma;
          lemmaDisplay = enw.lemmaDisplay || enw.lemma;
          grammarNote = enw.grammarNote || '';
        } else if (gtxWord?.detectedLemma) {
          lemma = gtxWord.detectedLemma;
          lemmaDisplay = gtxWord.detectedLemma;
          grammarNote = gtxWord.detectedGrammar || '';
        }

        partOfSpeech = enw?.partOfSpeech || gtxWord?.senses?.[0]?.pos || '';
        translation = gtxWord?.translation || '';
        phonetic = freeDictWord?.phonetic || gtxWord?.translit || '';
        audioUrl = freeDictWord?.audioUrl || '';

        const lemmaChanged = lemma.toLowerCase() !== cleanWord.toLowerCase();
        let gtxLemma = null;
        let freeDictLemma = null;
        if (lemmaChanged) {
          [gtxLemma, freeDictLemma] = await Promise.all([
            this._lookupGoogleDict(lemma, lang === 'en' ? 'en' : 'auto', targetLang),
            lang === 'en' && !phonetic ? this._lookupFreeDictEn(lemma) : Promise.resolve(null)
          ]);
        }

        if (!phonetic && freeDictLemma?.phonetic) phonetic = freeDictLemma.phonetic;
        if (!audioUrl && freeDictLemma?.audioUrl) audioUrl = freeDictLemma.audioUrl;

        const mergedByPos = new Map();
        const addSenses = (list) => {
          if (!Array.isArray(list)) return;
          for (const item of list) {
            if (!item || !Array.isArray(item.meanings) || item.meanings.length === 0) continue;
            const key = item.pos || 'Значение';
            if (!mergedByPos.has(key)) mergedByPos.set(key, []);
            const arr = mergedByPos.get(key);
            for (const m of item.meanings) {
              if (m && !arr.includes(m) && arr.length < 3) arr.push(m);
            }
          }
        };

        if (gtxLemma?.senses?.length) addSenses(gtxLemma.senses);
        if (gtxWord?.senses?.length) addSenses(gtxWord.senses);
        if (mergedByPos.size === 0 && enw?.senses?.length) addSenses(enw.senses);

        senses = [...mergedByPos.entries()].slice(0, 3).map(([pos, meanings]) => ({ pos, meanings }));

        if (gtxLemma?.translation && translation && gtxLemma.translation.toLowerCase() !== translation.toLowerCase()) {
          translation = `${translation} (${lemmaDisplay}: ${gtxLemma.translation})`;
        } else if (!translation && gtxLemma?.translation) {
          translation = gtxLemma.translation;
        }
      }

      const hasUsefulData = Boolean(
        senses.length > 0 ||
        (translation && translation.toLowerCase() !== cleanWord.toLowerCase()) ||
        lemma.toLowerCase() !== cleanWord.toLowerCase()
      );

      if (!hasUsefulData) {
        return {
          ok: false,
          word: cleanWord,
          lang,
          error: 'Не удалось найти словарную статью для этого слова'
        };
      }

      const result = {
        ok: true,
        word: cleanWord,
        lemma,
        lemmaDisplay: lemmaDisplay || lemma,
        isInflected: stripStressMarks(lemma).toLowerCase() !== stripStressMarks(cleanWord).toLowerCase(),
        lang,
        partOfSpeech,
        grammarNote,
        phonetic,
        audioUrl,
        translation,
        senses,
        source: sources.join(' · ') || 'Словарь',
        savedAt: Date.now()
      };

      this._setMemoryCache(cacheKey, result);
      if (this.storageAdapter && typeof this.storageAdapter.set === 'function') {
        try {
          await this.storageAdapter.set(cacheKey, result);
        } catch {
        }
      }
      return { ...result, cached: false };
    }
  }

  return {
    WordAnnotationService,
    cleanLookupWord,
    detectWordScriptLang,
    stripStressMarks,
    extractFormOfFromHtml,
    parseEnWiktionaryPayload,
    parseRuWiktionaryWikitext,
    cleanRuWikiLine
  };
});
