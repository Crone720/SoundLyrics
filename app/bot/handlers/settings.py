"""Bot preferences handlers (audio format and caption visibility)."""

from __future__ import annotations

from aiogram import F, Router
from aiogram.types import CallbackQuery

from app.bot.keyboards import build_settings_rich
from app.database.repository import UserRepository

router = Router(name="settings")


@router.callback_query(F.data == "menu:settings")
async def cb_open_settings(callback: CallbackQuery, repo: UserRepository) -> None:
    """Open settings view."""
    if not callback.from_user or not callback.message:
        return
    user = await repo.get_or_create(
        telegram_id=callback.from_user.id,
        username=callback.from_user.username,
        first_name=callback.from_user.first_name,
    )
    await callback.message.edit_text(rich_message=build_settings_rich(user))
    await callback.answer()


@router.callback_query(F.data == "settings:toggle_format")
async def cb_toggle_format(callback: CallbackQuery, repo: UserRepository) -> None:
    """Toggle between MP3 320 kbps and original audio format."""
    if not callback.from_user or not callback.message:
        return
    user = await repo.get_or_create(
        telegram_id=callback.from_user.id,
        username=callback.from_user.username,
        first_name=callback.from_user.first_name,
    )
    next_fmt = "original" if user.audio_format == "mp3" else "mp3"
    user.audio_format = await repo.set_audio_format(user.telegram_id, next_fmt)
    await callback.message.edit_text(rich_message=build_settings_rich(user))
    await callback.answer("Формат обновлён")


@router.callback_query(F.data == "settings:toggle_caption")
async def cb_toggle_caption(callback: CallbackQuery, repo: UserRepository) -> None:
    """Toggle track caption visibility."""
    if not callback.from_user or not callback.message:
        return
    user = await repo.get_or_create(
        telegram_id=callback.from_user.id,
        username=callback.from_user.username,
        first_name=callback.from_user.first_name,
    )
    user.show_caption = await repo.toggle_caption(user.telegram_id)
    await callback.message.edit_text(rich_message=build_settings_rich(user))
    await callback.answer("Настройка сохранена")
