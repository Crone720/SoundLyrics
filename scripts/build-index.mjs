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

  // 1. Minimalist landing page (_site/index.html) with top-right rounded Documentation button
  const bookSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>`;

  const indexHtml = `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>SoundLyrics Community DB</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
      background: #141218;
      color: #e6e0e9;
      max-width: 720px;
      margin: 0 auto;
      padding: 20px 20px 48px;
      line-height: 1.6;
    }
    .topbar {
      display: flex;
      justify-content: flex-end;
      margin-bottom: 24px;
    }
    .doc-btn {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 9px 16px;
      border-radius: 999px;
      background: #25222d;
      border: 1px solid rgba(208, 188, 255, 0.25);
      color: #e8def8;
      font-size: 13.5px;
      font-weight: 600;
      text-decoration: none;
      transition: background-color 140ms ease, border-color 140ms ease, transform 140ms ease;
    }
    .doc-btn:hover {
      background: #322d3e;
      border-color: rgba(208, 188, 255, 0.55);
      transform: translateY(-1px);
      text-decoration: none;
    }
    .doc-btn svg {
      color: #d0bcff;
      flex-shrink: 0;
    }
    .card {
      background: #211f26;
      border: 1px solid rgba(255,255,255,0.1);
      border-radius: 16px;
      padding: 22px;
    }
    h1 { margin-top: 0; }
    code { background: #2b2930; padding: 2px 6px; border-radius: 6px; color: #d0bcff; }
    a { color: #d0bcff; text-decoration: none; }
    a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <header class="topbar">
    <a class="doc-btn" href="./docs.html">${bookSvg}<span>Documentation</span></a>
  </header>
  <main class="card">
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
      <a href="./docs.html">API Documentation</a> ·
      <a href="https://github.com/Crone720/SoundLyrics/tree/lyrics-db">Репозиторий базы (ветка lyrics-db)</a>
    </p>
  </main>
</body>
</html>
`;

  // 2. Polished API & CDN Documentation page (_site/docs.html) with custom select menu
  const docsHtml = `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Documentation — SoundLyrics Community DB</title>
  <style>
    :root {
      --bg: #121016;
      --surface: #1c1a22;
      --surface-2: #25222d;
      --surface-3: #2f2b3a;
      --border: rgba(255,255,255,0.10);
      --border-strong: rgba(208,188,255,0.32);
      --text: #efe9f4;
      --muted: #b3abc0;
      --accent: #d0bcff;
      --accent-soft: rgba(208,188,255,0.14);
      --ok: #9be8b8;
      --ok-bg: rgba(155,232,184,0.14);
      --warn: #ffd599;
      --warn-bg: rgba(255,213,153,0.16);
      --err: #ffb4ab;
      --err-bg: rgba(255,180,171,0.14);
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
      background:
        radial-gradient(900px 420px at 80% -10%, rgba(164, 128, 255, 0.14), transparent 60%),
        var(--bg);
      color: var(--text);
      line-height: 1.6;
      padding: 20px 16px 72px;
    }
    .container { max-width: 960px; margin: 0 auto; display: flex; flex-direction: column; gap: 20px; }
    .topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      padding: 4px 2px;
    }
    .brand {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      font-weight: 700;
      font-size: 16px;
      color: var(--text);
      text-decoration: none;
    }
    .brand-icon {
      width: 34px;
      height: 34px;
      border-radius: 11px;
      background: var(--accent-soft);
      border: 1px solid var(--border-strong);
      color: var(--accent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .pill-link {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 8px 15px;
      border-radius: 999px;
      background: var(--surface-2);
      border: 1px solid var(--border);
      color: var(--text);
      font-size: 13px;
      font-weight: 600;
      text-decoration: none;
      transition: background-color 140ms ease, border-color 140ms ease;
    }
    .pill-link:hover { background: var(--surface-3); border-color: var(--border-strong); }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 20px;
      padding: 22px 24px;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.25);
    }
    h1 { margin: 0 0 6px; font-size: 24px; letter-spacing: -0.01em; }
    h2 { margin: 0 0 10px; font-size: 18px; letter-spacing: -0.01em; }
    h3 { margin: 18px 0 8px; font-size: 14.5px; color: var(--accent); }
    p { margin: 6px 0 10px; color: var(--muted); font-size: 14px; }
    a { color: var(--accent); text-decoration: none; }
    a:hover { text-decoration: underline; }
    code {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      background: var(--surface-2);
      padding: 2px 6px;
      border-radius: 6px;
      color: var(--accent);
      font-size: 0.88em;
    }
    .code-wrap { position: relative; margin: 10px 0 14px; }
    pre {
      margin: 0;
      padding: 14px 16px;
      border-radius: 14px;
      background: #131118;
      border: 1px solid var(--border);
      overflow-x: auto;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 12.5px;
      line-height: 1.55;
      color: #e8e0f7;
    }
    .copy-btn {
      position: absolute;
      top: 9px;
      right: 9px;
      padding: 4px 10px;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: rgba(37, 34, 45, 0.9);
      color: var(--muted);
      font-size: 11.5px;
      font-weight: 600;
      cursor: pointer;
    }
    .copy-btn:hover { color: var(--text); border-color: var(--border-strong); }
    .meta-pills { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
    .meta-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 11px;
      border-radius: 999px;
      background: var(--surface-2);
      border: 1px solid var(--border);
      font-size: 12px;
      color: var(--muted);
    }
    .meta-pill strong { color: var(--text); }

    /* Custom beautiful MD3 Select Dropdown */
    .select-bar { display: flex; gap: 10px; align-items: stretch; flex-wrap: wrap; margin-top: 12px; }
    .csel { position: relative; flex: 1; min-width: 260px; }
    .csel-trigger {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 16px;
      border-radius: 14px;
      border: 1px solid var(--border);
      background: var(--surface-2);
      color: var(--text);
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      text-align: left;
      transition: border-color 140ms ease, background-color 140ms ease, box-shadow 140ms ease;
    }
    .csel-trigger:hover { background: var(--surface-3); border-color: var(--border-strong); }
    .csel.is-open .csel-trigger {
      border-color: var(--accent);
      box-shadow: 0 0 0 3px rgba(208, 188, 255, 0.16);
    }
    .csel-trigger-left { display: flex; align-items: center; gap: 8px; min-width: 0; overflow: hidden; }
    .csel-trigger-text { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .csel-chevron {
      width: 18px;
      height: 18px;
      color: var(--muted);
      flex-shrink: 0;
      transition: transform 180ms ease;
    }
    .csel.is-open .csel-chevron { transform: rotate(180deg); color: var(--accent); }
    .csel-menu {
      position: absolute;
      top: calc(100% + 8px);
      left: 0;
      right: 0;
      z-index: 50;
      max-height: 410px;
      overflow-y: auto;
      padding: 8px;
      border-radius: 18px;
      background: rgba(29, 27, 36, 0.98);
      border: 1px solid var(--border-strong);
      box-shadow: 0 20px 48px rgba(0, 0, 0, 0.58);
      backdrop-filter: blur(14px);
      opacity: 0;
      transform: translateY(-6px) scale(0.985);
      pointer-events: none;
      transition: opacity 150ms ease, transform 150ms ease;
    }
    .csel.is-open .csel-menu {
      opacity: 1;
      transform: translateY(0) scale(1);
      pointer-events: auto;
    }
    .csel-group-label {
      padding: 8px 10px 4px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      color: var(--muted);
      opacity: 0.78;
    }
    .csel-option {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 9px 11px;
      border-radius: 11px;
      border: none;
      background: transparent;
      color: var(--text);
      font-size: 13px;
      text-align: left;
      cursor: pointer;
      transition: background-color 110ms ease;
    }
    .csel-option:hover { background: rgba(255,255,255,0.06); }
    .csel-option.is-selected { background: var(--accent-soft); color: #fff; }
    .csel-opt-main { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .csel-opt-top { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .csel-opt-path { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12.5px; font-weight: 600; color: var(--text); }
    .csel-opt-desc { font-size: 11.5px; color: var(--muted); }
    .csel-check { color: var(--accent); font-weight: 700; opacity: 0; }
    .csel-option.is-selected .csel-check { opacity: 1; }

    .badge {
      display: inline-flex;
      align-items: center;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.02em;
    }
    .badge-get { background: var(--ok-bg); color: var(--ok); }
    .badge-post { background: var(--warn-bg); color: var(--warn); }
    .badge-cdn { background: var(--accent-soft); color: var(--accent); }
    .badge-err { background: var(--err-bg); color: var(--err); }

    .btn {
      padding: 10px 18px;
      border-radius: 999px;
      border: none;
      background: var(--accent);
      color: #2b1557;
      font-weight: 700;
      font-size: 13.5px;
      cursor: pointer;
    }
    .btn:hover { filter: brightness(1.07); }
    .btn-ghost {
      padding: 10px 16px;
      border-radius: 14px;
      border: 1px solid var(--border);
      background: var(--surface-2);
      color: var(--text);
      font-weight: 600;
      font-size: 13px;
      cursor: pointer;
      white-space: nowrap;
    }
    .btn-ghost:hover { background: var(--surface-3); border-color: var(--border-strong); }
    .input {
      flex: 1;
      min-width: 220px;
      padding: 11px 14px;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--surface-2);
      color: var(--text);
      font-size: 14px;
      outline: none;
    }
    .input:focus { border-color: var(--accent); }
    .row { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }

    .ep-card {
      display: none;
      margin-top: 16px;
      padding: 18px 20px;
      border-radius: 16px;
      background: #17151d;
      border: 1px solid var(--border);
      animation: fadeSlide 160ms ease;
    }
    .ep-card.is-visible { display: block; }
    @keyframes fadeSlide {
      from { opacity: 0; transform: translateY(4px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .ep-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      margin-bottom: 10px;
      padding-bottom: 10px;
      border-bottom: 1px solid var(--border);
    }
    .ep-url { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 13px; color: var(--text); word-break: break-all; }
    .ep-meta-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 10px;
      margin-top: 12px;
    }
    .ep-meta-box {
      padding: 10px 12px;
      border-radius: 12px;
      background: var(--surface-2);
      border: 1px solid var(--border);
      font-size: 12.5px;
      color: var(--muted);
    }
    .ep-meta-box strong { display: block; color: var(--text); margin-bottom: 3px; font-size: 12px; }
    table { width: 100%; border-collapse: collapse; margin: 10px 0; font-size: 13px; }
    th, td { text-align: left; padding: 9px 10px; border-bottom: 1px solid var(--border); vertical-align: top; }
    th { color: var(--muted); font-weight: 600; font-size: 12px; }
    .search-res-item {
      padding: 11px 14px;
      border-radius: 14px;
      background: var(--surface-2);
      border: 1px solid var(--border);
      margin-top: 8px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }
    .callout {
      padding: 12px 14px;
      border-radius: 14px;
      background: var(--accent-soft);
      border: 1px solid var(--border-strong);
      font-size: 13px;
      color: var(--text);
      margin: 10px 0 14px;
    }
  </style>
</head>
<body>
  <div class="container">
    <header class="topbar">
      <a class="brand" href="./index.html">
        <span class="brand-icon">${bookSvg}</span>
        <span>SoundLyrics DB · Documentation</span>
      </a>
      <div class="row">
        <a class="pill-link" href="./index.html">&larr; На главную</a>
        <a class="pill-link" href="https://github.com/Crone720/SoundLyrics/tree/lyrics-db" target="_blank" rel="noopener">GitHub &nearr;</a>
      </div>
    </header>

    <section class="card">
      <h1>Public CDN &amp; Search API</h1>
      <p>Открытая база синхронизированных <code>.lrc</code> текстов сообщества SoundLyrics. Чтение CDN-файлов доступно всем приложениям без API-ключей и без жёстких лимитов.</p>
      <div class="meta-pills">
        <span class="meta-pill">Треков: <strong>${catalog.length}</strong></span>
        <span class="meta-pill">Режим индекса: <strong>${searchMode}</strong></span>
        <span class="meta-pill">Версия: <code>${version}</code></span>
        <span class="meta-pill">CDN Base: <code>https://crone720.github.io/SoundLyrics</code></span>
      </div>
    </section>

    <section class="card">
      <h2>Эндпоинты CDN и API</h2>
      <p>Выберите нужный эндпоинт в меню ниже, чтобы посмотреть параметры, примеры ответов, рейтлимиты и коды ошибок.</p>

      <div class="select-bar">
        <div class="csel" id="ep-dropdown">
          <button type="button" class="csel-trigger" id="ep-trigger" aria-haspopup="listbox" aria-expanded="false">
            <span class="csel-trigger-left">
              <span class="badge badge-get" id="ep-trigger-badge">GET</span>
              <span class="csel-trigger-text" id="ep-trigger-text">/searchTrack/q=&lt;запрос&gt; — Поиск трека по названию и/или автору</span>
            </span>
            <svg class="csel-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
          </button>

          <div class="csel-menu" id="ep-menu" role="listbox">
            <div class="csel-group-label">Публичный поиск (Cloudflare Worker)</div>
            <button type="button" class="csel-option is-selected" data-value="ep-search-track" data-badge="GET" data-badge-cls="badge-get" data-label="/searchTrack/q=<запрос> — Поиск трека по названию и/или автору">
              <span class="csel-opt-main">
                <span class="csel-opt-top"><span class="badge badge-get">GET</span><span class="csel-opt-path">/searchTrack/q=&lt;запрос&gt;</span></span>
                <span class="csel-opt-desc">Поиск по названию и/или автору → прямая ссылка на .lrc</span>
              </span>
              <span class="csel-check">✓</span>
            </button>

            <div class="csel-group-label">GitHub Pages CDN (открытое чтение без жёстких лимитов)</div>
            <button type="button" class="csel-option" data-value="ep-manifest" data-badge="CDN" data-badge-cls="badge-cdn" data-label="/v1/manifest.json — Манифест, версия и Bloom-фильтры">
              <span class="csel-opt-main">
                <span class="csel-opt-top"><span class="badge badge-cdn">CDN</span><span class="csel-opt-path">/v1/manifest.json</span></span>
                <span class="csel-opt-desc">Версия индекса, totalTracks, searchMode, idBloom, urlBloom</span>
              </span>
              <span class="csel-check">✓</span>
            </button>
            <button type="button" class="csel-option" data-value="ep-track-sc" data-badge="CDN" data-badge-cls="badge-cdn" data-label="/v1/tracks/sc/<00..99>/<sc_id>.lrc — Прямой O(1) файл .lrc">
              <span class="csel-opt-main">
                <span class="csel-opt-top"><span class="badge badge-cdn">CDN</span><span class="csel-opt-path">/v1/tracks/sc/&lt;00..99&gt;/&lt;sc_id&gt;.lrc</span></span>
                <span class="csel-opt-desc">Прямое скачивание .lrc по SoundCloud Track ID (шард по 2 последним цифрам)</span>
              </span>
              <span class="csel-check">✓</span>
            </button>
            <button type="button" class="csel-option" data-value="ep-track-custom" data-badge="CDN" data-badge-cls="badge-cdn" data-label="/v1/tracks/custom/<00..ff>/<slug>-<hash>.lrc — Фоллбек без sc_id">
              <span class="csel-opt-main">
                <span class="csel-opt-top"><span class="badge badge-cdn">CDN</span><span class="csel-opt-path">/v1/tracks/custom/&lt;00..ff&gt;/&lt;slug&gt;-&lt;hash&gt;.lrc</span></span>
                <span class="csel-opt-desc">Фоллбек-хранилище для треков без числового sc_id</span>
              </span>
              <span class="csel-check">✓</span>
            </button>
            <button type="button" class="csel-option" data-value="ep-by-url" data-badge="CDN" data-badge-cls="badge-cdn" data-label="/v1/by-url/<00..ff>.json — 256 шардов по SoundCloud URL">
              <span class="csel-opt-main">
                <span class="csel-opt-top"><span class="badge badge-cdn">CDN</span><span class="csel-opt-path">/v1/by-url/&lt;00..ff&gt;.json</span></span>
                <span class="csel-opt-desc">Поиск пути .lrc по нормализованному пути SoundCloud (user/slug)</span>
              </span>
              <span class="csel-check">✓</span>
            </button>
            <button type="button" class="csel-option" data-value="ep-catalog" data-badge="CDN" data-badge-cls="badge-cdn" data-label="/v1/search/catalog.json — Tier 1 каталог (<= 2000 треков)">
              <span class="csel-opt-main">
                <span class="csel-opt-top"><span class="badge badge-cdn">CDN</span><span class="csel-opt-path">/v1/search/catalog.json</span></span>
                <span class="csel-opt-desc">Компактный индекс всех треков при searchMode = "compact"</span>
              </span>
              <span class="csel-check">✓</span>
            </button>
            <button type="button" class="csel-option" data-value="ep-buckets" data-badge="CDN" data-badge-cls="badge-cdn" data-label="/v1/search/buckets/<00..ff>.json — Tier 2 шарды (> 2000 треков)">
              <span class="csel-opt-main">
                <span class="csel-opt-top"><span class="badge badge-cdn">CDN</span><span class="csel-opt-path">/v1/search/buckets/&lt;00..ff&gt;.json</span></span>
                <span class="csel-opt-desc">256 шардов инвертированного индекса по словам/транслиту</span>
              </span>
              <span class="csel-check">✓</span>
            </button>

            <div class="csel-group-label">Публикация PR (Cloudflare Worker)</div>
            <button type="button" class="csel-option" data-value="ep-worker-pr" data-badge="POST" data-badge-cls="badge-post" data-label="/v1/submit · /v1/health · /v1/turnstile · /v1/challenge">
              <span class="csel-opt-main">
                <span class="csel-opt-top"><span class="badge badge-post">POST</span><span class="csel-opt-path">/v1/submit</span></span>
                <span class="csel-opt-desc">Создание Pull Request в lyrics-db (Turnstile/PoW + валидация LRC)</span>
              </span>
              <span class="csel-check">✓</span>
            </button>
          </div>
        </div>
        <button id="ep-toggle-all" class="btn-ghost" type="button">Показать все</button>
      </div>

      <!-- Endpoint cards -->
      <article class="ep-card is-visible" id="ep-search-track">
        <div class="ep-head">
          <div class="row"><span class="badge badge-get">GET</span><span class="ep-url">https://soundlyrics-db-gateway.fullfunny360.workers.dev/searchTrack/q=&lt;запрос&gt;</span></div>
        </div>
        <p>Публичный поиск по названию, исполнителю или обоим полям сразу (достаточно передать что-то одно). Понимает кириллицу и латинский транслит. Также работает в query-формате <code>/searchTrack?q=...&amp;artist=...&amp;title=...&amp;limit=10</code>.</p>
        <table>
          <thead><tr><th>Параметр</th><th>Обязателен</th><th>Описание</th></tr></thead>
          <tbody>
            <tr><td><code>q</code> (в пути <code>/searchTrack/q=...</code> или query)</td><td>Один из <code>q</code> / <code>artist</code> / <code>title</code></td><td>Свободный запрос: только название, только автор или оба (2–150 символов).</td></tr>
            <tr><td><code>artist</code> (query)</td><td>Нет</td><td>Имя исполнителя (можно передавать отдельно без <code>title</code>).</td></tr>
            <tr><td><code>title</code> (query)</td><td>Нет</td><td>Название трека (можно передавать отдельно без <code>artist</code>).</td></tr>
            <tr><td><code>limit</code> (query)</td><td>Нет</td><td>Максимум результатов: <code>1..25</code> (по умолчанию <code>10</code>).</td></tr>
          </tbody>
        </table>
        <div class="code-wrap"><button class="copy-btn" type="button">Копировать</button><pre>GET https://soundlyrics-db-gateway.fullfunny360.workers.dev/searchTrack/q=scally%20milano

{
  "ok": true,
  "query": "scally milano",
  "total": 1,
  "indexVersion": "${version}",
  "searchMode": "${searchMode}",
  "results": [
    {
      "id": "sc:2445565401",
      "scId": "2445565401",
      "artist": "3goth2002, scally milano",
      "title": "похуй",
      "duration": 100,
      "author": "temakyni",
      "soundcloudUrl": "https://soundcloud.com/lllll3l/scally-milano-feat-3goth2002",
      "path": "/v1/tracks/sc/01/2445565401.lrc",
      "lrcUrl": "https://crone720.github.io/SoundLyrics/v1/tracks/sc/01/2445565401.lrc",
      "score": 84.5
    }
  ]
}</pre></div>
        <div class="ep-meta-grid">
          <div class="ep-meta-box"><strong>Рейтлимит</strong>Мягкий анти-флуд: <code>120 запросов / мин</code> с IP (открыт для всех, без ключей). Заголовки <code>X-RateLimit-Limit</code> / <code>X-RateLimit-Remaining</code>.</div>
          <div class="ep-meta-box"><strong>Коды ошибок</strong><code>400 BAD_QUERY</code> · <code>400 QUERY_TOO_LONG</code> · <code>429 RATE_LIMITED</code> · <code>502 UPSTREAM_UNAVAILABLE</code></div>
        </div>
      </article>

      <article class="ep-card" id="ep-manifest">
        <div class="ep-head">
          <div class="row"><span class="badge badge-get">GET</span><span class="badge badge-cdn">CDN</span><span class="ep-url">https://crone720.github.io/SoundLyrics/v1/manifest.json</span></div>
        </div>
        <p>Точка входа CDN. Возвращает текущую версию базы, число треков, режим поиска (<code>compact</code> / <code>sharded</code>) и два Bloom-фильтра (<code>idBloom</code>, <code>urlBloom</code>), позволяющих проверить наличие трека локально за &lt;0.1 мс без 404.</p>
        <div class="code-wrap"><button class="copy-btn" type="button">Копировать</button><pre>{
  "schema": 1,
  "version": "${version}",
  "updatedAt": "${manifest.updatedAt}",
  "totalTracks": ${catalog.length},
  "searchMode": "${searchMode}",
  "compactThreshold": ${COMPACT_SEARCH_LIMIT},
  "idBloom": { "bits": ${manifest.idBloom.bits}, "k": ${manifest.idBloom.k}, "data": "&lt;base64&gt;" },
  "urlBloom": { "bits": ${manifest.urlBloom.bits}, "k": ${manifest.urlBloom.k}, "data": "&lt;base64&gt;" }
}</pre></div>
        <div class="ep-meta-grid">
          <div class="ep-meta-box"><strong>Рейтлимит</strong><span style="color:var(--ok);">Без жёстких лимитов</span> (GitHub Pages Fastly CDN). Поддерживает <code>If-None-Match</code> (ETag).</div>
          <div class="ep-meta-box"><strong>Коды ошибок</strong><code>304 Not Modified</code> (кеш актуален) · <code>404 Not Found</code></div>
        </div>
      </article>

      <article class="ep-card" id="ep-track-sc">
        <div class="ep-head">
          <div class="row"><span class="badge badge-get">GET</span><span class="badge badge-cdn">CDN</span><span class="ep-url">https://crone720.github.io/SoundLyrics/v1/tracks/sc/&lt;00..99&gt;/&lt;sc_id&gt;.lrc</span></div>
        </div>
        <p>Прямое O(1) получение файла <code>.lrc</code> по SoundCloud Track ID. Папка шарда — последние 2 цифры ID (<code>String(scId).slice(-2).padStart(2, '0')</code>). Опционально передавайте <code>?v=&lt;manifest.version&gt;</code> для сброса кеша.</p>
        <div class="code-wrap"><button class="copy-btn" type="button">Копировать</button><pre>[ti:похуй]
[ar:3goth2002, scally milano]
[length:01:40]
[by:temakyni]
[sc_id:2445565401]
[sc_url:https://soundcloud.com/lllll3l/scally-milano-feat-3goth2002]
[sc_duration:100]

[00:12.34]Первая строка текста...</pre></div>
        <div class="ep-meta-grid">
          <div class="ep-meta-box"><strong>Рейтлимит</strong><span style="color:var(--ok);">Без жёстких лимитов</span> (публичный CDN).</div>
          <div class="ep-meta-box"><strong>Коды ошибок</strong><code>404 Not Found</code> (трека нет в базе — сначала проверяйте <code>idBloom</code>).</div>
        </div>
      </article>

      <article class="ep-card" id="ep-track-custom">
        <div class="ep-head">
          <div class="row"><span class="badge badge-get">GET</span><span class="badge badge-cdn">CDN</span><span class="ep-url">https://crone720.github.io/SoundLyrics/v1/tracks/custom/&lt;00..ff&gt;/&lt;slug&gt;-&lt;hash8&gt;.lrc</span></div>
        </div>
        <p>Фоллбек-хранилище для треков без числового <code>sc_id</code>. Точный путь <code>p</code> возвращается из <code>/v1/by-url/&lt;hh&gt;.json</code>, <code>catalog.json</code> или <code>/searchTrack</code>.</p>
        <div class="ep-meta-grid">
          <div class="ep-meta-box"><strong>Рейтлимит</strong><span style="color:var(--ok);">Без жёстких лимитов</span> (публичный CDN).</div>
          <div class="ep-meta-box"><strong>Коды ошибок</strong><code>404 Not Found</code></div>
        </div>
      </article>

      <article class="ep-card" id="ep-by-url">
        <div class="ep-head">
          <div class="row"><span class="badge badge-get">GET</span><span class="badge badge-cdn">CDN</span><span class="ep-url">https://crone720.github.io/SoundLyrics/v1/by-url/&lt;00..ff&gt;.json</span></div>
        </div>
        <p>256 шардов соответствия нормализованного пути SoundCloud (<code>user/track</code> в нижнем регистре без query) &rarr; относительный путь <code>.lrc</code>. Номер шарда вычисляется через <code>shardHex(normPath)</code>.</p>
        <div class="code-wrap"><button class="copy-btn" type="button">Копировать</button><pre>{
  "lllll3l/scally-milano-feat-3goth2002": "tracks/sc/01/2445565401.lrc"
}</pre></div>
        <div class="ep-meta-grid">
          <div class="ep-meta-box"><strong>Рейтлимит</strong><span style="color:var(--ok);">Без жёстких лимитов</span> (публичный CDN).</div>
          <div class="ep-meta-box"><strong>Коды ошибок</strong><code>404 Not Found</code> (пустой шард — проверяйте <code>urlBloom</code> перед запросом).</div>
        </div>
      </article>

      <article class="ep-card" id="ep-catalog">
        <div class="ep-head">
          <div class="row"><span class="badge badge-get">GET</span><span class="badge badge-cdn">CDN</span><span class="ep-url">https://crone720.github.io/SoundLyrics/v1/search/catalog.json</span></div>
        </div>
        <p><strong>Tier 1</strong> (активен при <code>searchMode: "compact"</code>, до ${COMPACT_SEARCH_LIMIT} треков). Полный компактный каталог всех треков для мгновенного локального поиска (~25 КБ gzip на 1000 треков).</p>
        <div class="code-wrap"><button class="copy-btn" type="button">Копировать</button><pre>{
  "schema": 1,
  "tracks": [
    { "id": "sc:2445565401", "scId": "2445565401", "p": "tracks/sc/01/2445565401.lrc", "t": "похуй", "a": "3goth2002, scally milano", "d": 100, "by": "temakyni", "u": "lllll3l/scally-milano-feat-3goth2002", "s": "line", "h": "ecaac45400" }
  ]
}</pre></div>
        <div class="ep-meta-grid">
          <div class="ep-meta-box"><strong>Рейтлимит</strong><span style="color:var(--ok);">Без жёстких лимитов</span> (публичный CDN).</div>
          <div class="ep-meta-box"><strong>Коды ошибок</strong><code>404 Not Found</code> (когда база перешла в Tier 2 <code>sharded</code>).</div>
        </div>
      </article>

      <article class="ep-card" id="ep-buckets">
        <div class="ep-head">
          <div class="row"><span class="badge badge-get">GET</span><span class="badge badge-cdn">CDN</span><span class="ep-url">https://crone720.github.io/SoundLyrics/v1/search/buckets/&lt;00..ff&gt;.json</span></div>
        </div>
        <p><strong>Tier 2</strong> (активен при <code>searchMode: "sharded"</code>, &gt; ${COMPACT_SEARCH_LIMIT} треков). 256 шардов инвертированного индекса по нормализованным и транслитерированным токенам.</p>
        <div class="code-wrap"><button class="copy-btn" type="button">Копировать</button><pre>{
  "schema": 1,
  "tracks": [ { "id": "sc:2445565401", "p": "tracks/sc/01/2445565401.lrc", "t": "похуй", "a": "3goth2002, scally milano", "d": 100 } ],
  "index": { "scally": [0], "milano": [0], "pohui": [0] }
}</pre></div>
        <div class="ep-meta-grid">
          <div class="ep-meta-box"><strong>Рейтлимит</strong><span style="color:var(--ok);">Без жёстких лимитов</span> (публичный CDN).</div>
          <div class="ep-meta-box"><strong>Коды ошибок</strong><code>404 Not Found</code> (в бакете нет токенов).</div>
        </div>
      </article>

      <article class="ep-card" id="ep-worker-pr">
        <div class="ep-head">
          <div class="row"><span class="badge badge-post">POST</span><span class="ep-url">https://soundlyrics-db-gateway.fullfunny360.workers.dev/v1/submit</span></div>
        </div>
        <p>Создание Pull Request с новым или обновлённым <code>.lrc</code> в ветку <code>lyrics-db</code>. Вспомогательные роуты: <code>GET /v1/health</code>, <code>GET /v1/challenge</code> (PoW), <code>GET /v1/turnstile</code> (виджет капчи).</p>
        <div class="code-wrap"><button class="copy-btn" type="button">Копировать</button><pre>{
  "track": { "title": "похуй", "artist": "3goth2002, scally milano", "scId": "2445565401", "scUrl": "https://soundcloud.com/...", "duration": 100 },
  "lrc": "[00:12.00]Строка 1\\n[00:16.00]Строка 2\\n[00:20.00]Строка 3",
  "author": "temakyni",
  "note": "Комментарий к PR",
  "turnstileToken": "..."
}</pre></div>
        <div class="ep-meta-grid">
          <div class="ep-meta-box"><strong>Рейтлимит (только на запись PR)</strong><code>25 PR / час</code> и <code>100 PR / сутки</code> с IP · <code>5 PR / трек / сутки</code> · <code>300 PR / сутки</code> глобально.</div>
          <div class="ep-meta-box"><strong>Коды ошибок</strong><code>400 INVALID_TURNSTILE / INVALID_POW / VALIDATION_ERROR</code> · <code>409 OPEN_PR_EXISTS / IDENTICAL_CONTENT</code> · <code>413 PAYLOAD_TOO_LARGE</code> · <code>429 RATE_LIMITED</code> · <code>502 GITHUB_ERROR</code></div>
        </div>
      </article>
    </section>

    <section class="card">
      <h2>Живой тестер поиска (<code>/searchTrack/q=</code>)</h2>
      <p>Введите только название, только автора или всё вместе — получите прямую ссылку <code>/v1/tracks/sc/&lt;00..99&gt;/&lt;sc_id&gt;.lrc</code> и JSON ответа.</p>
      <div class="row">
        <input id="live-q" class="input" type="text" placeholder="Например: scally milano, похуй, rwr..." />
        <button id="live-btn" class="btn" type="button">Найти</button>
      </div>
      <div id="live-out" style="margin-top:10px;"></div>
    </section>

    <section class="card">
      <h2>Алгоритмы шардирования и поиска по CDN</h2>
      <div class="callout">
        Для быстрого поиска из любого приложения достаточно дергать <code>GET /searchTrack/q=...</code>. А если вы хотите читать статический CDN напрямую (0 нагрузки на Worker) — используйте алгоритмы ниже.
      </div>

      <h3>1. Хэш FNV-1a 32-bit и вычисление шарда (<code>00..ff</code>)</h3>
      <div class="code-wrap"><button class="copy-btn" type="button">Копировать</button><pre>const utf8 = new TextEncoder();

function fnv1a32(str, seed = 2166136261) {
  const bytes = utf8.encode(String(str));
  let h = seed &gt;&gt;&gt; 0;
  for (let i = 0; i &lt; bytes.length; i++) {
    h ^= bytes[i];
    h = Math.imul(h, 16777619) &gt;&gt;&gt; 0;
  }
  return h &gt;&gt;&gt; 0;
}

// 2-символьный hex-шард для /v1/by-url/&lt;hh&gt;.json и /v1/search/buckets/&lt;hh&gt;.json
function shardHex(key) {
  return (fnv1a32(key) &amp; 0xff).toString(16).padStart(2, '0');
}</pre></div>

      <h3>2. O(1) поиск по SoundCloud Track ID + проверка Bloom-фильтра</h3>
      <div class="code-wrap"><button class="copy-btn" type="button">Копировать</button><pre>function bloomHas(bloom, key) {
  const bin = atob(bloom.data);
  const bytes = Uint8Array.from(bin, (c) =&gt; c.charCodeAt(0));
  const h1 = fnv1a32(key, 2166136261);
  const h2 = (fnv1a32(key, (2166136261 ^ 0x9e3779b9) &gt;&gt;&gt; 0) | 1) &gt;&gt;&gt; 0;
  for (let i = 0; i &lt; bloom.k; i++) {
    const bit = ((h1 + Math.imul(i, h2)) &gt;&gt;&gt; 0) % bloom.bits;
    if ((bytes[bit &gt;&gt;&gt; 3] &amp; (1 &lt;&lt; (bit &amp; 7))) === 0) return false;
  }
  return true;
}

// 1) Скачайте /v1/manifest.json (кешируйте с ETag)
// 2) Если bloomHas(manifest.idBloom, String(scId)) === false → трека точно нет (0 запросов!)
// 3) Если true → прямой путь по последним 2 цифрам scId:
const shard2 = String(scId).slice(-2).padStart(2, '0');
const lrcUrl = \`https://crone720.github.io/SoundLyrics/v1/tracks/sc/\${shard2}/\${scId}.lrc?v=\${manifest.version}\`;</pre></div>

      <h3>3. Шардированный поиск по названию и автору (Tier 1 &rarr; Tier 2)</h3>
      <ol style="color:var(--muted);padding-left:20px;margin:6px 0 10px;font-size:14px;">
        <li>Нормализуйте строку: <code>NFKC &rarr; lowerCase &rarr; ё&rarr;е &rarr; NFD без диакритики &rarr; только буквы/цифры</code> и разбейте на токены длиной &ge; 2 (плюс латинский транслит для кириллицы и каны).</li>
        <li>При <code>manifest.searchMode === "compact"</code> скачайте <code>/v1/search/catalog.json</code> и фильтруйте локально.</li>
        <li>При <code>manifest.searchMode === "sharded"</code> выберите 2–4 самых информативных токена (не стоп-слова), вычислите <code>shardHex(token)</code>, параллельно загрузите до 4 файлов <code>/v1/search/buckets/&lt;hh&gt;.json</code> и объедините кандидатов из <code>bucket.index[token]</code>.</li>
        <li>Скачайте итоговый файл по <code>https://crone720.github.io/SoundLyrics/v1/&lt;track.p&gt;</code>.</li>
      </ol>
    </section>

    <section class="card">
      <h2>Сводная таблица рейтлимитов и ошибок</h2>
      <table>
        <thead><tr><th>Категория</th><th>Лимит</th><th>Коды ошибок</th></tr></thead>
        <tbody>
          <tr><td><strong>GitHub Pages CDN</strong> (<code>/v1/**</code>)</td><td><strong style="color:var(--ok);">Без жёстких лимитов</strong> (открытое чтение для всех)</td><td><code>304</code> (кеш актуален), <code>404</code> (файл/шард отсутствует)</td></tr>
          <tr><td><strong>Публичный поиск</strong> (<code>GET /searchTrack/q=...</code>)</td><td>Мягкий анти-флуд: <code>120 запросов / мин</code> с IP</td><td><code>400 BAD_QUERY</code>, <code>400 QUERY_TOO_LONG</code>, <code>429 RATE_LIMITED</code>, <code>502 UPSTREAM_UNAVAILABLE</code></td></tr>
          <tr><td><strong>Публикация PR</strong> (<code>POST /v1/submit</code>)</td><td><code>25 PR / час</code>, <code>100 PR / сутки</code> с IP, <code>5 PR / трек / сутки</code></td><td><code>400 VALIDATION_ERROR / INVALID_TURNSTILE / INVALID_POW</code>, <code>409 OPEN_PR_EXISTS / IDENTICAL_CONTENT</code>, <code>413</code>, <code>429</code>, <code>502</code></td></tr>
        </tbody>
      </table>
    </section>
  </div>

  <script>
    (function () {
      const WORKER_BASE = 'https://soundlyrics-db-gateway.fullfunny360.workers.dev';
      const PAGES_BASE = new URL('./v1/', window.location.href).href.replace(/\\/+$/, '');

      // Custom MD3 dropdown controller
      const dropdown = document.getElementById('ep-dropdown');
      const trigger = document.getElementById('ep-trigger');
      const triggerBadge = document.getElementById('ep-trigger-badge');
      const triggerText = document.getElementById('ep-trigger-text');
      const options = Array.from(document.querySelectorAll('.csel-option'));
      const toggleAllBtn = document.getElementById('ep-toggle-all');
      const cards = Array.from(document.querySelectorAll('.ep-card'));
      let allShown = false;

      function closeDropdown() {
        dropdown.classList.remove('is-open');
        trigger.setAttribute('aria-expanded', 'false');
      }

      function selectEndpoint(val, optEl) {
        allShown = false;
        toggleAllBtn.textContent = 'Показать все';
        options.forEach((o) => o.classList.toggle('is-selected', o.dataset.value === val));
        cards.forEach((c) => c.classList.toggle('is-visible', c.id === val));
        if (optEl) {
          triggerBadge.textContent = optEl.dataset.badge || 'GET';
          triggerBadge.className = 'badge ' + (optEl.dataset.badgeCls || 'badge-get');
          triggerText.textContent = optEl.dataset.label || '';
        }
        closeDropdown();
      }

      trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        const next = !dropdown.classList.contains('is-open');
        dropdown.classList.toggle('is-open', next);
        trigger.setAttribute('aria-expanded', String(next));
      });

      options.forEach((opt) => {
        opt.addEventListener('click', () => selectEndpoint(opt.dataset.value, opt));
      });

      document.addEventListener('click', (e) => {
        if (!dropdown.contains(e.target)) closeDropdown();
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeDropdown();
      });

      toggleAllBtn.addEventListener('click', () => {
        allShown = !allShown;
        if (allShown) {
          cards.forEach((c) => c.classList.add('is-visible'));
          toggleAllBtn.textContent = 'Свернуть';
        } else {
          const activeOpt = options.find((o) => o.classList.contains('is-selected')) || options[0];
          selectEndpoint(activeOpt.dataset.value, activeOpt);
        }
      });

      // Copy buttons for code blocks
      document.querySelectorAll('.copy-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const pre = btn.parentElement.querySelector('pre');
          if (!pre) return;
          try {
            await navigator.clipboard.writeText(pre.textContent);
            const old = btn.textContent;
            btn.textContent = 'Скопировано ✓';
            setTimeout(() => { btn.textContent = old; }, 1400);
          } catch (e) {}
        });
      });

      // Live search playground
      const qInput = document.getElementById('live-q');
      const qBtn = document.getElementById('live-btn');
      const outEl = document.getElementById('live-out');

      function esc(s) {
        return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      }

      async function runLiveSearch() {
        const q = qInput.value.trim();
        if (q.length < 2) {
          outEl.innerHTML = '<p style="color:var(--warn);">Введите минимум 2 символа.</p>';
          return;
        }
        outEl.innerHTML = '<p>Поиск...</p>';
        const apiUrl = WORKER_BASE + '/searchTrack/q=' + encodeURIComponent(q);

        try {
          const res = await fetch(apiUrl);
          if (res.ok) {
            renderLiveResults(await res.json(), apiUrl);
            return;
          }
          if (res.status === 429 || res.status === 400) {
            const errData = await res.json().catch(() => ({}));
            outEl.innerHTML = '<p style="color:var(--err);">' + esc(errData.error || ('HTTP ' + res.status)) + '</p>';
            return;
          }
        } catch (e) {}

        try {
          const catRes = await fetch(PAGES_BASE + '/search/catalog.json');
          const cat = await catRes.json();
          const needle = q.toLowerCase();
          const matches = (cat.tracks || []).filter((t) =>
            (t.a + ' ' + t.t + ' ' + (t.by || '')).toLowerCase().includes(needle)
          ).map((t) => ({
            id: t.id, scId: t.scId, artist: t.a, title: t.t, duration: t.d, author: t.by,
            path: '/v1/' + t.p, lrcUrl: PAGES_BASE + '/' + t.p
          }));
          renderLiveResults({ ok: true, query: q, total: matches.length, results: matches }, PAGES_BASE + '/search/catalog.json (CDN fallback)');
        } catch (err) {
          outEl.innerHTML = '<p style="color:var(--err);">Не удалось выполнить поиск.</p>';
        }
      }

      function renderLiveResults(data, usedUrl) {
        const list = Array.isArray(data.results) ? data.results : [];
        if (list.length === 0) {
          outEl.innerHTML = '<p>Ничего не найдено по запросу <code>' + esc(data.query) + '</code>.</p>';
          return;
        }
        const itemsHtml = list.map((r) =>
          '<div class="search-res-item">' +
            '<div><strong>' + esc(r.artist) + ' — ' + esc(r.title) + '</strong>' +
            '<div style="font-size:12px;color:var(--muted);"><code>' + esc(r.path) + '</code>' + (r.author ? ' · by ' + esc(r.author) : '') + '</div></div>' +
            '<a class="pill-link" href="' + esc(r.lrcUrl) + '" target="_blank" rel="noopener">Открыть .lrc &nearr;</a>' +
          '</div>'
        ).join('');
        outEl.innerHTML =
          '<div style="font-size:12px;color:var(--muted);margin-bottom:6px;">Запрос: <code>' + esc(usedUrl) + '</code> · Найдено: <strong>' + list.length + '</strong></div>' +
          itemsHtml +
          '<details style="margin-top:10px;"><summary style="cursor:pointer;font-size:12.5px;color:var(--accent);">Показать JSON ответа</summary><pre>' +
          esc(JSON.stringify(data, null, 2)) + '</pre></details>';
      }

      qBtn.addEventListener('click', runLiveSearch);
      qInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') runLiveSearch(); });
    })();
  </script>
</body>
</html>
`;

  fs.writeFileSync(path.join(outDir, 'index.html'), indexHtml, 'utf8');
  fs.writeFileSync(path.join(outDir, 'docs.html'), docsHtml, 'utf8');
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
