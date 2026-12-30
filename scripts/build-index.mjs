#!/usr/bin/env node
/**
 * SoundLyrics Community DB — Static Index & GitHub Pages Builder (Node.js >= 20, zero dependencies)
 * Scans tracks/**\/*.lrc and builds _site/v1/ (manifest, Bloom filters, direct .lrc files, by-url shards, compact/sharded search).
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import process from 'node:process';
import { validateLrcDocument } from './validate.mjs';

const COMPACT_SEARCH_LIMIT = 2000;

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

function katakanaToHiragana(str) {
  return String(str || '').replace(/[\u30A1-\u30F6]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) - 0x60)
  );
}

function kanaToRomaji(str) {
  const hira = katakanaToHiragana(str);
  let out = '';
  for (let i = 0; i < hira.length; i++) {
    const ch = hira[i];
    if (ch === 'っ') {
      const next = KANA_DIGRAPHS[hira.slice(i + 1, i + 3)] || KANA_MONO[hira[i + 1]] || '';
      if (next) out += next[0];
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
    out += KANA_MONO[ch] || ch;
  }
  return out;
}

function cyrillicToLatin(str) {
  let out = '';
  for (const ch of String(str || '').toLowerCase()) {
    out += CYR_TO_LAT[ch] !== undefined ? CYR_TO_LAT[ch] : ch;
  }
  return out;
}

export function normalizeUnicode(str) {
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

export function toScriptNormalizedLatin(str) {
  const base = katakanaToHiragana(normalizeUnicode(str));
  let res = base;
  if (/[\u0400-\u04FF]/.test(res)) res = cyrillicToLatin(res);
  if (/[\u3040-\u309F]/.test(res)) res = kanaToRomaji(res);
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

export function extractSearchTokens(text) {
  const tokens = new Set();
  const norm = normalizeUnicode(text);
  const latin = toScriptNormalizedLatin(text);
  for (const src of [norm, latin]) {
    for (const part of src.split(' ')) {
      if (part.length >= 2 && part.length <= 48) {
        tokens.add(part);
      }
    }
  }
  return [...tokens];
}

export function normalizeScUrlPath(rawUrl) {
  const s = String(rawUrl || '').trim();
  if (!s) return '';
  try {
    const u = /^https?:\/\//i.test(s) ? new URL(s) : new URL(`https://soundcloud.com/${s.replace(/^\/+/, '')}`);
    if (!/(?:^|\.)soundcloud\.com$/i.test(u.hostname)) return '';
    const clean = u.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
    const parts = clean.split('/').filter(Boolean);
    if (parts.length < 2) return '';
    return `${parts[0]}/${parts[1]}`;
  } catch {
    return '';
  }
}

const utf8Encoder = new TextEncoder();

export function fnv1a32(str, seed = 2166136261) {
  const bytes = utf8Encoder.encode(String(str));
  let h = seed >>> 0;
  for (let i = 0; i < bytes.length; i++) {
    h ^= bytes[i];
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function shardHex(key) {
  return (fnv1a32(key) & 0xff).toString(16).padStart(2, '0');
}

export function buildBloomFilter(keys) {
  const n = Math.max(1, keys.length);
  // ~15 bits per key -> <0.1% false positive rate, rounded up to multiple of 8, min 1024 bits (128 bytes)
  const rawBits = Math.max(1024, Math.ceil(n * 15 / 8) * 8);
  const k = 7;
  const bytes = new Uint8Array(rawBits / 8);

  for (const key of keys) {
    const h1 = fnv1a32(key, 2166136261);
    const h2 = (fnv1a32(key, (2166136261 ^ 0x9e3779b9) >>> 0) | 1) >>> 0;
    for (let i = 0; i < k; i++) {
      const bitIdx = ((h1 + Math.imul(i, h2)) >>> 0) % rawBits;
      bytes[bitIdx >>> 3] |= 1 << (bitIdx & 7);
    }
  }

  return {
    bits: rawBits,
    k,
    data: Buffer.from(bytes).toString('base64')
  };
}

function walkLrcFiles(dir, baseDir = dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkLrcFiles(full, baseDir, out);
    } else if (entry.isFile() && entry.name.endsWith('.lrc')) {
      out.push(path.relative(baseDir, full).replace(/\\/g, '/'));
    }
  }
  return out;
}

function writeJson(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data), 'utf8');
}

export function buildStaticSite({
  rootDir = process.cwd(),
  outDir = path.resolve(process.cwd(), '_site'),
  forceSharded = false
} = {}) {
  const tracksRoot = path.join(rootDir, 'tracks');
  const relFiles = walkLrcFiles(tracksRoot, rootDir).sort();

  fs.rmSync(outDir, { recursive: true, force: true });
  const v1Dir = path.join(outDir, 'v1');
  fs.mkdirSync(v1Dir, { recursive: true });

  const catalog = [];
  const scIdKeys = [];
  const urlKeys = [];
  const urlShards = new Map();
  const contentHashAcc = crypto.createHash('sha256');
  let skippedInvalid = 0;

  for (const relPath of relFiles) {
    const absSrc = path.join(rootDir, relPath);
    const buf = fs.readFileSync(absSrc);
    const check = validateLrcDocument(relPath, buf);
    if (!check.ok) {
      console.warn(`[build-index] Skipping invalid ${relPath}: ${check.errors.join('; ')}`);
      skippedInvalid++;
      continue;
    }

    const fileHash = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 10);
    contentHashAcc.update(relPath).update(':').update(fileHash).update('\n');

    // Copy .lrc directly to _site/v1/tracks/...
    const absDest = path.join(v1Dir, relPath);
    fs.mkdirSync(path.dirname(absDest), { recursive: true });
    fs.writeFileSync(absDest, buf);

    const h = check.headers;
    const scId = h.sc_id ? String(h.sc_id).trim() : '';
    const normUrl = normalizeScUrlPath(h.sc_url || '');
    const duration = Math.round(Number(h.sc_duration) || check.stats.maxTimeSec || 0);

    if (scId) scIdKeys.push(scId);
    if (normUrl) {
      urlKeys.push(normUrl);
      const uShard = shardHex(normUrl);
      if (!urlShards.has(uShard)) urlShards.set(uShard, {});
      urlShards.get(uShard)[normUrl] = relPath;
    }

    catalog.push({
      id: scId ? `sc:${scId}` : `custom:${fileHash}`,
      scId: scId || null,
      p: relPath,
      t: h.ti || '',
      a: h.ar || '',
      al: h.al || '',
      d: duration,
      by: h.by || '',
      u: normUrl || '',
      s: 'line',
      h: fileHash
    });
  }

  // Write by-url shards
  for (const [shard, map] of urlShards.entries()) {
    writeJson(path.join(v1Dir, 'by-url', `${shard}.json`), map);
  }

  const useSharded = forceSharded || catalog.length > COMPACT_SEARCH_LIMIT;
  const searchMode = useSharded ? 'sharded' : 'compact';

  if (!useSharded) {
    writeJson(path.join(v1Dir, 'search', 'catalog.json'), {
      schema: 1,
      tracks: catalog
    });
  } else {
    // Build 256 sharded inverted token buckets
    const buckets = new Map();
    for (const track of catalog) {
      const tokens = extractSearchTokens(`${track.a} ${track.t} ${track.u.replace(/[/_-]+/g, ' ')}`);
      const seenShardsForTrack = new Map();
      for (const tok of tokens) {
        const sh = shardHex(tok);
        if (!buckets.has(sh)) {
          buckets.set(sh, { tracks: [], trackIdxById: new Map(), index: {} });
        }
        const b = buckets.get(sh);
        let idx = seenShardsForTrack.get(sh);
        if (idx === undefined) {
          idx = b.tracks.length;
          b.tracks.push(track);
          seenShardsForTrack.set(sh, idx);
        }
        if (!b.index[tok]) b.index[tok] = [];
        b.index[tok].push(idx);
      }
    }
    for (const [sh, b] of buckets.entries()) {
      writeJson(path.join(v1Dir, 'search', 'buckets', `${sh}.json`), {
        schema: 1,
        tracks: b.tracks,
        index: b.index
      });
    }
  }

  const now = new Date();
  const stamp = now.toISOString().replace(/[-:T]/g, '').slice(0, 14);
  const digest = contentHashAcc.digest('hex').slice(0, 8);
  const version = `${stamp}-${digest}`;

  const manifest = {
    schema: 1,
    version,
    updatedAt: now.toISOString(),
    totalTracks: catalog.length,
    searchMode,
    compactThreshold: COMPACT_SEARCH_LIMIT,
    idBloom: buildBloomFilter(scIdKeys),
    urlBloom: buildBloomFilter(urlKeys)
  };

  writeJson(path.join(v1Dir, 'manifest.json'), manifest);

  // Simple static landing page for GitHub Pages root
  const html = `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>SoundLyrics Community DB</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #141218; color: #e6e0e9; max-width: 720px; margin: 48px auto; padding: 0 20px; line-height: 1.6; }
    .card { background: #211f26; border: 1px solid rgba(255,255,255,0.1); border-radius: 16px; padding: 22px; }
    code { background: #2b2930; padding: 2px 6px; border-radius: 6px; color: #d0bcff; }
    a { color: #d0bcff; }
  </style>
</head>
<body>
  <div class="card">
    <h1>SoundLyrics Community Lyrics DB</h1>
    <p>Статический CDN-индекс пользовательских <code>.lrc</code> текстов для расширения <strong>SoundLyrics</strong>.</p>
    <ul>
      <li>Треков в базе: <strong>${catalog.length}</strong></li>
      <li>Режим поиска: <code>${searchMode}</code></li>
      <li>Версия индекса: <code>${version}</code></li>
      <li>Обновлено (UTC): <code>${manifest.updatedAt}</code></li>
    </ul>
    <p>
      <a href="./v1/manifest.json">v1/manifest.json</a> ·
      <a href="https://github.com/Crone720/SoundLyrics/tree/lyrics-db">Репозиторий базы (ветка lyrics-db)</a>
    </p>
  </div>
</body>
</html>
`;
  fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
  fs.writeFileSync(path.join(outDir, '.nojekyll'), '', 'utf8');

  return { manifest, totalTracks: catalog.length, skippedInvalid, outDir };
}

function runCli() {
  const args = process.argv.slice(2);
  let outDir = path.resolve(process.cwd(), '_site');
  let forceSharded = false;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--out' && args[i + 1]) outDir = path.resolve(args[++i]);
    if (args[i] === '--force-sharded') forceSharded = true;
  }

  const res = buildStaticSite({ rootDir: process.cwd(), outDir, forceSharded });
  console.log(
    `[build-index] Done: ${res.totalTracks} tracks, mode=${res.manifest.searchMode}, version=${res.manifest.version}, skipped=${res.skippedInvalid}`
  );
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
if (isMain) {
  runCli();
}
