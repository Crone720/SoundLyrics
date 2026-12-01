"""Server-side handlers for inline buttons under sent audio tracks."""

from __future__ import annotations

import html

from aiogram import Bot, F, Router
from aiogram.enums import ChatAction
from aiogram.types import BufferedInputFile, CallbackQuery

from app.database.repository import UserRepository
from app.services.lyrics import (
    download_cover_bytes,
    fetch_lyrics_from_lrclib,
    fetch_soundcloud_oembed_cover,
    strip_lrc_timestamps,
)
from app.services.sender import _safe_file_stem

router = Router(name="track_actions")


def _parse_track_id(data: str) -> int | None:
    """Extract numeric track ID from callback_data like 'track:lyrics:12'."""
    parts = data.split(":")
    if len(parts) == 3 and parts[2].isdigit():
        return int(parts[2])
    return None


@router.callback_query(F.data.startswith("track:lyrics:"))
async def cb_track_lyrics(
    callback: CallbackQuery,
    bot: Bot,
    repo: UserRepository,
) -> None:
    """Send lyrics as a readable text message AND attach a .txt file in LRC format."""
    if not callback.from_user or not callback.data:
        return
    track_id = _parse_track_id(callback.data)
    if track_id is None:
        await callback.answer("Некорректный ID трека", show_alert=True)
        return

    track = await repo.get_track_history(track_id)
    if not track:
        await callback.answer("Информация о треке не найдена", show_alert=True)
        return

    await callback.answer("Ищем текст песни...")
    await bot.send_chat_action(chat_id=callback.from_user.id, action=ChatAction.TYPING)

    found = await fetch_lyrics_from_lrclib(
        artist=track.artist,
        title=track.title,
        duration=track.duration,
    )
    if not found:
        await bot.send_message(
            chat_id=callback.from_user.id,
            text=(
                f"Текст для <b>{html.escape(track.artist)} — {html.escape(track.title)}</b> "
                "не найден в LRCLIB."
            ),
        )
        return

    plain_text = found.plain_lyrics or strip_lrc_timestamps(found.synced_lyrics)
    lrc_text = found.synced_lyrics or found.plain_lyrics
    header = f"<b>{html.escape(track.artist)}</b> — {html.escape(track.title)}\n\n"

    # 1. Send readable plain text as Telegram message(s)
    if plain_text:
        escaped_body = html.escape(plain_text)
        max_chunk = 3900
        if len(header) + len(escaped_body) <= 4096:
            await bot.send_message(chat_id=callback.from_user.id, text=header + escaped_body)
        else:
            await bot.send_message(chat_id=callback.from_user.id, text=header.strip())
            for i in range(0, len(escaped_body), max_chunk):
                await bot.send_message(
                    chat_id=callback.from_user.id,
                    text=escaped_body[i : i + max_chunk],
                )

    # 2. Attach .txt file in LRC format
    stem = _safe_file_stem(track.artist, track.title)
    lrc_header = f"[ti:{track.title}]\n[ar:{track.artist}]\n"
    file_body = lrc_text if lrc_text.startswith("[ti:") else f"{lrc_header}{lrc_text}"
    doc = BufferedInputFile(file_body.encode("utf-8"), filename=f"{stem} (LRC).txt")
    await bot.send_document(
        chat_id=callback.from_user.id,
        document=doc,
        caption=f"<b>{html.escape(track.artist)}</b> — {html.escape(track.title)} (LRC .txt)",
    )
    await repo.increment_lyrics_sent(callback.from_user.id)


@router.callback_query(F.data.startswith("track:cover:"))
async def cb_track_cover(
    callback: CallbackQuery,
    bot: Bot,
    repo: UserRepository,
) -> None:
    """Download clean square track cover on the server and send it as a normal photo."""
    if not callback.from_user or not callback.data:
        return
    track_id = _parse_track_id(callback.data)
    if track_id is None:
        await callback.answer("Некорректный ID трека", show_alert=True)
        return

    track = await repo.get_track_history(track_id)
    if not track:
        await callback.answer("Информация о треке не найдена", show_alert=True)
        return

    await callback.answer("Загружаем обложку...")
    await bot.send_chat_action(chat_id=callback.from_user.id, action=ChatAction.UPLOAD_PHOTO)

    cover_url = track.cover_url or ""
    if not cover_url or "sndcdn.com" not in cover_url:
        oembed_cover = await fetch_soundcloud_oembed_cover(track.source_url)
        if oembed_cover:
            cover_url = oembed_cover

    cover_bytes = await download_cover_bytes(cover_url) if cover_url else None
    if not cover_bytes:
        await bot.send_message(
            chat_id=callback.from_user.id,
            text="Не удалось загрузить обложку трека.",
        )
        return

    stem = _safe_file_stem(track.artist, track.title)
    photo = BufferedInputFile(cover_bytes, filename=f"{stem}.jpg")
    caption = f"<b>{html.escape(track.artist)}</b> — {html.escape(track.title)}"
    await bot.send_photo(
        chat_id=callback.from_user.id,
        photo=photo,
        caption=caption,
    )
