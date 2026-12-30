# SoundLyrics Community Lyrics DB (`lyrics-db` branch)

Эта ветка хранит пользовательскую базу синхронизированных текстов `.lrc` для расширения [SoundLyrics](https://github.com/Crone720/SoundLyrics).

## Структура

- `tracks/sc/<00..99>/<soundCloudTrackId>.lrc` — тексты с привязкой к точному SoundCloud Track ID (шардирование по последним 2 цифрам ID).
- `tracks/custom/<00..ff>/<slug>-<hash>.lrc` — фоллбек-тексты без числового `sc_id`.
- `scripts/validate.mjs` — автопроверка PR (`.github/workflows/validate-lyrics-pr.yml`).
- `scripts/build-index.mjs` — сборка статического индекса и деплой на GitHub Pages (`.github/workflows/build-lyrics-index.yml`).

> Сгенерированные индексы (`manifest.json`, `catalog.json`, шарды) **не коммитятся в Git**, чтобы исключить merge-конфликты между параллельными Pull Request.
