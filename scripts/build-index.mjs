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

  // Interactive CDN & API documentation page for GitHub Pages root
  const html = `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>SoundLyrics Community DB — Public CDN & Search API</title>
  <style>
    :root {
      --bg: #121016;
      --surface: #1d1b22;
      --surface-2: #27242e;
      --border: rgba(255,255,255,0.11);
      --text: #ece6f0;
      --muted: #b8b1c2;
      --accent: #d0bcff;
      --accent-bg: rgba(208,188,255,0.14);
      --ok: #9be8b8;
      --warn: #ffd599;
      --err: #ffb4ab;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.55;
      padding: 28px 16px 64px;
    }
    .container { max-width: 960px; margin: 0 auto; display: flex; flex-direction: column; gap: 18px; }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 18px;
      padding: 20px 22px;
    }
    h1 { margin: 0 0 8px; font-size: 24px; }
    h2 { margin: 0 0 12px; font-size: 18px; }
    h3 { margin: 14px 0 6px; font-size: 15px; color: var(--accent); }
    p { margin: 6px 0 10px; color: var(--muted); }
    a { color: var(--accent); text-decoration: none; }
    a:hover { text-decoration: underline; }
    code {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      background: var(--surface-2);
      padding: 2px 6px;
      border-radius: 6px;
      color: var(--accent);
      font-size: 0.9em;
    }
    pre {
      margin: 8px 0 12px;
      padding: 12px 14px;
      border-radius: 12px;
      background: #141219;
      border: 1px solid var(--border);
      overflow-x: auto;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 12.5px;
      line-height: 1.5;
      color: #e6def5;
    }
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
      gap: 10px;
      margin: 14px 0;
    }
    .stat-box {
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 10px 12px;
    }
    .stat-label { font-size: 11.5px; color: var(--muted); }
    .stat-val { font-size: 16px; font-weight: 700; color: var(--text); margin-top: 2px; word-break: break-all; }
    .row { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
    .select, .input {
      flex: 1;
      min-width: 220px;
      padding: 10px 12px;
      border-radius: 12px;
      border: 1px solid var(--border);
      background: var(--surface-2);
      color: var(--text);
      font-size: 14px;
      outline: none;
    }
    .select:focus, .input:focus { border-color: var(--accent); }
    .btn {
      padding: 10px 16px;
      border-radius: 12px;
      border: none;
      background: var(--accent);
      color: #2c1758;
      font-weight: 700;
      font-size: 13.5px;
      cursor: pointer;
    }
    .btn:hover { filter: brightness(1.06); }
    .btn-ghost {
      padding: 9px 13px;
      border-radius: 12px;
      border: 1px solid var(--border);
      background: var(--surface-2);
      color: var(--text);
      font-weight: 600;
      font-size: 13px;
      cursor: pointer;
    }
    .badge {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 11.5px;
      font-weight: 700;
      margin-right: 6px;
    }
    .badge-get { background: rgba(155,232,184,0.16); color: var(--ok); }
    .badge-post { background: rgba(255,213,153,0.18); color: var(--warn); }
    .badge-cdn { background: var(--accent-bg); color: var(--accent); }
    .ep-card {
      display: none;
      margin-top: 14px;
      padding: 16px;
      border-radius: 14px;
      background: #17151c;
      border: 1px solid var(--border);
    }
    .ep-card.is-visible { display: block; }
    .ep-title { font-size: 15px; font-weight: 700; margin-bottom: 8px; display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
    table { width: 100%; border-collapse: collapse; margin: 10px 0; font-size: 13px; }
    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--border); vertical-align: top; }
    th { color: var(--muted); font-weight: 600; font-size: 12px; }
    .search-res-item {
      padding: 10px 12px;
      border-radius: 12px;
      background: var(--surface-2);
      border: 1px solid var(--border);
      margin-top: 8px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }
    .note {
      padding: 10px 12px;
      border-radius: 12px;
      background: var(--accent-bg);
      border: 1px solid rgba(208,188,255,0.28);
      font-size: 13px;
      color: var(--text);
      margin: 10px 0;
    }
  </style>
</head>
<body>
  <div class="container">
    <section class="card">
      <h1>SoundLyrics Community Lyrics DB</h1>
      <p>Открытый статический CDN и публичный API поиска пользовательских <code>.lrc</code> текстов для SoundCloud. Любой разработчик или клиент может свободно искать и читать тексты без API-ключей.</p>
      <div class="stats-grid">
        <div class="stat-box"><div class="stat-label">Треков в базе</div><div class="stat-val">${catalog.length}</div></div>
        <div class="stat-box"><div class="stat-label">Режим индекса</div><div class="stat-val">${searchMode}</div></div>
        <div class="stat-box"><div class="stat-label">Версия индекса</div><div class="stat-val" style="font-size:13px;">${version}</div></div>
        <div class="stat-box"><div class="stat-label">Обновлено (UTC)</div><div class="stat-val" style="font-size:13px;">${manifest.updatedAt.replace('T', ' ').slice(0, 19)}</div></div>
      </div>
      <div class="row" style="font-size:13px;">
        <a href="./v1/manifest.json">v1/manifest.json</a> ·
        <a href="./v1/search/catalog.json">v1/search/catalog.json</a> ·
        <a href="https://github.com/Crone720/SoundLyrics/tree/lyrics-db">Ветка lyrics-db на GitHub</a> ·
        <a href="https://soundlyrics-db-gateway.fullfunny360.workers.dev/v1/health">Статус Worker API</a>
      </div>
    </section>

    <section class="card">
      <h2>Живой поиск треков (<code>/searchTrack/q=</code>)</h2>
      <p>Можно ввести только название, только автора или всё вместе — вернётся прямая ссылка на <code>/v1/tracks/sc/&lt;00..99&gt;/&lt;sc_id&gt;.lrc</code>.</p>
      <div class="row">
        <input id="live-q" class="input" type="text" placeholder="Например: scally milano, похуй, ван хельсинг..." />
        <button id="live-btn" class="btn" type="button">Найти</button>
      </div>
      <div id="live-out" style="margin-top:10px;"></div>
    </section>

    <section class="card">
      <h2>Эндпоинты CDN и API</h2>
      <p>Раскройте список ниже, чтобы посмотреть параметры, формат ответа, рейтлимиты и коды ошибок любого эндпоинта.</p>
      <div class="row">
        <select id="ep-select" class="select" aria-label="Выберите эндпоинт CDN или API">
          <option value="">— Раскройте меню и выберите эндпоинт —</option>
          <option value="ALL">Показать все эндпоинты сразу</option>
          <optgroup label="Публичный поиск (Cloudflare Worker)">
            <option value="ep-search-track">GET /searchTrack/q=&lt;запрос&gt; — Поиск по названию и/или автору</option>
          </optgroup>
          <optgroup label="GitHub Pages CDN (открытое чтение без жёстких лимитов)">
            <option value="ep-manifest">GET /v1/manifest.json — Манифест, версия, Bloom-фильтры</option>
            <option value="ep-track-sc">GET /v1/tracks/sc/&lt;00..99&gt;/&lt;sc_id&gt;.lrc — Прямой O(1) файл .lrc</option>
            <option value="ep-track-custom">GET /v1/tracks/custom/&lt;00..ff&gt;/&lt;slug&gt;-&lt;hash&gt;.lrc — Фоллбек без sc_id</option>
            <option value="ep-by-url">GET /v1/by-url/&lt;00..ff&gt;.json — 256 шардов поиска по SoundCloud URL</option>
            <option value="ep-catalog">GET /v1/search/catalog.json — Tier 1 каталог (&le; 2000 треков)</option>
            <option value="ep-buckets">GET /v1/search/buckets/&lt;00..ff&gt;.json — Tier 2 шардированный индекс (&gt; 2000 треков)</option>
          </optgroup>
          <optgroup label="Публикация текстов (Cloudflare Worker PR Gateway)">
            <option value="ep-worker-pr">GET /v1/health · /v1/challenge · /v1/turnstile · POST /v1/submit</option>
          </optgroup>
        </select>
        <button id="ep-toggle-all" class="btn-ghost" type="button">Показать все</button>
      </div>

      <!-- 1. /searchTrack -->
      <article class="ep-card" id="ep-search-track">
        <div class="ep-title">
          <span class="badge badge-get">GET</span>
          <code>https://soundlyrics-db-gateway.fullfunny360.workers.dev/searchTrack/q=&lt;запрос&gt;</code>
        </div>
        <p>Публичный поиск по названию трека, исполнителю или обоим полям (поддерживает кириллицу и транслит). Также работает в стандартном формате <code>/searchTrack?q=...&amp;artist=...&amp;title=...&amp;limit=10</code>.</p>
        <table>
          <thead><tr><th>Параметр</th><th>Обязателен</th><th>Описание</th></tr></thead>
          <tbody>
            <tr><td><code>q</code> (в пути <code>/searchTrack/q=...</code> или query)</td><td>Один из <code>q</code> / <code>artist</code> / <code>title</code></td><td>Свободный запрос: название, автор или «автор название» (2–150 символов).</td></tr>
            <tr><td><code>artist</code> (query)</td><td>Нет</td><td>Необязательное имя исполнителя (можно передать отдельно без <code>title</code>).</td></tr>
            <tr><td><code>title</code> (query)</td><td>Нет</td><td>Необязательное название трека (можно передать отдельно без <code>artist</code>).</td></tr>
            <tr><td><code>limit</code> (query)</td><td>Нет</td><td>Количество результатов: <code>1..25</code> (по умолчанию <code>10</code>).</td></tr>
          </tbody>
        </table>
        <pre>GET https://soundlyrics-db-gateway.fullfunny360.workers.dev/searchTrack/q=scally%20milano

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
}</pre>
        <p><strong>Рейтлимит</strong>: мягкий — <code>120 запросов / минуту</code> с одного IP (заголовки <code>X-RateLimit-Limit</code>, <code>X-RateLimit-Remaining</code>). <strong>Ошибки</strong>: <code>400 BAD_QUERY</code>, <code>400 QUERY_TOO_LONG</code>, <code>429 RATE_LIMITED</code>, <code>502 UPSTREAM_UNAVAILABLE</code>.</p>
      </article>

      <!-- 2. /v1/manifest.json -->
      <article class="ep-card" id="ep-manifest">
        <div class="ep-title">
          <span class="badge badge-get">GET</span><span class="badge badge-cdn">CDN</span>
          <code>https://crone720.github.io/SoundLyrics/v1/manifest.json</code>
        </div>
        <p>Точка входа для клиентов CDN. Возвращает актуальную версию индекса, число треков, активный режим поиска (<code>compact</code> или <code>sharded</code>) и два Bloom-фильтра (<code>idBloom</code> и <code>urlBloom</code>) для мгновенной локальной проверки наличия трека без 404.</p>
        <p><strong>Параметры</strong>: отсутствуют. Рекомендуется кешировать с заголовком <code>If-None-Match</code> (ETag → <code>304 Not Modified</code>).</p>
        <pre>{
  "schema": 1,
  "version": "${version}",
  "updatedAt": "${manifest.updatedAt}",
  "totalTracks": ${catalog.length},
  "searchMode": "${searchMode}",
  "compactThreshold": ${COMPACT_SEARCH_LIMIT},
  "idBloom": { "bits": ${manifest.idBloom.bits}, "k": ${manifest.idBloom.k}, "data": "&lt;base64-bitset&gt;" },
  "urlBloom": { "bits": ${manifest.urlBloom.bits}, "k": ${manifest.urlBloom.k}, "data": "&lt;base64-bitset&gt;" }
}</pre>
        <p><strong>Рейтлимит</strong>: без жёстких лимитов (публичный Fastly CDN GitHub Pages). <strong>Ошибки</strong>: <code>304</code> (кеш актуален), <code>404</code> (индекс не опубликован).</p>
      </article>

      <!-- 3. /v1/tracks/sc/... -->
      <article class="ep-card" id="ep-track-sc">
        <div class="ep-title">
          <span class="badge badge-get">GET</span><span class="badge badge-cdn">CDN</span>
          <code>https://crone720.github.io/SoundLyrics/v1/tracks/sc/&lt;00..99&gt;/&lt;sc_id&gt;.lrc</code>
        </div>
        <p>Прямое O(1) скачивание файла <code>.lrc</code> по числовому SoundCloud Track ID. Шард — последние 2 цифры <code>sc_id</code> (например, для <code>2445565401</code> → <code>01</code>).</p>
        <p><strong>Query-параметры</strong>: опционально <code>?v=&lt;manifest.version&gt;</code> для сброса кеша при обновлении трека.</p>
        <pre>[ti:похуй]
[ar:3goth2002, scally milano]
[length:01:40]
[by:temakyni]
[sc_id:2445565401]
[sc_url:https://soundcloud.com/lllll3l/scally-milano-feat-3goth2002]
[sc_duration:100]

[00:12.34]Строка текста...</pre>
        <p><strong>Рейтлимит</strong>: без жёстких лимитов (CDN). <strong>Ошибки</strong>: <code>404 Not Found</code> (трека с таким <code>sc_id</code> нет в базе — сначала проверяйте <code>idBloom</code>).</p>
      </article>

      <!-- 4. /v1/tracks/custom/... -->
      <article class="ep-card" id="ep-track-custom">
        <div class="ep-title">
          <span class="badge badge-get">GET</span><span class="badge badge-cdn">CDN</span>
          <code>https://crone720.github.io/SoundLyrics/v1/tracks/custom/&lt;00..ff&gt;/&lt;slug&gt;-&lt;hash8&gt;.lrc</code>
        </div>
        <p>Фоллбек-хранилище для треков без числового <code>sc_id</code>. Путь <code>p</code> берётся из ответа <code>/v1/by-url/&lt;hh&gt;.json</code>, <code>catalog.json</code> или <code>/searchTrack</code>.</p>
        <p><strong>Рейтлимит</strong>: без жёстких лимитов (CDN). <strong>Ошибки</strong>: <code>404 Not Found</code>.</p>
      </article>

      <!-- 5. /v1/by-url/... -->
      <article class="ep-card" id="ep-by-url">
        <div class="ep-title">
          <span class="badge badge-get">GET</span><span class="badge badge-cdn">CDN</span>
          <code>https://crone720.github.io/SoundLyrics/v1/by-url/&lt;00..ff&gt;.json</code>
        </div>
        <p>256 шардов соответствия нормализованного пути SoundCloud (<code>user/track-slug</code> в нижнем регистре без query-параметров) → относительный путь <code>.lrc</code>. Номер шарда: <code>(fnv1a32(normPath) &amp; 0xff).toString(16).padStart(2, '0')</code>.</p>
        <pre>{
  "lllll3l/scally-milano-feat-3goth2002": "tracks/sc/01/2445565401.lrc"
}</pre>
        <p><strong>Рейтлимит</strong>: без жёстких лимитов (CDN). <strong>Ошибки</strong>: <code>404</code> (если в данном шарде ещё нет ни одного URL — перед запросом проверяйте <code>urlBloom</code>).</p>
      </article>

      <!-- 6. /v1/search/catalog.json -->
      <article class="ep-card" id="ep-catalog">
        <div class="ep-title">
          <span class="badge badge-get">GET</span><span class="badge badge-cdn">CDN</span>
          <code>https://crone720.github.io/SoundLyrics/v1/search/catalog.json</code>
        </div>
        <p><strong>Tier 1</strong> (активен, когда в <code>manifest.json</code> указано <code>searchMode: "compact"</code>, т.е. &le; ${COMPACT_SEARCH_LIMIT} треков). Содержит все метаданные треков в одном компактном JSON (~25 КБ gzip на 1000 треков).</p>
        <pre>{
  "schema": 1,
  "tracks": [
    { "id": "sc:2445565401", "scId": "2445565401", "p": "tracks/sc/01/2445565401.lrc", "t": "похуй", "a": "3goth2002, scally milano", "d": 100, "by": "temakyni", "u": "lllll3l/scally-milano-feat-3goth2002", "s": "line", "h": "ecaac45400" }
  ]
}</pre>
        <p><strong>Рейтлимит</strong>: без жёстких лимитов (CDN). <strong>Ошибки</strong>: <code>404</code> при переходе базы в режим <code>sharded</code> (&gt; ${COMPACT_SEARCH_LIMIT} треков).</p>
      </article>

      <!-- 7. /v1/search/buckets/... -->
      <article class="ep-card" id="ep-buckets">
        <div class="ep-title">
          <span class="badge badge-get">GET</span><span class="badge badge-cdn">CDN</span>
          <code>https://crone720.github.io/SoundLyrics/v1/search/buckets/&lt;00..ff&gt;.json</code>
        </div>
        <p><strong>Tier 2</strong> (активен при <code>searchMode: "sharded"</code>, т.е. &gt; ${COMPACT_SEARCH_LIMIT} треков). 256 шардов инвертированного индекса по словам (нормализованным + транслитерированным). Каждый шард хранит массив <code>tracks</code> и словарь <code>index[token] → [индексы]</code>.</p>
        <pre>{
  "schema": 1,
  "tracks": [ { "id": "sc:2445565401", "p": "tracks/sc/01/2445565401.lrc", "t": "похуй", "a": "3goth2002, scally milano", "d": 100 } ],
  "index": { "scally": [0], "milano": [0], "pohui": [0] }
}</pre>
        <p><strong>Рейтлимит</strong>: без жёстких лимитов (CDN). <strong>Ошибки</strong>: <code>404</code> (если в данном бакете пока нет токенов).</p>
      </article>

      <!-- 8. Worker PR Gateway -->
      <article class="ep-card" id="ep-worker-pr">
        <div class="ep-title">
          <span class="badge badge-post">POST</span>
          <code>https://soundlyrics-db-gateway.fullfunny360.workers.dev/v1/submit</code>
        </div>
        <p>Шлюз создания Pull Request в ветку <code>lyrics-db</code>. Вспомогательные роуты: <code>GET /v1/health</code>, <code>GET /v1/challenge</code> (PoW), <code>GET /v1/turnstile</code> (виджет капчи).</p>
        <p><strong>Тело запроса</strong>: <code>{ track: { title, artist, scId, scUrl, duration }, lrc, author, note, turnstileToken | pow }</code> (макс. 64 КБ LRC, минимум 3 строки с таймкодами).</p>
        <p><strong>Анти-спам лимиты на запись (PR)</strong>: <code>25 PR/час</code> и <code>100 PR/сутки</code> с IP, <code>5 PR/сутки</code> на один трек, <code>300 PR/сутки</code> глобально.</p>
        <p><strong>Ошибки</strong>: <code>400 INVALID_TURNSTILE / INVALID_POW / POW_REPLAY / VALIDATION_ERROR</code>, <code>409 IDENTICAL_CONTENT / OPEN_PR_EXISTS</code>, <code>413 PAYLOAD_TOO_LARGE</code>, <code>429 RATE_LIMITED</code>, <code>502 GITHUB_ERROR</code>.</p>
      </article>
    </section>

    <section class="card">
      <h2>Алгоритмы шардирования и поиска по CDN</h2>
      <div class="note">
        <strong>Совет:</strong> если нужен самый простой поиск по названию/автору — вызывайте <code>GET /searchTrack/q=...</code>. А если вы пишете клиент с прямым доступом к CDN без нагрузки на Worker — используйте алгоритмы ниже.
      </div>

      <h3>1. Базовый хэш FNV-1a 32-bit и номер шарда (<code>00..ff</code>)</h3>
      <pre>const utf8 = new TextEncoder();

function fnv1a32(str, seed = 2166136261) {
  const bytes = utf8.encode(String(str));
  let h = seed &gt;&gt;&gt; 0;
  for (let i = 0; i &lt; bytes.length; i++) {
    h ^= bytes[i];
    h = Math.imul(h, 16777619) &gt;&gt;&gt; 0;
  }
  return h &gt;&gt;&gt; 0;
}

// Шард для /v1/by-url/&lt;hh&gt;.json и /v1/search/buckets/&lt;hh&gt;.json
function shardHex(key) {
  return (fnv1a32(key) &amp; 0xff).toString(16).padStart(2, '0');
}</pre>

      <h3>2. O(1) поиск по SoundCloud Track ID + проверка Bloom-фильтра (0 лишних 404)</h3>
      <pre>function bloomHas(bloom, key) {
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

// 1) Скачиваем manifest.json (кешируем с ETag)
// 2) Проверяем bloomHas(manifest.idBloom, String(scId))
// 3) Если true — вычисляем прямой путь за 1 шаг:
const shard2 = String(scId).slice(-2).padStart(2, '0');
const lrcUrl = \`https://crone720.github.io/SoundLyrics/v1/tracks/sc/\${shard2}/\${scId}.lrc?v=\${manifest.version}\`;</pre>

      <h3>3. Шардированный поиск по названию и автору (Tier 1 &rarr; Tier 2)</h3>
      <ol style="color:var(--muted);padding-left:20px;margin:6px 0 10px;">
        <li>Нормализуйте запрос: <code>NFKC → lowerCase → ё→е → NFD без диакритики → только буквы/цифры</code> и разбейте на слова длиной &ge; 2 (плюс латинский транслит для кириллицы/каны).</li>
        <li>Если <code>manifest.searchMode === "compact"</code> — скачайте 1 раз <code>/v1/search/catalog.json</code> и отфильтруйте локально.</li>
        <li>Если <code>manifest.searchMode === "sharded"</code> — выберите 2–4 самых длинных не-стоп-слова, вычислите <code>shardHex(token)</code>, загрузите максимум 4 файла <code>/v1/search/buckets/&lt;hh&gt;.json</code> параллельно и объедините найденные треки по <code>bucket.index[token]</code>.</li>
        <li>Для лучшего кандидата скачайте сам файл <code>/v1/&lt;track.p&gt;</code>.</li>
      </ol>
    </section>

    <section class="card">
      <h2>Сводная таблица рейтлимитов и ошибок</h2>
      <table>
        <thead><tr><th>Категория</th><th>Лимит</th><th>Коды ошибок</th></tr></thead>
        <tbody>
          <tr><td><strong>GitHub Pages CDN</strong> (<code>/v1/manifest.json</code>, <code>/v1/tracks/**</code>, <code>/v1/by-url/**</code>, <code>/v1/search/**</code>)</td><td><strong style="color:var(--ok);">Без жёстких лимитов</strong> (публичное чтение для всех приложений)</td><td><code>304</code> (кеш актуален), <code>404</code> (файл/шард отсутствует)</td></tr>
          <tr><td><strong>Публичный поиск</strong> (<code>GET /searchTrack/q=...</code>)</td><td>Мягкий анти-флуд: <code>120 запросов / мин</code> с IP (без API-ключей)</td><td><code>400 BAD_QUERY</code>, <code>400 QUERY_TOO_LONG</code>, <code>429 RATE_LIMITED</code>, <code>502 UPSTREAM_UNAVAILABLE</code></td></tr>
          <tr><td><strong>Публикация PR</strong> (<code>POST /v1/submit</code>)</td><td><code>25 PR / час</code>, <code>100 PR / сутки</code> с IP, <code>5 PR / трек / сутки</code>, Turnstile/PoW</td><td><code>400 VALIDATION_ERROR / INVALID_TURNSTILE / INVALID_POW</code>, <code>409 OPEN_PR_EXISTS / IDENTICAL_CONTENT</code>, <code>413 PAYLOAD_TOO_LARGE</code>, <code>429 RATE_LIMITED</code>, <code>502 GITHUB_ERROR</code></td></tr>
        </tbody>
      </table>
    </section>
  </div>

  <script>
    (function () {
      const WORKER_BASE = 'https://soundlyrics-db-gateway.fullfunny360.workers.dev';
      const PAGES_BASE = new URL('./v1/', window.location.href).href.replace(/\\/+$/, '');

      // Endpoint <select> controller
      const sel = document.getElementById('ep-select');
      const toggleBtn = document.getElementById('ep-toggle-all');
      const cards = Array.from(document.querySelectorAll('.ep-card'));
      let allShown = false;

      function applySelect(val) {
        if (val === 'ALL') {
          allShown = true;
          cards.forEach((c) => c.classList.add('is-visible'));
          toggleBtn.textContent = 'Скрыть все';
          return;
        }
        allShown = false;
        toggleBtn.textContent = 'Показать все';
        cards.forEach((c) => c.classList.toggle('is-visible', c.id === val));
      }

      sel.addEventListener('change', () => applySelect(sel.value));
      toggleBtn.addEventListener('click', () => {
        if (allShown) {
          sel.value = '';
          applySelect('');
        } else {
          sel.value = 'ALL';
          applySelect('ALL');
        }
      });

      // Live search playground (/searchTrack/q=... with automatic catalog.json fallback)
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
            const data = await res.json();
            renderLiveResults(data, apiUrl);
            return;
          }
          if (res.status === 429 || res.status === 400) {
            const errData = await res.json().catch(() => ({}));
            outEl.innerHTML = '<p style="color:var(--err);">' + esc(errData.error || ('HTTP ' + res.status)) + '</p>';
            return;
          }
        } catch (e) {}

        // Fallback directly to CDN catalog.json if Worker isn't deployed with /searchTrack yet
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
            '<a class="btn-ghost" href="' + esc(r.lrcUrl) + '" target="_blank" rel="noopener">Открыть .lrc &nearr;</a>' +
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
