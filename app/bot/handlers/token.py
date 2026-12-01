"""Token display and regeneration handlers."""

from __future__ import annotations

from aiogram import F, Router
from aiogram.types import CallbackQuery

from app.bot.keyboards import build_regen_confirm_rich, build_token_rich
from app.database.repository import UserRepository

router = Router(name="token")


@router.callback_query(F.data == "menu:token")
async def cb_show_token(callback: CallbackQuery, repo: UserRepository) -> None:
    """Show the user's current connection token."""
    if not callback.from_user or not callback.message:
        return
    user = await repo.get_or_create(
        telegram_id=callback.from_user.id,
        username=callback.from_user.username,
        first_name=callback.from_user.first_name,
    )
    await callback.message.edit_text(rich_message=build_token_rich(user))
    await callback.answer()


@router.callback_query(F.data == "token:confirm_regen")
async def cb_confirm_regen(callback: CallbackQuery) -> None:
    """Ask confirmation before rotating the token."""
    if not callback.message:
        return
    await callback.message.edit_text(rich_message=build_regen_confirm_rich())
    await callback.answer()


@router.callback_query(F.data == "token:regen")
async def cb_regen_token(callback: CallbackQuery, repo: UserRepository) -> None:
    """Generate a new token and display it."""
    if not callback.from_user or not callback.message:
        return
    user = await repo.get_or_create(
        telegram_id=callback.from_user.id,
        username=callback.from_user.username,
        first_name=callback.from_user.first_name,
    )
    user.token = await repo.regenerate_token(user.telegram_id)
    user.is_connected = False
    await callback.message.edit_text(rich_message=build_token_rich(user))
    await callback.answer("Токен обновлён")
