"""Telegram Inline Mode handler (@soundlyrics_ai <song name or SoundCloud URL>)."""

from __future__ import annotations

import hashlib
import html
import logging

from aiogram import Bot, Router
from aiogram.types import (
    BufferedInputFile,
    ChosenInlineResult,
    InlineKeyboardButton,
    InlineKeyboardMarkup,
    InlineQuery,
    InlineQueryResultArticle,
    InputMediaAudio,
    InputTextMessageContent,
)

from app.config import Settings
from app.database.repository import UserRepository
from app.services.downloader import DownloadError, download_by_query_or_url
from app.services.lyrics import download_cover_bytes, fetch_soundcloud_oembed_cover

logger = logging.getLogger("soundlyrics_bot.inline")
router = Router(name="inline")


def _channel_keyboard(settings: Settings) -> InlineKeyboardMarkup:
    """Build the channel button attached to inline messages."""
    return InlineKeyboardMarkup(
        inline_keyboard=[
            [
                InlineKeyboardButton(
                    text="📢 @laguna_vkripa",
                    url=settings.channel_url,
                    style="primary",
                )
            ]
        ]
    )


@router.inline_query()
async def on_inline_query(inline_query: InlineQuery, settings: Settings) -> None:
    """Return an instant loading placeholder article for any song query or URL."""
    query = (inline_query.query or "").strip()
    if not query:
        results = [
            InlineQueryResultArticle(
                id="empty_hint",
                title="Введите название трека или ссылку SoundCloud",
                description="Например: @soundlyrics_ai never goodbye - i dont like me either",
                input_message_content=InputTextMessageContent(
                    message_text=(
                        "Используйте <code>@soundlyrics_ai название трека</code> "
                        "или вставьте ссылку на SoundCloud."
                    )
                ),
                reply_markup=_channel_keyboard(settings),
            )
        ]
        await inline_query.answer(results, cache_time=5, is_personal=True)
        return

    res_id = hashlib.md5(query.encode("utf-8")).hexdigest()[:24]
    results = [
        InlineQueryResultArticle(
            id=res_id,
            title=f"🎵 Отправить: {query[:64]}",
            description="Нажмите, чтобы загрузить и отправить трек в этот чат",
            input_message_content=InputTextMessageContent(
                message_text=f"⏳ Загружаю песню: <b>{html.escape(query[:120])}</b>..."
            ),
            reply_markup=_channel_keyboard(settings),
        )
    ]
    await inline_query.answer(results, cache_time=0, is_personal=True)


async def _upload_and_get_file_id(
    bot: Bot,
    settings: Settings,
    user_id: int,
    audio_bytes: bytes,
    filename: str,
    title: str,
    artist: str,
    duration: int | None,
    thumb_bytes: bytes | None,
) -> str:
    """Upload audio silently to obtain a Telegram file_id, then delete the temp message."""
    candidate_chats = [user_id]
    for admin_id in settings.admin_ids_set:
        if admin_id not in candidate_chats:
            candidate_chats.append(admin_id)

    last_err: Exception | None = None
    for chat_id in candidate_chats:
        try:
            sent = await bot.send_audio(
                chat_id=chat_id,
                audio=BufferedInputFile(audio_bytes, filename=filename),
                title=title,
                performer=artist,
                duration=duration,
                thumbnail=BufferedInputFile(thumb_bytes, filename="cover.jpg") if thumb_bytes else None,
                disable_notification=True,
            )
            file_id = sent.audio.file_id if sent.audio else ""
            try:
                await bot.delete_message(chat_id=chat_id, message_id=sent.message_id)
            except Exception:
                pass
            if file_id:
                return file_id
        except Exception as exc:
            last_err = exc
            continue
    raise DownloadError(f"Не удалось подготовить аудио для inline-отправки: {last_err}")


@router.chosen_inline_result()
async def on_chosen_inline_result(
    chosen: ChosenInlineResult,
    bot: Bot,
    repo: UserRepository,
    settings: Settings,
) -> None:
    """Download the requested song and replace the placeholder inline message with audio."""
    inline_message_id = chosen.inline_message_id
    query = (chosen.query or "").strip()
    if not inline_message_id or not query or chosen.result_id == "empty_hint":
        return

    try:
        await repo.log_event(
            telegram_id=chosen.from_user.id if chosen.from_user else None,
            event_type="inline",
            event_name="inline_send_music",
            meta=query[:255],
        )
    except Exception:
        pass

    try:
        track = await download_by_query_or_url(
            query=query,
            audio_format="mp3",
            max_duration_sec=settings.max_download_duration_sec,
        )
        cover_url = await fetch_soundcloud_oembed_cover(track.source_url) or track.thumbnail_url
        clean_cover = await download_cover_bytes(cover_url) if cover_url else None
        thumb_bytes = clean_cover or track.thumbnail_bytes

        file_id = await _upload_and_get_file_id(
            bot=bot,
            settings=settings,
            user_id=chosen.from_user.id,
            audio_bytes=track.audio_bytes,
            filename=track.filename,
            title=track.title,
            artist=track.artist,
            duration=track.duration,
            thumb_bytes=thumb_bytes,
        )

        caption = f"<b>{html.escape(track.artist)}</b> — {html.escape(track.title)}"
        await bot.edit_message_media(
            inline_message_id=inline_message_id,
            media=InputMediaAudio(
                media=file_id,
                title=track.title,
                performer=track.artist,
                duration=track.duration,
                caption=caption,
            ),
            reply_markup=_channel_keyboard(settings),
        )
    except Exception as exc:
        logger.warning("Inline download failed for %r: %s", query, exc)
        try:
            await bot.edit_message_text(
                inline_message_id=inline_message_id,
                text=f"❌ Не удалось загрузить трек: {html.escape(str(exc))}",
                reply_markup=_channel_keyboard(settings),
            )
        except Exception:
            pass
