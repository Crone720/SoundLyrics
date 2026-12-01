"""Async SoundCloud & Inline Mode audio downloader powered by yt-dlp."""

from __future__ import annotations

import asyncio
import logging
import re
import shutil
import tempfile
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import urlparse

import yt_dlp

logger = logging.getLogger("soundlyrics_bot.downloader")

ALLOWED_HOSTS = {
    "soundcloud.com",
    "www.soundcloud.com",
    "m.soundcloud.com",
    "on.soundcloud.com",
}


class DownloadError(Exception):
    """Raised when a track cannot be validated or downloaded."""


@dataclass(slots=True)
class DownloadedTrack:
    """Metadata and bytes for a downloaded audio track."""

    audio_bytes: bytes
    filename: str
    title: str
    artist: str
    duration: int | None
    thumbnail_bytes: bytes | None
    thumbnail_url: str | None
    source_url: str


def is_soundcloud_url(value: str) -> bool:
    """Return True if value looks like a valid SoundCloud URL."""
    parsed = urlparse((value or "").strip())
    return parsed.scheme in {"http", "https"} and (parsed.hostname or "").lower() in ALLOWED_HOSTS


def validate_soundcloud_url(url: str) -> str:
    """Validate that the URL belongs to SoundCloud."""
    cleaned = url.strip()
    if not is_soundcloud_url(cleaned):
        raise DownloadError("Разрешены только ссылки на SoundCloud")
    return cleaned


def _safe_filename(name: str, ext: str) -> str:
    """Sanitize a string into a safe cross-platform filename."""
    cleaned = "".join(ch if ch.isalnum() or ch in " -_.()" else "_" for ch in name).strip()
    cleaned = " ".join(cleaned.split())[:100] or "track"
    return f"{cleaned}.{ext.lstrip('.')}"


def _upgrade_artwork_url(url: str | None) -> str | None:
    """Upgrade SoundCloud thumbnail URL to 500x500 when possible."""
    if not url:
        return None
    cleaned = url.strip()
    if "sndcdn.com" in cleaned:
        return re.sub(r"-(large|t120x120|t200x200|t300x300)\b", "-t500x500", cleaned)
    return cleaned


def _detect_js_runtimes() -> dict:
    """Detect available JS runtime for yt-dlp YouTube extraction."""
    runtimes: dict = {}
    if shutil.which("deno"):
        runtimes["deno"] = {}
    if shutil.which("node"):
        runtimes["node"] = {}
    return runtimes


def _build_ydl_opts(tmp_dir: Path, audio_format: str) -> dict:
    """Build yt-dlp options dictionary."""
    postprocessors: list[dict] = []
    if audio_format == "mp3":
        postprocessors.append(
            {
                "key": "FFmpegExtractAudio",
                "preferredcodec": "mp3",
                "preferredquality": "320",
            }
        )
    postprocessors.append({"key": "FFmpegMetadata"})

    opts: dict = {
        "format": "bestaudio/best",
        "outtmpl": str(tmp_dir / "%(id)s.%(ext)s"),
        "noplaylist": True,
        "quiet": True,
        "no_warnings": True,
        "writethumbnail": True,
        "postprocessors": postprocessors,
        "socket_timeout": 30,
        "retries": 2,
    }
    js_runtimes = _detect_js_runtimes()
    if js_runtimes:
        opts["js_runtimes"] = js_runtimes
    return opts


def _extract_and_download(
    target: str,
    source_url: str,
    tmp_dir: Path,
    audio_format: str,
    max_duration_sec: int,
    fallback_title: str = "",
    fallback_artist: str = "",
    fallback_artwork_url: str = "",
    prefer_fallback_meta: bool = False,
) -> DownloadedTrack:
    """Run yt-dlp synchronously for a URL or ytsearch1 query."""
    ydl_opts = _build_ydl_opts(tmp_dir, audio_format)

    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        info = ydl.extract_info(target, download=False)
        if not info:
            raise DownloadError("Не удалось получить информацию о треке")
        if "entries" in info:
            entries = [e for e in (info.get("entries") or []) if e]
            if not entries:
                raise DownloadError("Трек не найден")
            info = entries[0]
            target = info.get("webpage_url") or info.get("url") or target

        duration = info.get("duration")
        if duration and int(duration) > max_duration_sec:
            raise DownloadError(
                f"Трек слишком длинный ({int(duration) // 60} мин). "
                f"Лимит: {max_duration_sec // 60} мин."
            )
        info = ydl.extract_info(target, download=True)
        if info and "entries" in info:
            entries = [e for e in (info.get("entries") or []) if e]
            info = entries[0] if entries else info

    track_id = str(info.get("id") or "")
    audio_exts = {".mp3", ".m4a", ".ogg", ".opus", ".aac", ".wav", ".flac", ".webm"}
    thumb_exts = {".jpg", ".jpeg", ".png", ".webp"}

    audio_path: Path | None = None
    thumb_path: Path | None = None

    for item in tmp_dir.iterdir():
        if not item.is_file():
            continue
        suffix = item.suffix.lower()
        if suffix in audio_exts and (audio_path is None or track_id in item.name):
            audio_path = item
        elif suffix in thumb_exts and thumb_path is None:
            thumb_path = item

    if audio_path is None:
        raise DownloadError("Не удалось сохранить аудиофайл после загрузки")

    if prefer_fallback_meta and fallback_title:
        title = fallback_title.strip()
        artist = (
            fallback_artist or info.get("artist") or info.get("uploader") or "SoundCloud"
        ).strip()
    else:
        title = str(
            info.get("track") or info.get("title") or fallback_title or "Track"
        ).strip()
        artist = str(
            info.get("artist") or info.get("uploader") or fallback_artist or "SoundCloud"
        ).strip()

    duration_val = int(info["duration"]) if info.get("duration") else None
    thumbnail_bytes = thumb_path.read_bytes() if thumb_path and thumb_path.exists() else None
    raw_thumb_url = fallback_artwork_url or str(info.get("thumbnail") or "")
    thumbnail_url = _upgrade_artwork_url(raw_thumb_url)
    audio_bytes = audio_path.read_bytes()
    ext = audio_path.suffix.lstrip(".") or ("mp3" if audio_format == "mp3" else "m4a")
    filename = _safe_filename(f"{artist} - {title}", ext)
    final_source_url = source_url or str(info.get("webpage_url") or "")

    return DownloadedTrack(
        audio_bytes=audio_bytes,
        filename=filename,
        title=title,
        artist=artist,
        duration=duration_val,
        thumbnail_bytes=thumbnail_bytes,
        thumbnail_url=thumbnail_url,
        source_url=final_source_url,
    )


def _download_sync(
    url: str,
    audio_format: str,
    max_duration_sec: int,
    fallback_title: str = "",
    fallback_artist: str = "",
    fallback_artwork_url: str = "",
) -> DownloadedTrack:
    """Download from SoundCloud first, falling back to YouTube if DRM-protected."""
    try:
        with tempfile.TemporaryDirectory(prefix="sl_sc_") as tmp:
            return _extract_and_download(
                target=url,
                source_url=url,
                tmp_dir=Path(tmp),
                audio_format=audio_format,
                max_duration_sec=max_duration_sec,
                fallback_title=fallback_title,
                fallback_artist=fallback_artist,
                fallback_artwork_url=fallback_artwork_url,
                prefer_fallback_meta=False,
            )
    except Exception as sc_exc:
        err_text = str(sc_exc)
        is_drm_or_blocked = any(
            marker in err_text.lower()
            for marker in ("drm protected", "not available", "go+", "geo", "403", "forbidden")
        )
        query = f"{fallback_artist} - {fallback_title}".strip(" -")
        if not is_drm_or_blocked or not query:
            if isinstance(sc_exc, DownloadError):
                raise
            raise DownloadError(f"Ошибка загрузки трека: {err_text}") from sc_exc

        logger.info("SoundCloud DRM/restricted for %s; falling back to YouTube: %s", url, query)
        try:
            with tempfile.TemporaryDirectory(prefix="sl_yt_") as tmp:
                return _extract_and_download(
                    target=f"ytsearch1:{query}",
                    source_url=url,
                    tmp_dir=Path(tmp),
                    audio_format=audio_format,
                    max_duration_sec=max_duration_sec,
                    fallback_title=fallback_title,
                    fallback_artist=fallback_artist,
                    fallback_artwork_url=fallback_artwork_url,
                    prefer_fallback_meta=True,
                )
        except Exception as yt_exc:
            raise DownloadError(
                "Трек защищён DRM на SoundCloud и не удалось загрузить его из резервного источника"
            ) from yt_exc


async def download_soundcloud_track(
    url: str,
    audio_format: str = "mp3",
    max_duration_sec: int = 1200,
    fallback_title: str = "",
    fallback_artist: str = "",
    fallback_artwork_url: str = "",
) -> DownloadedTrack:
    """Download a SoundCloud track asynchronously without blocking the event loop."""
    validated_url = validate_soundcloud_url(url)
    try:
        return await asyncio.to_thread(
            _download_sync,
            validated_url,
            audio_format,
            max_duration_sec,
            fallback_title,
            fallback_artist,
            fallback_artwork_url,
        )
    except DownloadError:
        raise
    except Exception as exc:
        raise DownloadError(f"Ошибка загрузки трека: {exc}") from exc


async def download_by_query_or_url(
    query: str,
    audio_format: str = "mp3",
    max_duration_sec: int = 1200,
) -> DownloadedTrack:
    """Download a track from a SoundCloud URL or a free-text song query (for Inline Mode)."""
    cleaned = (query or "").strip()
    if not cleaned:
        raise DownloadError("Пустой запрос")
    if is_soundcloud_url(cleaned):
        return await download_soundcloud_track(
            url=cleaned,
            audio_format=audio_format,
            max_duration_sec=max_duration_sec,
        )

    def _run_search() -> DownloadedTrack:
        with tempfile.TemporaryDirectory(prefix="sl_inl_") as tmp:
            return _extract_and_download(
                target=f"ytsearch1:{cleaned}",
                source_url="",
                tmp_dir=Path(tmp),
                audio_format=audio_format,
                max_duration_sec=max_duration_sec,
            )

    try:
        return await asyncio.to_thread(_run_search)
    except DownloadError:
        raise
    except Exception as exc:
        raise DownloadError(f"Не удалось найти и загрузить трек: {exc}") from exc
