
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SoundLyricsSearch = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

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
    さ: 'sa', し: 'shi', す: 'su', せ: 'se', со: 'so', そ: 'so',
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

  function katakanaToHiragana(str) {
    return (str || '').replace(/[\u30A1-\u30F6]/g, (ch) =>
      String.fromCharCode(ch.charCodeAt(0) - 0x60)
    );
  }

  function kanaToRomaji(str) {
    const hira = katakanaToHiragana(str);
    let out = '';
    for (let i = 0; i < hira.length; i++) {
      const ch = hira[i];
      if (ch === 'っ') {
        const nextRomaji = KANA_DIGRAPHS[hira.slice(i + 1, i + 3)] || KANA_MONO[hira[i + 1]] || '';
        if (nextRomaji) out += nextRomaji[0];
        continue;
      }
      if (ch === 'ー') {
        const last = out[out.length - 1];
        if (last && /[aeiou]/.test(last)) out += last;
        continue;
      }
      const pair = hira.slice(i, i + 2);
      if (KANA_DIGRAPHS[pair]) {
        out += KANA_DIGRAPHS[pair];
        i++;
        continue;
      }
      if (KANA_MONO[ch]) {
        out += KANA_MONO[ch];
        continue;
      }
      out += ch;
    }
    return out;
  }

  const HANGUL_INITIALS = [
    'g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'
  ];
  const HANGUL_MEDIALS = [
    'a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'
  ];
  const HANGUL_FINALS = [
    '', 'k', 'k', 'k', 'n', 'n', 'n', 't', 'l', 'l', 'l', 'l', 'l', 'l', 'l', 'l', 'm', 'p', 'p', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 't'
  ];
  const HANGUL_LIAISON = [
    '', 'g', 'kk', 'ks', 'n', 'nj', 'nh', 'd', 'r', 'lg', 'lm', 'lb', 'ls', 'lt', 'lp', 'lh', 'm', 'b', 'bs', 's', 'ss', 'ng', 'j', 'ch', 'k', 't', 'p', 'h'
  ];

  function hangulToRomaja(str) {
    const src = String(str || '');
    let out = '';
    for (let i = 0; i < src.length; i++) {
      const code = src.charCodeAt(i);
      if (code < 0xAC00 || code > 0xD7A3) {
        out += src[i];
        continue;
      }
      const idx = code - 0xAC00;
      const L = Math.floor(idx / 588);
      const V = Math.floor((idx % 588) / 28);
      const T = idx % 28;

      const nextCode = i + 1 < src.length ? src.charCodeAt(i + 1) : 0;
      const nextHasNullInitial =
        nextCode >= 0xAC00 && nextCode <= 0xD7A3 && Math.floor((nextCode - 0xAC00) / 588) === 11;

      const finalSound = T > 0 && nextHasNullInitial && T !== 21
        ? HANGUL_LIAISON[T]
        : HANGUL_FINALS[T];

      out += HANGUL_INITIALS[L] + HANGUL_MEDIALS[V] + finalSound;
    }
    return out;
  }

  function hasJapaneseOrKoreanScript(text) {
    const s = String(text || '');
    const hasKana = /[\u3040-\u30FF]/.test(s);
    const hasHangul = /[\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F]/.test(s);
    const hasCjk = /[\u4E00-\u9FFF]/.test(s);
    return {
      hasKana,
      hasHangul,
      hasCjk,
      isJpOrKr: hasKana || hasHangul
    };
  }

  function cyrillicToLatin(str) {
    let out = '';
    for (const ch of (str || '').toLowerCase()) {
      out += CYR_TO_LAT[ch] !== undefined ? CYR_TO_LAT[ch] : ch;
    }
    return out;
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
    const base = katakanaToHiragana(normalizeUnicode(str));
    const hasCyr = /[\u0400-\u04FF]/.test(base);
    const hasKana = /[\u3040-\u309F]/.test(base);
    let res = base;
    if (hasCyr) res = cyrillicToLatin(res);
    if (hasKana) res = kanaToRomaji(res);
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

  function hasNonLatinScript(str) {
    return /[\u0400-\u04FF\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF]/.test(str || '');
  }

const TECHNICAL_BRACKET_WORDS = new RegExp(
    '\\b(?:' +
      'official(?:\\s+(?:audio|video|music\\s+video|lyric(?:s)?\\s*(?:video)?|visualizer))?|' +
      'music\\s+video|lyric(?:s)?\\s*video|lyrics?|audio|video|visualizer|' +
      'remastered(?:\\s+\\d{4})?|remaster(?:ed)?|hd|hq|4k|8d|' +
      'explicit|clean|premiere|out\\s+now|exclusive|' +
      'free\\s+download|download|bass\\s+boosted|muffled|low\\s+quality|' +
      'slowed(?:\\s*(?:&|\\+|and)?\\s*reverb)?|reverb|sped\\s*up|speed\\s*up|' +
      'nightcore|daycore|pitched|tiktok(?:\\s+version)?|chopped|screwed|' +
      'prod\\.?\\s*by|produced\\s+by|only\\s+the\\s+best\\s+part' +
    ')\\b',
    'i'
  );

  const VERSION_KEYWORDS = [
    'remix', 'acoustic', 'live', 'vip', 'demo', 'unplugged',
    'instrumental', 'karaoke', 'radio edit', 'extended', 'orchestral',
    'piano', 'cover', 'pt 2', 'part 2', 'ver', 'version'
  ];

  const FEAT_SPLIT_REGEX = /\s*(?:,|&|\/|\+|\band\b|\bи\b|\bx\b|\bvs\.?\b)\s*/i;

  function splitArtistTokens(raw) {
    if (!raw) return [];
    return raw
      .split(FEAT_SPLIT_REGEX)
      .map((s) =>
        s
          .replace(/\s*-\s*Topic$/i, '')
          .replace(/\s*\b(?:Official|VEVO|Records|Music|Archive|Archives)\b\s*$/i, '')
          .replace(/\s{2,}/g, ' ')
          .trim()
      )
      .filter(Boolean);
  }

  function dedupeDisplayList(list) {
    const out = [];
    const seen = new Set();
    for (const item of list) {
      const key = normalizeUnicode(item);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      out.push(item);
    }
    return out;
  }

  function normalizeArtistName(rawArtist) {
    if (!rawArtist) {
      return { display: '', primary: '', allArtists: [] };
    }
    const cleanedDisplay = String(rawArtist)
      .replace(/\s*-\s*Topic$/i, '')
      .replace(/\s*\b(?:Official|VEVO|Records|Music|Archive|Archives)\b\s*$/i, '')
      .replace(/\s{2,}/g, ' ')
      .trim();

    const featInArtist = cleanedDisplay.match(/^(.+?)\s+(?:feat\.?|ft\.?|featuring|with)\s+(.+)$/i);
    if (featInArtist) {
      const primary = splitArtistTokens(featInArtist[1])[0] || featInArtist[1].trim();
      const extras = splitArtistTokens(featInArtist[2]);
      return {
        display: cleanedDisplay,
        primary,
        allArtists: dedupeDisplayList([primary, ...extras])
      };
    }

    const parts = splitArtistTokens(cleanedDisplay);
    return {
      display: cleanedDisplay,
      primary: parts[0] || cleanedDisplay,
      allArtists: dedupeDisplayList(parts)
    };
  }

  function extractVersionTokens(str) {
    const norm = normalizeUnicode(str);
    const found = [];
    for (const kw of VERSION_KEYWORDS) {
      const re = new RegExp(`\\b${kw.replace(/\s+/g, '\\s+')}\\b`, 'i');
      if (re.test(norm)) found.push(kw);
    }
    return found;
  }

  function parseTrackMetadata(rawArtist = '', rawTitle = '', publisherArtist = '') {
    let workingTitle = String(rawTitle || '').replace(/\s{2,}/g, ' ').trim();
    const artistNorm = normalizeArtistName(rawArtist);
    let primaryArtist = artistNorm.primary;
    const featArtists = [...artistNorm.allArtists.slice(1)];

    const isSpeedModified = /\b(?:slowed|reverb|sped\s*up|speed\s*up|nightcore|daycore|fast(?:er)?\s*ver|slow\s*ver)\b/i.test(workingTitle);

    const bracketRegex = /\s*([(\[{])([^)\]}]+)([)\]}])/g;
    const keptSemanticBrackets = [];
    workingTitle = workingTitle.replace(bracketRegex, (full, _open, inner, _close) => {
      const innerTrim = inner.trim();

      const featMatch = innerTrim.match(/^(?:feat\.?|ft\.?|featuring|with)\s+(.+)$/i);
      if (featMatch) {
        for (const a of splitArtistTokens(featMatch[1])) featArtists.push(a);
        return ' ';
      }

      if (/^(?:prod\.?(?:\s*by)?|produced\s+by)\b/i.test(innerTrim)) {
        return ' ';
      }

      const hasVersionMeaning = /\b(?:remix|acoustic|live|vip|demo|unplugged|instrumental|karaoke|radio\s*edit|extended|orchestral|piano|cover|pt\.?\s*\d+|part\s*\d+)\b/i.test(innerTrim);
      if (hasVersionMeaning && !TECHNICAL_BRACKET_WORDS.test(innerTrim)) {
        keptSemanticBrackets.push(innerTrim);
        return ' ';
      }

      if (TECHNICAL_BRACKET_WORDS.test(innerTrim)) {
        return ' ';
      }

      keptSemanticBrackets.push(innerTrim);
      return ' ';
    });

    workingTitle = workingTitle.replace(
      /(?:\s+[-–—/|;]+\s*)(?:slowed(?:\s*(?:&|\+|and)\s*reverb)?|sped\s*up|speed\s*up|nightcore|daycore|reverb|remaster(?:ed)?(?:\s*\d{4})?|official\s*(?:audio|video|lyrics?)|free\s*download|only\s*the\s*best\s*part).*$/i,
      ''
    );

    workingTitle = workingTitle.replace(
      /\s+(?:feat\.?|ft\.?|featuring|with)\s+([^-–—()[\]]+?)(?=\s+[-–—]|\s*$)/gi,
      (_m, names) => {
        for (const a of splitArtistTokens(names)) featArtists.push(a);
        return ' ';
      }
    );
    workingTitle = workingTitle.replace(
      /\s+\*?\s*(?:prod\.?(?:\s*by)?|produced\s+by)\s+[^-–—()[\]]+/gi,
      ' '
    );

    workingTitle = workingTitle.replace(
      /\s+(?:slowed(?:\s*(?:&|\+|and)?\s*reverb)?|sped\s*up|speed\s*up|nightcore|daycore)\s*$/gi,
      ''
    );

    if (keptSemanticBrackets.length > 0) {
      workingTitle = `${workingTitle.trim()} (${keptSemanticBrackets.join(' ')})`.trim();
    }

    workingTitle = workingTitle.replace(/^[\s\-–—/|;:]+|[\s\-–—/|;:]+$/g, '').replace(/\s{2,}/g, ' ').trim();

    const dashSplit = workingTitle.match(/^(.+?)\s+[-–—;]\s+(.+)$/);
    if (dashSplit) {
      const left = normalizeArtistName(dashSplit[1]);
      const right = dashSplit[2].trim();
      const normPub = normalizeUnicode(publisherArtist);
      const normLeft = normalizeUnicode(left.primary);
      const normRawArt = normalizeUnicode(primaryArtist);

      if (
        (normPub && normLeft && (normPub.includes(normLeft) || normLeft.includes(normPub))) ||
        (normLeft && right.length >= 2 && (!normRawArt || normRawArt === normLeft || !normRawArt.includes(normLeft)))
      ) {
        if (normRawArt && normalizeUnicode(right) === normRawArt && normLeft !== normRawArt) {
          workingTitle = dashSplit[1].trim();
        } else {
          if (left.primary) primaryArtist = left.primary;
          for (const extra of left.allArtists.slice(1)) featArtists.push(extra);
          workingTitle = right;
        }
      }
    }

    const cleanPub = normalizeArtistName(publisherArtist).primary;
    if (cleanPub && (!primaryArtist || (isSpeedModified && normalizeUnicode(primaryArtist) !== normalizeUnicode(cleanPub)))) {
      if (!dashSplit && isSpeedModified) {
        primaryArtist = cleanPub;
      }
    }

    const mainTitleNoParens = workingTitle.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s{2,}/g, ' ').trim();
    const versionTokens = extractVersionTokens(workingTitle);

    return {
      rawTitle: String(rawTitle || '').trim(),
      rawArtist: String(rawArtist || '').trim(),
      displayArtist: artistNorm.display || primaryArtist,
      primaryArtist,
      publisherArtist: cleanPub,
      featArtists: dedupeDisplayList(featArtists).filter(
        (a) => normalizeUnicode(a) !== normalizeUnicode(primaryArtist)
      ),
      mainTitle: mainTitleNoParens || workingTitle,
      fullCleanTitle: workingTitle,
      versionTokens,
      isSpeedModified
    };
  }

function generateSearchQueries(meta) {
    const queries = [];
    const seen = new Set();

    const pushQ = (q, stageName) => {
      const cleaned = String(q || '').replace(/\s{2,}/g, ' ').trim();
      const key = cleaned.toLowerCase();
      if (!cleaned || seen.has(key)) return;
      seen.add(key);
      queries.push({ query: cleaned, stage: stageName });
    };

    const artist = meta.primaryArtist || '';
    const title = meta.mainTitle || '';
    const pub = meta.publisherArtist || '';
    const feats = meta.featArtists || [];

    if (artist && title) {
      pushQ(`${artist} ${title}`, 'artist+title');
      if (meta.fullCleanTitle && meta.fullCleanTitle !== title) {
        pushQ(`${artist} ${meta.fullCleanTitle}`, 'artist+full_title');
      }
    }

    if (artist && title) {
      pushQ(`${title} ${artist}`, 'title+artist');
    }

    if (pub && normalizeUnicode(pub) !== normalizeUnicode(artist) && title) {
      pushQ(`${pub} ${title}`, 'publisher+title');
    }

    if (artist) {
      pushQ(artist, 'artist_only');
    }

    if (title) {
      pushQ(title, 'title_only');
    }

    if (artist && title && feats.length > 0) {
      pushQ(`${artist} ${title} ${feats.join(' ')}`, 'artist+title+feat');
    }

    if (hasNonLatinScript(title) || hasNonLatinScript(artist)) {
      const latTitle = hasNonLatinScript(title) ? toScriptNormalizedLatin(title) : title;
      const latArtist = hasNonLatinScript(artist) ? toScriptNormalizedLatin(artist) : artist;
      if (latArtist && latTitle) pushQ(`${latArtist} ${latTitle}`, 'translit');
      if (latTitle) pushQ(latTitle, 'translit_title');
    }

    return queries;
  }

function levenshteinSimilarity(a, b) {
    if (!a && !b) return 1;
    if (!a || !b) return 0;
    if (a === b) return 1;
    const lenA = a.length;
    const lenB = b.length;
    if (Math.max(lenA, lenB) > 120) {
      return diceSimilarity(a, b);
    }
    const prev = new Array(lenB + 1);
    const cur = new Array(lenB + 1);
    for (let j = 0; j <= lenB; j++) prev[j] = j;

    for (let i = 1; i <= lenA; i++) {
      cur[0] = i;
      for (let j = 1; j <= lenB; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      }
      for (let j = 0; j <= lenB; j++) prev[j] = cur[j];
    }
    return 1 - prev[lenB] / Math.max(lenA, lenB);
  }

  function diceSimilarity(a, b) {
    if (!a && !b) return 1;
    if (!a || !b) return 0;
    if (a === b) return 1;
    if (a.length < 2 || b.length < 2) return a === b ? 1 : 0;
    const bigramsA = new Map();
    for (let i = 0; i < a.length - 1; i++) {
      const bg = a.slice(i, i + 2);
      bigramsA.set(bg, (bigramsA.get(bg) || 0) + 1);
    }
    let hits = 0;
    for (let i = 0; i < b.length - 1; i++) {
      const bg = b.slice(i, i + 2);
      const count = bigramsA.get(bg) || 0;
      if (count > 0) {
        bigramsA.set(bg, count - 1);
        hits++;
      }
    }
    return (2 * hits) / ((a.length - 1) + (b.length - 1));
  }

  const STOP_TOKENS = new Set(['the', 'a', 'an', 'of', 'in', 'on', 'to', 'for', 'and', 'or', 'и', 'в', 'на', 'с', 'по', 'к', 'из', 'feat', 'ft']);

  function computeTokenF1(tokensA, tokensB) {
    if (tokensA.length === 0 || tokensB.length === 0) return 0;
    const setB = new Set(tokensB);
    let matches = 0;
    let weightSumA = 0;
    let weightSumB = 0;

    for (const t of tokensA) {
      const w = STOP_TOKENS.has(t) ? 0.35 : 1.0;
      weightSumA += w;
      if (setB.has(t)) matches += w;
    }
    for (const t of tokensB) {
      weightSumB += STOP_TOKENS.has(t) ? 0.35 : 1.0;
    }
    const prec = matches / Math.max(1e-6, weightSumA);
    const rec = matches / Math.max(1e-6, weightSumB);
    if (prec + rec <= 0) return 0;
    return (2 * prec * rec) / (prec + rec);
  }

  function stringSimilarity(rawA, rawB) {
    const normA = normalizeUnicode(rawA);
    const normB = normalizeUnicode(rawB);
    if (!normA || !normB) return { score: 0, exact: false, translitExact: false };
    if (normA === normB) return { score: 1, exact: true, translitExact: true };

    const transA = toScriptNormalizedLatin(rawA);
    const transB = toScriptNormalizedLatin(rawB);
    const translitExact = Boolean(transA && transB && transA === transB);
    if (translitExact) {
      return { score: 0.96, exact: false, translitExact: true };
    }

    const tokensA = normA.split(' ').filter(Boolean);
    const tokensB = normB.split(' ').filter(Boolean);
    const f1Direct = computeTokenF1(tokensA, tokensB);
    const levDirect = levenshteinSimilarity(normA, normB);
    const diceDirect = diceSimilarity(normA, normB);

    const transTokensA = transA.split(' ').filter(Boolean);
    const transTokensB = transB.split(' ').filter(Boolean);
    const f1Trans = computeTokenF1(transTokensA, transTokensB);
    const levTrans = levenshteinSimilarity(transA, transB);

    const directComposite = 0.45 * f1Direct + 0.30 * levDirect + 0.25 * diceDirect;
    const transComposite = (0.45 * f1Trans + 0.35 * levTrans + 0.20 * diceSimilarity(transA, transB)) * 0.95;

    return {
      score: Math.min(0.99, Math.max(directComposite, transComposite)),
      exact: false,
      translitExact: false
    };
  }

function cleanCandidateTitleForMatch(trackName) {
    return String(trackName || '')
      .replace(/\s*[(\[{][^)\]}]*(?:remaster|explicit|clean|album\s*version|single\s*version)[^)\]}]*[)\]}]/gi, '')
      .replace(/\s*[(\[{](?:feat\.?|ft\.?|featuring|with)\s+[^)\]}]+[)\]}]/gi, '')
      .replace(/\s+(?:feat\.?|ft\.?|featuring)\s+[^-–—()[\]]+/gi, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  function scoreCandidateRecord(item, meta, scDuration = 0, consensusDurMap = null) {
    const cleanCandTrack = cleanCandidateTitleForMatch(item.trackName || '');
    const titleSimFull = stringSimilarity(meta.mainTitle, cleanCandTrack);
    const titleSimRaw = stringSimilarity(meta.fullCleanTitle, item.trackName || '');
    const bestTitleSim = titleSimFull.score >= titleSimRaw.score ? titleSimFull : titleSimRaw;

    const candArtistNorm = normalizeArtistName(item.artistName || '');
    const simPrimary = stringSimilarity(meta.primaryArtist, candArtistNorm.primary);
    const simPrimaryFull = stringSimilarity(meta.primaryArtist, item.artistName || '');
    const simPub = meta.publisherArtist ? stringSimilarity(meta.publisherArtist, candArtistNorm.primary) : { score: 0, exact: false };

    let bestArtistSim = simPrimary;
    if (simPrimaryFull.score > bestArtistSim.score) bestArtistSim = simPrimaryFull;
    if (simPub.score > bestArtistSim.score) bestArtistSim = simPub;

    let featArtistMatchScore = 0;
    for (const fa of meta.featArtists || []) {
      const fSim = stringSimilarity(fa, candArtistNorm.primary);
      if (fSim.score > featArtistMatchScore) featArtistMatchScore = fSim.score;
    }

    const effectiveArtistScore = Math.max(bestArtistSim.score, featArtistMatchScore * 0.72);
    if (bestTitleSim.score < 0.45) {
      return { score: -999, relevant: false, bestTitleSim, bestArtistSim, versionCompatible: false };
    }

    const isShortTitle = normalizeUnicode(meta.mainTitle).length <= 4;
    if (isShortTitle && !bestTitleSim.exact && !bestTitleSim.translitExact) {
      return { score: -999, relevant: false, bestTitleSim, bestArtistSim, versionCompatible: false };
    }
    if (isShortTitle && meta.primaryArtist && effectiveArtistScore < 0.35 && (!scDuration || Math.abs((item.duration || 0) - scDuration) > 3)) {
      return { score: -999, relevant: false, bestTitleSim, bestArtistSim, versionCompatible: false };
    }

    const candVersionTokens = extractVersionTokens(item.trackName || '');
    const targetVersions = meta.versionTokens || [];
    let versionPenalty = 0;
    let versionBonus = 0;

    for (const cv of candVersionTokens) {
      if (targetVersions.includes(cv)) {
        versionBonus += 14;
      } else if (['remix', 'live', 'cover', 'karaoke', 'instrumental'].includes(cv)) {
        versionPenalty += 28;
      }
    }
    for (const tv of targetVersions) {
      if (!candVersionTokens.includes(tv) && ['remix', 'live', 'acoustic', 'cover'].includes(tv)) {
        versionPenalty += 18;
      }
    }

    let score = 0;
    score += bestTitleSim.score * 48;
    if (bestTitleSim.exact) score += 10;
    else if (bestTitleSim.translitExact) score += 7;

    if (meta.primaryArtist) {
      score += bestArtistSim.score * 40;
      if (bestArtistSim.exact) score += 8;
      else if (bestArtistSim.translitExact) score += 5;
      else if (bestArtistSim.score < 0.35 && featArtistMatchScore > 0.75) score += 18;
      else if (bestArtistSim.score < 0.25 && featArtistMatchScore < 0.5) score -= 24;
    }

    if (item.syncedLyrics) score += item.hasWordTiming ? 24 : 22;
    else if (item.plainLyrics) {
      score += item.source === 'liriqo' && item.provider === 'ytm_line' ? -6 : 8;
    } else if (item.instrumental) score += 2;

    let durationMatched = false;
    if (item.duration > 0) {
      if (consensusDurMap && consensusDurMap.has(String(item.id))) {
        const { matchesCanonical } = consensusDurMap.get(String(item.id));
        if (matchesCanonical) score += 12;
        else score -= 10;
      }
      if (!meta.isSpeedModified && scDuration > 15) {
        const diff = Math.abs(item.duration - scDuration);
        if (diff <= 2.5) {
          score += 24;
          durationMatched = true;
        } else if (diff <= 6.0) {
          score += 12;
          durationMatched = true;
        } else if (diff > 40) {
          score -= 24;
        }
      } else if (meta.isSpeedModified && scDuration > 15) {
        const ratio = scDuration / item.duration;
        if (ratio >= 0.68 && ratio <= 1.48) {
          score += 14;
          durationMatched = true;
        } else if (ratio < 0.45 || ratio > 2.2) {
          score -= 18;
        }
      }
    }

    score += versionBonus - versionPenalty;

    const relevant =
      bestTitleSim.score >= 0.52 &&
      (!meta.primaryArtist || effectiveArtistScore >= 0.32 || (bestTitleSim.exact && durationMatched));

    return {
      score: Number(score.toFixed(2)),
      relevant,
      bestTitleSim,
      bestArtistSim,
      durationMatched,
      versionCompatible: versionPenalty === 0
    };
  }

  function buildConsensusMap(candidates, syncEngine) {
    const map = new Map();
    if (!syncEngine || !Array.isArray(candidates) || candidates.length < 2) return map;
    for (const item of candidates) {
      if (!item.syncedLyrics || !item.duration) continue;
      const cons = syncEngine.resolveCanonicalDuration(item, candidates, 0);
      map.set(String(item.id), {
        canonicalDuration: cons.canonicalDuration,
        matchesCanonical: Math.abs(item.duration - cons.canonicalDuration) <= 2.5
      });
    }
    return map;
  }

function parseDurationToSeconds(val) {
    if (typeof val === 'number' && Number.isFinite(val) && val > 0) return val;
    const s = String(val || '').trim();
    if (!s) return 0;
    if (/^\d+(?:\.\d+)?$/.test(s)) return Number(s);
    const m = s.match(/^(\d+):(\d{2})$/);
    if (m) return Number(m[1]) * 60 + Number(m[2]);
    return 0;
  }

  function formatLrcTimestamp(ms) {
    const safeMs = Math.max(0, Math.round(Number(ms) || 0));
    const totalSec = Math.floor(safeMs / 1000);
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    const centis = Math.floor((safeMs % 1000) / 10);
    return `[${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(centis).padStart(2, '0')}]`;
  }

  function hasUsableSyncedTimestamps(lrcText) {
    if (!lrcText || typeof lrcText !== 'string') return false;
    const rx = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
    const positiveTimes = new Set();
    let maxSec = 0;
    let m;
    while ((m = rx.exec(lrcText)) !== null) {
      const mins = Number(m[1]);
      const secs = Number(m[2]);
      const frac = m[3] ? Number(m[3].padEnd(3, '0').slice(0, 3)) / 1000 : 0;
      const t = mins * 60 + secs + frac;
      if (t > 0.25) positiveTimes.add(t.toFixed(2));
      if (t > maxSec) maxSec = t;
    }
    return positiveTimes.size >= 2 && maxSec >= 2.0;
  }

  function parseLrcLengthTag(lrcText) {
    if (!lrcText || typeof lrcText !== 'string') return 0;
    const m = lrcText.match(/\[length:\s*(\d{1,2}):(\d{2})(?:\.\d+)?\s*\]/i);
    if (!m) return 0;
    return Number(m[1]) * 60 + Number(m[2]);
  }

  function stripLrcToPlain(lrcText) {
    if (!lrcText || typeof lrcText !== 'string') return '';
    return lrcText
      .split(/\r?\n/)
      .map((line) => line.replace(/\[[^\]]*\]/g, '').trim())
      .filter((line) => line.length > 0)
      .join('\n');
  }

  function normalizeTimedWords(rawWords, lineText = '') {
    if (!Array.isArray(rawWords) || rawWords.length === 0) return [];
    const cleaned = [];
    for (const w of rawWords) {
      if (!w || typeof w !== 'object') continue;
      const rawText = String(w.text ?? w.word ?? '');
      const textTrimmed = rawText.replace(/[\r\n]+/g, ' ').trim();
      const startMs = Number(w.start);
      if (!textTrimmed || !Number.isFinite(startMs)) continue;
      const endMs = Number(w.end);
      cleaned.push({
        rawText,
        text: textTrimmed,
        startSec: Math.max(0, startMs / 1000),
        endMs: Number.isFinite(endMs) ? endMs : null
      });
    }
    if (cleaned.length === 0) return [];

    const fullLine = String(lineText || '');
    let cursor = 0;

    return cleaned.map((item, idx) => {
      const nextItem = cleaned[idx + 1] || null;
      let endSec;
      if (item.endMs != null && item.endMs / 1000 > item.startSec + 0.02) {
        endSec = item.endMs / 1000;
      } else if (nextItem && nextItem.startSec > item.startSec + 0.04) {
        endSec = nextItem.startSec;
      } else {
        endSec = item.startSec + 0.32;
      }

      let spaceAfter = /\s$/.test(item.rawText);
      if (!spaceAfter && idx < cleaned.length - 1) {
        if (fullLine) {
          const foundAt = fullLine.indexOf(item.text, cursor);
          if (foundAt >= 0) {
            cursor = foundAt + item.text.length;
            if (cursor < fullLine.length && /\s/.test(fullLine[cursor])) {
              spaceAfter = true;
              while (cursor < fullLine.length && /\s/.test(fullLine[cursor])) cursor++;
            }
          }
        } else if (nextItem) {
          const curHasCjk = /[\u3040-\u30FF\u4E00-\u9FFF]$/.test(item.text);
          const nextHasCjk = /^[\u3040-\u30FF\u4E00-\u9FFF]/.test(nextItem.text);
          const nextIsPunct = /^[,.;:!?)'"’\]-]/.test(nextItem.text);
          if (!curHasCjk && !nextHasCjk && !nextIsPunct) {
            spaceAfter = true;
          }
        }
      }

      return {
        text: item.text,
        spaceAfter: Boolean(spaceAfter),
        startSec: Number(item.startSec.toFixed(3)),
        endSec: Number(Math.max(item.startSec + 0.04, endSec).toFixed(3))
      };
    });
  }

  function normalizeLiriQoResponse(json) {
    if (!json || typeof json !== 'object' || !Array.isArray(json.tracks)) return [];
    const meta = json.metadata || {};
    const fallbackDur = parseDurationToSeconds(meta.duration);
    const out = [];

    for (const tr of json.tracks) {
      if (!tr || typeof tr !== 'object') continue;
      const provider = String(tr.provider || 'liriqo').trim();
      const upstream = String(tr.upstreamProvider || tr.lyricsSource || provider).trim();
      const syncLevel = String(tr.syncLevel || '').toLowerCase();
      const trackName = String(tr.title || meta.title || '').trim();
      const artistName = String(tr.artist || meta.artist || '').trim();
      const albumName = String(tr.album || meta.album || '').trim();

      const rawRomanBlock = typeof tr.romanization === 'string'
        ? tr.romanization.trim()
        : Array.isArray(tr.romanization)
          ? tr.romanization.map((r) => String(r || '').trim()).join('\n')
          : '';
      const rawRomanSplit = rawRomanBlock ? rawRomanBlock.split(/\r?\n/) : null;

      let syncedLyrics = '';
      let hasWordTiming = false;
      let maxEndSec = 0;
      const timedLines = [];

      if (Array.isArray(tr.timed) && tr.timed.length > 0 && syncLevel !== 'plain') {
        const positiveStarts = new Set();
        const lrcLines = [];
        for (let lineIdx = 0; lineIdx < tr.timed.length; lineIdx++) {
          const line = tr.timed[lineIdx];
          if (!line || typeof line !== 'object') continue;
          const startMs = Number(line.start);
          const endMs = Number(line.end);
          const text = String(line.text || '').trim();
          if (Number.isFinite(endMs) && endMs / 1000 > maxEndSec) maxEndSec = endMs / 1000;
          if (Number.isFinite(startMs) && startMs > 250) {
            positiveStarts.add(Math.round(startMs / 100));
            if (startMs / 1000 > maxEndSec) maxEndSec = startMs / 1000;
          }
          const rawWords = line.words ?? (tr.words && line.id != null ? tr.words[line.id] : null);
          const normWords = normalizeTimedWords(rawWords, text);
          if (normWords.length > 0) {
            hasWordTiming = true;
          }
          const lineRoman =
            String(line.romanization || line.translit || line.reading || '').trim() ||
            (rawRomanSplit && rawRomanSplit.length === tr.timed.length ? String(rawRomanSplit[lineIdx] || '').trim() : '');

          const startSec = Number.isFinite(startMs) ? Math.max(0, startMs / 1000) : 0;
          const endSec = Number.isFinite(endMs) && endMs > startMs ? endMs / 1000 : startSec;

          if (line.isInstrumental) {
            lrcLines.push(formatLrcTimestamp(Number.isFinite(startMs) ? startMs : 0));
            timedLines.push({
              startSec: Number(startSec.toFixed(3)),
              endSec: Number(endSec.toFixed(3)),
              text: '',
              isInstrumental: true,
              words: [],
              romanization: ''
            });
          } else if (text) {
            lrcLines.push(`${formatLrcTimestamp(Number.isFinite(startMs) ? startMs : 0)}${text}`);
            timedLines.push({
              startSec: Number(startSec.toFixed(3)),
              endSec: Number(endSec.toFixed(3)),
              text,
              isInstrumental: false,
              words: normWords,
              romanization: lineRoman
            });
          }
        }
        if (positiveStarts.size >= 2 && lrcLines.length > 0) {
          syncedLyrics = lrcLines.join('\n');
        }
      }

      if (!syncedLyrics && typeof tr.lrc === 'string' && syncLevel !== 'plain' && hasUsableSyncedTimestamps(tr.lrc)) {
        syncedLyrics = tr.lrc.trim();
      }

      const plainFromTimed = Array.isArray(tr.timed)
        ? tr.timed.map((l) => String(l?.text || '').trim()).filter(Boolean).join('\n')
        : '';
      const plainLyrics =
        (typeof tr.plain === 'string' && tr.plain.trim()) ||
        plainFromTimed ||
        stripLrcToPlain(tr.lrc || '');

      if (!syncedLyrics && !plainLyrics) continue;

      let durSec = parseDurationToSeconds(tr.duration);
      if (!durSec) durSec = parseLrcLengthTag(tr.lrc);
      if (!durSec && !(provider === 'ytm_line' && !syncedLyrics)) durSec = fallbackDur;
      if (!durSec && maxEndSec > 10 && syncedLyrics) durSec = Math.round(maxEndSec);

      const sigStr = `${provider}::${artistName}::${trackName}::${syncLevel}::${(syncedLyrics || plainLyrics).slice(0, 120)}`;
      let h = 2166136261;
      for (let i = 0; i < sigStr.length; i++) {
        h ^= sigStr.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      const stableId = `lq:${provider}:${(h >>> 0).toString(36)}`;
      const isKaraoke = Boolean(
        syncedLyrics && (hasWordTiming || syncLevel === 'syllable' || syncLevel === 'word' || syncLevel === 'character')
      );

      const hasLineRoman = timedLines.some((t) => Boolean(t.romanization));
      out.push({
        id: stableId,
        trackName,
        artistName,
        albumName,
        duration: durSec,
        instrumental: false,
        syncedLyrics,
        plainLyrics,
        timedLines: syncedLyrics && (hasWordTiming || hasLineRoman) ? timedLines : [],
        romanization: rawRomanBlock,
        source: 'liriqo',
        provider,
        upstreamProvider: upstream,
        syncLevel: syncedLyrics ? (isKaraoke ? syncLevel : 'line') : 'plain',
        hasWordTiming: isKaraoke,
        sourceLabel: `LiriQo · ${upstream}`
      });
    }

    return out;
  }

  function deduplicateCandidates(list) {
    const byId = new Map();
    for (const item of list) {
      if (!item || (!item.syncedLyrics && !item.plainLyrics && !item.instrumental)) continue;
      const keyId = String(item.id);
      if (!byId.has(keyId)) byId.set(keyId, item);
    }

    const out = [];
    const seenContent = new Map();
    for (const item of byId.values()) {
      const payload = (item.syncedLyrics || item.plainLyrics || 'INSTRUMENTAL').trim();
      const contentSig = `${normalizeUnicode(item.artistName)}::${normalizeUnicode(item.trackName)}::${payload.slice(0, 140)}::${payload.length}`;
      if (seenContent.has(contentSig)) {
        const existingIdx = seenContent.get(contentSig);
        const existing = out[existingIdx];
        if (existing) {
          if (!existing.hasWordTiming && item.hasWordTiming && Array.isArray(item.timedLines) && item.timedLines.length > 0) {
            out[existingIdx] = { ...existing, timedLines: item.timedLines, hasWordTiming: true, syncLevel: item.syncLevel || existing.syncLevel };
          }
          if (!out[existingIdx].romanization && item.romanization) {
            out[existingIdx] = { ...out[existingIdx], romanization: item.romanization };
          }
        }
        continue;
      }
      seenContent.set(contentSig, out.length);
      out.push(item);
    }
    return out;
  }

  function rankCandidates(rawList, meta, scDuration = 0, syncEngine = null) {
    const unique = deduplicateCandidates(rawList);
    if (unique.length === 0) return [];

    const consensusMap = buildConsensusMap(unique, syncEngine);
    const scored = unique.map((item) => {
      const evalRes = scoreCandidateRecord(item, meta, scDuration, consensusMap);
      return {
        record: item,
        ...evalRes
      };
    });

    const relevant = scored.filter((s) => s.relevant && s.score > 20);
    relevant.sort((a, b) => b.score - a.score);
    return relevant;
  }

function verifyStrictTrackIdentity({
    record,
    meta,
    rankedList = [],
    scTrack = {},
    allCandidates = [],
    syncDiagnostics = null,
    syncEngine = null
  }) {
    if (!record || !meta) {
      return { verified: false, reason: 'missing-record' };
    }

    const cleanCandTitle = cleanCandidateTitleForMatch(record.trackName || '');
    const titleEval = stringSimilarity(meta.mainTitle, cleanCandTitle);
    const titleMatchedStrictly = titleEval.exact || titleEval.translitExact;
    if (!titleMatchedStrictly) {
      return { verified: false, reason: 'title-not-exact' };
    }

    const candArtist = normalizeArtistName(record.artistName || '');
    const primaryArtistEval = stringSimilarity(meta.primaryArtist, candArtist.primary);
    const pubArtistEval = meta.publisherArtist
      ? stringSimilarity(meta.publisherArtist, candArtist.primary)
      : { exact: false, translitExact: false };
    const artistMatchedStrictly =
      primaryArtistEval.exact ||
      primaryArtistEval.translitExact ||
      pubArtistEval.exact ||
      pubArtistEval.translitExact;

    if (!artistMatchedStrictly) {
      return { verified: false, reason: 'artist-not-exact' };
    }

    if (record.source === 'liriqo' && record.provider === 'ytm_line' && !record.syncedLyrics) {
      return { verified: false, reason: 'unverified-ytm-plain-fallback' };
    }
    const scDur = Number(scTrack?.duration) || 0;
    const recDur = Number(record.duration) || 0;
    const hasDurationProof = !meta.isSpeedModified && scDur > 15 && recDur > 15 && Math.abs(scDur - recDur) <= 2.5;

    const hasAcousticProof = Boolean(
      syncDiagnostics &&
      syncDiagnostics.anchorsAccepted >= 5 &&
      !/Parametric/i.test(syncDiagnostics.audioStatus || '')
    );

    let hasConsensusProof = false;
    if (syncEngine && allCandidates.length >= 2) {
      const cons = syncEngine.resolveCanonicalDuration(record, allCandidates, 0);
      if (String(cons.source || '').startsWith('lrclib-cluster-consensus') && (!meta.isSpeedModified || (scDur > 15 && scDur / cons.canonicalDuration >= 0.72 && scDur / cons.canonicalDuration <= 1.45))) {
        hasConsensusProof = true;
      }
    }

    if (!hasDurationProof && !hasAcousticProof && !hasConsensusProof) {
      return { verified: false, reason: 'no-physical-or-consensus-proof' };
    }

    if (rankedList.length >= 2) {
      const top = rankedList[0];
      const normTopArt = normalizeUnicode(candArtist.primary);
      const topTokens = new Set(normTopArt.split(' ').filter(Boolean));
      const differentArtistRunnerUp = rankedList.find((x) => {
        if (String(x.record.id) === String(record.id)) return false;
        const otherPrimary = normalizeUnicode(normalizeArtistName(x.record.artistName || '').primary);
        if (!otherPrimary || otherPrimary === normTopArt) return false;
        const otherTokens = otherPrimary.split(' ').filter(Boolean);
        if (otherTokens.length === topTokens.size && otherTokens.every((t) => topTokens.has(t))) {
          return false;
        }
        return stringSimilarity(normTopArt, otherPrimary).score < 0.75;
      });
      if (differentArtistRunnerUp && top && top.score - differentArtistRunnerUp.score < 16) {
        return { verified: false, reason: 'competing-artist-ambiguity' };
      }
    }

    return {
      verified: true,
      proofs: {
        hasDurationProof,
        hasAcousticProof,
        hasConsensusProof
      }
    };
  }

  return {
    normalizeUnicode,
    cyrillicToLatin,
    kanaToRomaji,
    katakanaToHiragana,
    hangulToRomaja,
    hasJapaneseOrKoreanScript,
    normalizeTimedWords,
    toScriptNormalizedLatin,
    normalizeArtistName,
    parseTrackMetadata,
    generateSearchQueries,
    stringSimilarity,
    scoreCandidateRecord,
    deduplicateCandidates,
    rankCandidates,
    verifyStrictTrackIdentity,
    normalizeLiriQoResponse,
    hasUsableSyncedTimestamps,
    parseDurationToSeconds
  };
});
