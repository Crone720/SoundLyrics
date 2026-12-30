#!/usr/bin/env node
/**
 * SoundLyrics Community DB — LRC Validator (Node.js >= 20, zero dependencies)
 * Used in GitHub Actions (validate-lyrics-pr.yml) and locally to validate tracks/**\/*.lrc
 */

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const MAX_FILE_BYTES = 64 * 1024;
const MIN_FILE_BYTES = 40;
const MIN_TIMED_LINES = 3;
const MAX_TIMED_LINES = 500;
const TIMESTAMP_RE = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
const HEADER_RE = /^\[([a-zA-Z_][a-zA-Z0-9_-]*):(.*)\]$/;
const SPAM_URL_RE = /(?:https?:\/\/|www\.|t\.me\/|discord\.gg\/)/i;
const SC_URL_RE = /^https:\/\/soundcloud\.com\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9_-]+(?:\/)?$/;

export function parseLrcFile(rawContent) {
  const text = String(rawContent || '').replace(/^\uFEFF/, '');
  const lines = text.split(/\r?\n/);
  const headers = {};
  const timedEntries = [];
  const errors = [];
  const warnings = [];

  for (let i = 0; i < lines.length; i++) {
    const lineNo = i + 1;
    const trimmed = lines[i].trim();
    if (!trimmed) continue;

    TIMESTAMP_RE.lastIndex = 0;
    const matches = [...trimmed.matchAll(TIMESTAMP_RE)];
    if (matches.length > 0) {
      const lyricText = trimmed.replace(TIMESTAMP_RE, '').trim();
      if (lyricText && SPAM_URL_RE.test(lyricText)) {
        errors.push(`Строка ${lineNo}: запрещены ссылки в тексте песни`);
      }
      if (lyricText.length > 300) {
        errors.push(`Строка ${lineNo}: строка слишком длинная (${lyricText.length} > 300 символов)`);
      }
      for (const m of matches) {
        const mins = parseInt(m[1], 10);
        const secs = parseInt(m[2], 10);
        if (secs >= 60) {
          errors.push(`Строка ${lineNo}: некорректные секунды в таймкоде [${m[1]}:${m[2]}]`);
          continue;
        }
        const frac = m[3] ? parseInt(m[3].padEnd(3, '0').slice(0, 3), 10) / 1000 : 0;
        const timeSec = mins * 60 + secs + frac;
        timedEntries.push({ timeSec, text: lyricText, lineNo });
      }
      continue;
    }

    const hm = trimmed.match(HEADER_RE);
    if (hm) {
      const key = hm[1].toLowerCase();
      const val = hm[2].trim();
      headers[key] = val;
      continue;
    }

    warnings.push(`Строка ${lineNo}: нераспознанная строка без таймкода (будет проигнорирована парсером)`);
  }

  return { headers, timedEntries, errors, warnings };
}

export function validateLrcDocument(relPath, rawBufferOrString) {
  const buf = Buffer.isBuffer(rawBufferOrString)
    ? rawBufferOrString
    : Buffer.from(String(rawBufferOrString || ''), 'utf8');

  const normPath = String(relPath || '').replace(/\\/g, '/').replace(/^\.\//, '');
  const errors = [];
  const warnings = [];

  if (!normPath.startsWith('tracks/') || !normPath.endsWith('.lrc')) {
    errors.push(`Недопустимый путь файла: ${normPath} (ожидается tracks/**/*.lrc)`);
  }

  if (buf.length < MIN_FILE_BYTES) {
    errors.push(`Файл слишком маленький (${buf.length} байт, минимум ${MIN_FILE_BYTES})`);
  }
  if (buf.length > MAX_FILE_BYTES) {
    errors.push(`Файл превышает лимит размера (${buf.length} байт > ${MAX_FILE_BYTES})`);
  }
  if (buf.includes(0)) {
    errors.push('Файл содержит нулевые байты (невалидный UTF-8 текст)');
  }

  const content = buf.toString('utf8');
  const parsed = parseLrcFile(content);
  errors.push(...parsed.errors);
  warnings.push(...parsed.warnings);

  const { headers, timedEntries } = parsed;
  const vocalLines = timedEntries.filter((e) => e.text.length > 0);

  if (!headers.ti || headers.ti.length < 1 || headers.ti.length > 200) {
    errors.push('Отсутствует или некорректен заголовок [ti:Название трека]');
  }
  if (!headers.ar || headers.ar.length < 1 || headers.ar.length > 200) {
    errors.push('Отсутствует или некорректен заголовок [ar:Исполнитель]');
  }

  const scId = headers.sc_id ? headers.sc_id.trim() : '';
  const scUrl = headers.sc_url ? headers.sc_url.trim() : '';

  if (!scId && !scUrl) {
    errors.push('Должен быть указан хотя бы один идентификатор: [sc_id:...] или [sc_url:...]');
  }
  if (scId && !/^\d{4,16}$/.test(scId)) {
    errors.push(`Некорректный формат [sc_id:${scId}] (ожидается число от 4 до 16 цифр)`);
  }
  if (scUrl && !SC_URL_RE.test(scUrl)) {
    errors.push(`Некорректный формат [sc_url:${scUrl}] (ожидается https://soundcloud.com/<user>/<track>)`);
  }

  if (scId) {
    const expectedShard = scId.slice(-2).padStart(2, '0');
    const expectedPath = `tracks/sc/${expectedShard}/${scId}.lrc`;
    if (normPath && normPath !== expectedPath) {
      errors.push(`Путь файла (${normPath}) не соответствует [sc_id:${scId}] (ожидается ${expectedPath})`);
    }
  } else if (normPath && !/^tracks\/custom\/[0-9a-f]{2}\/[a-z0-9._-]+\.lrc$/.test(normPath)) {
    errors.push(`Путь без sc_id должен соответствовать tracks/custom/<2hex>/<slug>.lrc (получено: ${normPath})`);
  }

  if (vocalLines.length < MIN_TIMED_LINES) {
    errors.push(`Слишком мало размеченных строк текста: ${vocalLines.length} (минимум ${MIN_TIMED_LINES})`);
  }
  if (timedEntries.length > MAX_TIMED_LINES) {
    errors.push(`Слишком много таймкодов: ${timedEntries.length} (максимум ${MAX_TIMED_LINES})`);
  }

  let maxTimeSec = 0;
  let outOfOrderCount = 0;
  for (let i = 0; i < timedEntries.length; i++) {
    const t = timedEntries[i].timeSec;
    if (t > maxTimeSec) maxTimeSec = t;
    if (i > 0 && t + 0.001 < timedEntries[i - 1].timeSec) {
      outOfOrderCount++;
    }
  }
  if (outOfOrderCount > 0) {
    warnings.push(`Обнаружено ${outOfOrderCount} таймкодов не по возрастанию`);
  }

  const scDuration = headers.sc_duration ? Number(headers.sc_duration) : 0;
  if (headers.sc_duration && (!Number.isFinite(scDuration) || scDuration < 5 || scDuration > 14400)) {
    errors.push(`Некорректный [sc_duration:${headers.sc_duration}] (ожидается от 5 до 14400 сек)`);
  }
  if (scDuration > 0 && maxTimeSec > scDuration + 20) {
    errors.push(`Максимальный таймкод (${maxTimeSec.toFixed(1)}с) сильно превышает длительность трека (${scDuration.toFixed(1)}с)`);
  }

  if (headers.by && headers.by.length > 64) {
    errors.push('Заголовок [by:...] слишком длинный (максимум 64 символа)');
  }

  return {
    ok: errors.length === 0,
    path: normPath,
    headers,
    stats: {
      bytes: buf.length,
      timedLines: timedEntries.length,
      vocalLines: vocalLines.length,
      pauses: timedEntries.length - vocalLines.length,
      maxTimeSec: Number(maxTimeSec.toFixed(2)),
      scDuration
    },
    previewLines: vocalLines.slice(0, 6).map((l) => `[${formatTs(l.timeSec)}] ${l.text}`),
    errors,
    warnings
  };
}

function formatTs(sec) {
  const mins = Math.floor(sec / 60);
  const rem = sec - mins * 60;
  const whole = Math.floor(rem);
  const cs = Math.floor((rem - whole) * 100);
  return `${String(mins).padStart(2, '0')}:${String(whole).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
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

function runCli() {
  const args = process.argv.slice(2);
  let reportOut = '';
  const files = [];

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--report' && args[i + 1]) {
      reportOut = args[++i];
    } else if (args[i] === '--all') {
      files.push(...walkLrcFiles(path.resolve('tracks'), process.cwd()));
    } else {
      files.push(args[i]);
    }
  }

  const targetFiles = files.length > 0 ? files : walkLrcFiles(path.resolve('tracks'), process.cwd());
  const allTracks = walkLrcFiles(path.resolve('tracks'), process.cwd());

  // Check duplicate sc_id across entire repository
  const scIdOwners = new Map();
  for (const rel of allTracks) {
    const abs = path.resolve(rel);
    if (!fs.existsSync(abs)) continue;
    const raw = fs.readFileSync(abs, 'utf8');
    const m = raw.match(/^\[sc_id:\s*(\d+)\s*\]$/mi);
    if (m) {
      const id = m[1];
      if (!scIdOwners.has(id)) scIdOwners.set(id, []);
      scIdOwners.get(id).push(rel);
    }
  }

  const results = [];
  let hasError = false;

  for (const rel of targetFiles) {
    const normRel = rel.replace(/\\/g, '/');
    const abs = path.resolve(normRel);
    if (!fs.existsSync(abs)) continue; // deleted file
    const buf = fs.readFileSync(abs);
    const res = validateLrcDocument(normRel, buf);

    const scId = res.headers.sc_id;
    if (scId && (scIdOwners.get(scId)?.length || 0) > 1) {
      res.errors.push(`Дубликат sc_id=${scId} в файлах: ${scIdOwners.get(scId).join(', ')}`);
      res.ok = false;
    }

    if (!res.ok) hasError = true;
    results.push(res);
  }

  // Build Markdown summary report
  const md = [];
  md.push(`### ${hasError ? '❌ Ошибки валидации LRC' : '✅ Валидация LRC пройдена'}`);
  md.push('');

  if (results.length === 0) {
    md.push('Изменённых `.lrc` файлов не найдено.');
  } else {
    for (const r of results) {
      const status = r.ok ? '✅' : '❌';
      md.push(`#### ${status} \`${r.path}\``);
      md.push(`- **Трек**: ${r.headers.ar || '—'} — ${r.headers.ti || '—'}`);
      if (r.headers.sc_id) md.push(`- **SoundCloud ID**: \`${r.headers.sc_id}\``);
      if (r.headers.sc_url) md.push(`- **SoundCloud URL**: ${r.headers.sc_url}`);
      if (r.headers.by) md.push(`- **Автор разметки**: \`${r.headers.by}\``);
      md.push(`- **Статистика**: ${r.stats.vocalLines} строк · ${r.stats.pauses} пауз · макс. таймкод ${formatTs(r.stats.maxTimeSec)} · ${r.stats.bytes} байт`);

      if (r.errors.length > 0) {
        md.push('- **Ошибки**:');
        for (const e of r.errors) md.push(`  - ❌ ${e}`);
      }
      if (r.warnings.length > 0) {
        md.push('- **Предупреждения**:');
        for (const w of r.warnings) md.push(`  - ⚠️ ${w}`);
      }
      if (r.previewLines.length > 0) {
        md.push('');
        md.push('<details><summary>Превью первых строк</summary>');
        md.push('');
        md.push('```lrc');
        md.push(...r.previewLines);
        md.push('```');
        md.push('</details>');
      }
      md.push('');
    }
  }

  const reportText = md.join('\n');
  if (reportOut) {
    fs.writeFileSync(reportOut, reportText, 'utf8');
  }
  console.log(reportText);
  process.exit(hasError ? 1 : 0);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
if (isMain) {
  runCli();
}
