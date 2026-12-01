"""Telegram delivery helpers for welcome, Rich Audio tracks, and lyrics files."""

from __future__ import annotations

import html
import logging
from typing import Literal

from aiogram import Bot
from aiogram.enums import ChatAction
from aiogram.types import (
    BufferedInputFile,
    InlineKeyboardButton,
    InlineKeyboardMarkup,
    InputMediaAudio,
    InputRichBlockAudio,
    InputRichBlockButtons,
    InputRichBlockParagraph,
    InputRichMessage,
    RichTextBold,
    RichTextUrl,
)

from app.bot.keyboards import make_rich_button
from app.config import Settings
from app.database.repository import UserRecord, UserRepository
from app.services.downloader import download_soundcloud_track
from app.services.lyrics import download_cover_bytes, fetch_soundcloud_oembed_cover

logger = logging.getLogger("soundlyrics_bot.sender")

LyricsFormat = Literal["lrc", "lrc_translate", "text", "text_translate"]

WELCOME_TEXT = (
    "Вы успешно подключили расширение к боту!\n\n"
    "Теперь вы можете по одной кнопке отправлять себе музыку прямо в Telegram❤"
)

LYRICS_META: dict[str, tuple[str, str, str]] = {
    "lrc": ("lrc", "", "LRC (оригинал)"),
    "lrc_translate": ("lrc", " (translated)", "LRC + перевод"),
    "text": ("txt", "", "Текст (оригинал)"),
    "text_translate": ("txt", " (translated)", "Текст + перевод"),
}


def _safe_file_stem(artist: str, title: str) -> str:
    """Build a safe filename stem from artist and track title."""
    base = f"{artist} - {title}".strip(" -") if artist else title.strip()
    cleaned = "".join(ch if ch.isalnum() or ch in " -_.()" else "_" for ch in base).strip()
    return " ".join(cleaned.split())[:90] or "lyrics"


def build_track_actions_keyboard(track_id: int) -> InlineKeyboardMarkup:
    """Fallback inline keyboard under delivered audio track."""
    return InlineKeyboardMarkup(
        inline_keyboard=[
            [
                InlineKeyboardButton(
                    text="📝 Получить текст",
                    callback_data=f"track:lyrics:{track_id}",
                    style="primary",
                ),
                InlineKeyboardButton(
                    text="🖼 Получить обложку",
                    callback_data=f"track:cover:{track_id}",
                ),
            ]
        ]
    )


async def send_welcome_message(bot: Bot, user: UserRecord) -> None:
    """Send confirmation message to Telegram when extension connects."""
    await bot.send_message(chat_id=user.telegram_id, text=WELCOME_TEXT)


async def send_music_to_user(
    bot: Bot,
    repo: UserRepository,
    settings: Settings,
    user: UserRecord,
    track_url: str,
    title: str = "",
    artist: str = "",
    artwork_url: str = "",
) -> dict[str, str]:
    """Download a track and deliver it inside a Rich Message with in-bubble buttons."""
    await bot.send_chat_action(chat_id=user.telegram_id, action=ChatAction.UPLOAD_DOCUMENT)

    # Always try to resolve a clean square SoundCloud cover via oEmbed if not provided
    clean_cover_url = artwork_url.strip() if artwork_url else ""
    if not clean_cover_url or "sndcdn.com" not in clean_cover_url:
        oembed_cover = await fetch_soundcloud_oembed_cover(track_url)
        if oembed_cover:
            clean_cover_url = oembed_cover

    track = await download_soundcloud_track(
        url=track_url,
        audio_format=user.audio_format,
        max_duration_sec=settings.max_download_duration_sec,
        fallback_title=title,
        fallback_artist=artist,
        fallback_artwork_url=clean_cover_url,
    )

    final_cover_url = clean_cover_url or track.thumbnail_url
    clean_cover_bytes = await download_cover_bytes(final_cover_url) if final_cover_url else None
    thumb_bytes = clean_cover_bytes or track.thumbnail_bytes

    track_id = await repo.save_track_history(
        telegram_id=user.telegram_id,
        title=track.title,
        artist=track.artist,
        source_url=track.source_url,
        cover_url=final_cover_url,
        duration=track.duration,
    )

    audio_file = BufferedInputFile(track.audio_bytes, filename=track.filename)
    thumb_file = BufferedInputFile(thumb_bytes, filename="cover.jpg") if thumb_bytes else None

    # Build Rich Message so buttons are rendered directly INSIDE the message bubble
    blocks: list = [
        InputRichBlockAudio(
            audio=InputMediaAudio(
                media=audio_file,
                thumbnail=thumb_file,
                title=track.title,
                performer=track.artist,
                duration=track.duration,
            )
        )
    ]
    if user.show_caption:
        blocks.append(
            InputRichBlockParagraph(
                text=[
                    RichTextBold(text=track.artist),
                    f" — {track.title}\n",
                    RichTextUrl(text="Открыть на SoundCloud", url=track.source_url),
                ]
            )
        )
    blocks.append(
        InputRichBlockButtons(
            buttons=[
                make_rich_button(
                    "Получить текст",
                    callback_data=f"track:lyrics:{track_id}",
                    style="primary",
                    emoji_key="caption",
                ),
                make_rich_button(
                    "Получить обложку",
                    callback_data=f"track:cover:{track_id}",
                    emoji_key="audio",
                ),
            ]
        )
    )

    try:
        await bot.send_rich_message(
            chat_id=user.telegram_id,
            rich_message=InputRichMessage(blocks=blocks),
        )
    except Exception as rich_exc:
        logger.warning("send_rich_message audio fallback to send_audio: %s", rich_exc)
        caption: str | None = None
        if user.show_caption:
            safe_title = html.escape(track.title)
            safe_artist = html.escape(track.artist)
            safe_url = html.escape(track.source_url, quote=True)
            caption = (
                f"<b>{safe_artist}</b> — {safe_title}\n"
                f"<a href=\"{safe_url}\">Открыть на SoundCloud</a>"
            )
        await bot.send_audio(
            chat_id=user.telegram_id,
            audio=BufferedInputFile(track.audio_bytes, filename=track.filename),
            title=track.title,
            performer=track.artist,
            duration=track.duration,
            thumbnail=BufferedInputFile(thumb_bytes, filename="cover.jpg") if thumb_bytes else None,
            caption=caption,
            reply_markup=build_track_actions_keyboard(track_id),
        )

    await repo.increment_tracks_sent(user.telegram_id)
    await repo.log_event(
        telegram_id=user.telegram_id,
        event_type="api",
        event_name="sendMusic",
        meta=f"{track.artist} - {track.title}"[:255],
    )
    return {
        "title": track.title,
        "artist": track.artist,
        "format": user.audio_format,
    }


async def send_lyrics_to_user(
    bot: Bot,
    repo: UserRepository,
    user: UserRecord,
    fmt: LyricsFormat,
    content: str,
    title: str = "",
    artist: str = "",
) -> dict[str, str]:
    """Send lyrics as a .lrc or .txt file to Telegram."""
    ext, suffix, label = LYRICS_META[fmt]
    stem = _safe_file_stem(artist, title)
    filename = f"{stem}{suffix}.{ext}"

    await bot.send_chat_action(chat_id=user.telegram_id, action=ChatAction.UPLOAD_DOCUMENT)

    doc = BufferedInputFile(content.encode("utf-8"), filename=filename)
    safe_title = html.escape(title or "Трек")
    safe_artist = html.escape(artist)
    header = f"<b>{safe_artist}</b> — {safe_title}" if safe_artist else f"<b>{safe_title}</b>"
    caption = f"{header}\nФормат: {label}"

    await bot.send_document(
        chat_id=user.telegram_id,
        document=doc,
        caption=caption,
    )
    await repo.increment_lyrics_sent(user.telegram_id)
    await repo.log_event(
        telegram_id=user.telegram_id,
        event_type="api",
        event_name=f"sendLyrics:{fmt}",
        meta=f"{artist} - {title}"[:255],
    )
    return {"filename": filename, "format": fmt}
