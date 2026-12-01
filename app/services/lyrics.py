"""Server-side LRCLIB lyrics fetcher and clean SoundCloud cover downloader."""

from __future__ import annotations

import re
from dataclasses import dataclass

import aiohttp

LRCLIB_BASE = "https://lrclib.net/api"
USER_AGENT = "SoundLyricsBot/1.0.0 (https://github.com/Crone720/SoundLyrics)"


@dataclass(slots=True)
class LyricsLookupResult:
    """Resolved lyrics from LRCLIB."""

    track_name: str
    artist_name: str
    synced_lyrics: str
    plain_lyrics: str


def _clean_query_part(value: str) -> str:
    """Strip common SoundCloud noise tags from titles for cleaner search."""
    cleaned = re.sub(r"\[[^\]]*\]|\([^)]*\)", " ", value or "")
    cleaned = re.sub(r"\s{2,}", " ", cleaned).strip()
    return cleaned or (value or "").strip()


def strip_lrc_timestamps(lrc_text: str) -> str:
    """Convert synced LRC text into clean readable plain lyrics."""
    lines = []
    for raw_line in (lrc_text or "").splitlines():
        line = re.sub(r"^\[[a-zA-Z]{2,}:[^\]]*\]\s*$", "", raw_line).strip()
        if not line:
            continue
        cleaned = re.sub(r"\[\d{1,3}:\d{2}(?:[.:]\d{1,3})?\]", "", line).strip()
        if cleaned:
            lines.append(cleaned)
    return "\n".join(lines).strip()


async def fetch_lyrics_from_lrclib(
    artist: str,
    title: str,
    duration: int | None = None,
) -> LyricsLookupResult | None:
    """Fetch synced or plain lyrics from LRCLIB by artist/title."""
    headers = {"User-Agent": USER_AGENT, "Accept": "application/json"}
    clean_title = _clean_query_part(title)
    clean_artist = _clean_query_part(artist)

    timeout = aiohttp.ClientTimeout(total=12)
    async with aiohttp.ClientSession(timeout=timeout, headers=headers) as session:
        if clean_title and clean_artist:
            params: dict[str, str] = {
                "artist_name": clean_artist,
                "track_name": clean_title,
            }
            if duration and duration > 0:
                params["duration"] = str(int(duration))
            try:
                async with session.get(f"{LRCLIB_BASE}/get", params=params) as resp:
                    if resp.status == 200:
                        data = await resp.json()
                        if data and (data.get("syncedLyrics") or data.get("plainLyrics")):
                            return LyricsLookupResult(
                                track_name=str(data.get("trackName") or title),
                                artist_name=str(data.get("artistName") or artist),
                                synced_lyrics=str(data.get("syncedLyrics") or "").strip(),
                                plain_lyrics=str(data.get("plainLyrics") or "").strip(),
                            )
            except Exception:
                pass

        queries = [f"{clean_artist} {clean_title}".strip(), clean_title]
        for q in queries:
            if not q:
                continue
            try:
                async with session.get(f"{LRCLIB_BASE}/search", params={"q": q}) as resp:
                    if resp.status != 200:
                        continue
                    items = await resp.json()
                    if not isinstance(items, list) or not items:
                        continue
                    valid = [
                        it for it in items
                        if isinstance(it, dict) and (it.get("syncedLyrics") or it.get("plainLyrics"))
                    ]
                    if not valid:
                        continue

                    def _score(it: dict) -> tuple[int, float]:
                        has_synced = 0 if it.get("syncedLyrics") else 1
                        dur_diff = (
                            abs(float(it.get("duration") or 0) - float(duration))
                            if duration
                            else 0.0
                        )
                        return (has_synced, dur_diff)

                    best = min(valid, key=_score)
                    return LyricsLookupResult(
                        track_name=str(best.get("trackName") or title),
                        artist_name=str(best.get("artistName") or artist),
                        synced_lyrics=str(best.get("syncedLyrics") or "").strip(),
                        plain_lyrics=str(best.get("plainLyrics") or "").strip(),
                    )
            except Exception:
                continue

    return None


async def fetch_soundcloud_oembed_cover(source_url: str) -> str | None:
    """Fetch clean square SoundCloud artwork URL via public oEmbed (works even for DRM tracks)."""
    if not source_url or "soundcloud.com" not in source_url.lower():
        return None
    timeout = aiohttp.ClientTimeout(total=10)
    try:
        async with aiohttp.ClientSession(timeout=timeout) as session:
            async with session.get(
                "https://soundcloud.com/oembed",
                params={"format": "json", "url": source_url},
            ) as resp:
                if resp.status != 200:
                    return None
                data = await resp.json()
                thumb = str(data.get("thumbnail_url") or "").strip()
                if not thumb:
                    return None
                return re.sub(r"-(large|t120x120|t200x200|t300x300)\b", "-t500x500", thumb)
    except Exception:
        return None


async def download_cover_bytes(cover_url: str) -> bytes | None:
    """Download clean cover image bytes (preferring SoundCloud 500x500 square artwork)."""
    if not cover_url:
        return None
    candidates = [cover_url]
    if "sndcdn.com" in cover_url:
        hi_res = re.sub(r"-(large|t120x120|t200x200|t300x300)\b", "-t500x500", cover_url)
        if hi_res != cover_url:
            candidates.insert(0, hi_res)

    timeout = aiohttp.ClientTimeout(total=15)
    async with aiohttp.ClientSession(timeout=timeout) as session:
        for url in candidates:
            try:
                async with session.get(url) as resp:
                    if resp.status == 200:
                        data = await resp.read()
                        if data and len(data) > 512:
                            return data
            except Exception:
                continue
    return None
