"""Start command and main menu navigation handlers."""

from __future__ import annotations

from aiogram import F, Router
from aiogram.filters import CommandObject, CommandStart
from aiogram.types import CallbackQuery, Message

from app.bot.keyboards import build_main_menu_rich, build_token_rich
from app.config import Settings
from app.database.repository import UserRepository

router = Router(name="start")


@router.message(CommandStart())
async def cmd_start(
    message: Message,
    command: CommandObject,
    repo: UserRepository,
    settings: Settings,
) -> None:
    """Handle /start and /start connect deep links with Rich Messages."""
    if not message.from_user:
        return
    user = await repo.get_or_create(
        telegram_id=message.from_user.id,
        username=message.from_user.username,
        first_name=message.from_user.first_name,
    )

    if command.args and command.args.strip().lower() == "connect":
        await message.answer_rich(build_token_rich(user))
        return

    await message.answer_rich(build_main_menu_rich(user, settings))


@router.callback_query(F.data == "menu:home")
async def cb_menu_home(
    callback: CallbackQuery,
    repo: UserRepository,
    settings: Settings,
) -> None:
    """Return to the main menu."""
    if not callback.from_user or not callback.message:
        return
    user = await repo.get_or_create(
        telegram_id=callback.from_user.id,
        username=callback.from_user.username,
        first_name=callback.from_user.first_name,
    )
    await callback.message.edit_text(rich_message=build_main_menu_rich(user, settings))
    await callback.answer()
