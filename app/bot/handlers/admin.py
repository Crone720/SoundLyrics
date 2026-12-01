"""Rich Message Admin Panel: server metrics, user analytics, stats, broadcast, updater."""

from __future__ import annotations

import asyncio
import os
import sys
import time
from importlib.metadata import PackageNotFoundError, version

import psutil
from aiogram import Bot, F, Router
from aiogram.exceptions import TelegramForbiddenError
from aiogram.filters import Command
from aiogram.fsm.context import FSMContext
from aiogram.fsm.state import State, StatesGroup
from aiogram.types import (
    CallbackQuery,
    InputRichBlockButtons,
    InputRichBlockDivider,
    InputRichBlockFooter,
    InputRichBlockParagraph,
    InputRichBlockSectionHeading,
    InputRichMessage,
    Message,
    RichTextBold,
    RichTextCode,
)

from app.bot.keyboards import make_rich_button
from app.config import Settings
from app.database.repository import UserRepository

router = Router(name="admin")

UPGRADE_PACKAGES = [
    "yt-dlp",
    "aiogram",
    "fastapi",
    "uvicorn",
    "aiomysql",
    "pydantic-settings",
    "psutil",
]


class BroadcastStates(StatesGroup):
    """FSM states for composing and confirming a broadcast message."""

    waiting_content = State()
    confirm = State()


def _is_admin(user_id: int | None, settings: Settings) -> bool:
    """Return True if the Telegram user ID is listed in ADMIN_IDS."""
    return user_id is not None and user_id in settings.admin_ids_set


def _format_uptime(seconds: float) -> str:
    """Format seconds into compact human-readable uptime."""
    total = int(max(0, seconds))
    days, rem = divmod(total, 86400)
    hours, rem = divmod(rem, 3600)
    mins, _ = divmod(rem, 60)
    if days > 0:
        return f"{days}д {hours}ч {mins}м"
    if hours > 0:
        return f"{hours}ч {mins}м"
    return f"{mins}м"


def _build_admin_home_rich() -> InputRichMessage:
    """Build main Admin Panel Rich Message."""
    return InputRichMessage(
        blocks=[
            InputRichBlockSectionHeading(text="Админ-панель", size=1),
            InputRichBlockParagraph(text="Управление сервером, метриками и рассылкой"),
            InputRichBlockButtons(
                buttons=[
                    make_rich_button(
                        "Метрика сервера",
                        callback_data="admin:server",
                        style="primary",
                        emoji_key="server",
                    )
                ]
            ),
            InputRichBlockButtons(
                buttons=[
                    make_rich_button(
                        "Метрика пользователей",
                        callback_data="admin:users",
                        emoji_key="users",
                    ),
                    make_rich_button(
                        "Статистика",
                        callback_data="admin:stats",
                        emoji_key="stats",
                    ),
                ]
            ),
            InputRichBlockButtons(
                buttons=[
                    make_rich_button(
                        "Рассылка",
                        callback_data="admin:broadcast",
                        emoji_key="broadcast",
                    ),
                    make_rich_button(
                        "Обновить зависимости",
                        callback_data="admin:deps",
                        emoji_key="deps",
                    ),
                ]
            ),
            InputRichBlockButtons(
                buttons=[
                    make_rich_button(
                        "Главное меню",
                        callback_data="menu:home",
                        emoji_key="back",
                    )
                ]
            ),
        ]
    )


async def _check_systemd_active(service: str) -> str:
    """Return compact systemd unit status."""
    try:
        proc = await asyncio.create_subprocess_exec(
            "systemctl",
            "is-active",
            service,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
        )
        out, _ = await proc.communicate()
        return out.decode().strip() or "unknown"
    except Exception:
        return "unknown"


@router.message(Command("admin"))
async def cmd_admin(message: Message, settings: Settings, state: FSMContext) -> None:
    """Open admin panel via /admin command."""
    if not _is_admin(message.from_user.id if message.from_user else None, settings):
        return
    await state.clear()
    await message.answer_rich(_build_admin_home_rich())


@router.callback_query(F.data == "admin:home")
async def cb_admin_home(
    callback: CallbackQuery,
    settings: Settings,
    state: FSMContext,
) -> None:
    """Return to Admin Panel home screen."""
    if not callback.from_user or not callback.message:
        return
    if not _is_admin(callback.from_user.id, settings):
        await callback.answer("Нет доступа", show_alert=True)
        return
    await state.clear()
    await callback.message.edit_text(rich_message=_build_admin_home_rich())
    await callback.answer()


@router.callback_query(F.data == "admin:server")
async def cb_admin_server(
    callback: CallbackQuery,
    settings: Settings,
    bot_started_at: float,
) -> None:
    """Show live VPS CPU, RAM, Disk, uptime, and service health."""
    if not callback.from_user or not callback.message:
        return
    if not _is_admin(callback.from_user.id, settings):
        await callback.answer("Нет доступа", show_alert=True)
        return

    cpu = psutil.cpu_percent(interval=0.2)
    mem = psutil.virtual_memory()
    disk = psutil.disk_usage("/")
    proc = psutil.Process(os.getpid())
    bot_mem_mb = proc.memory_info().rss / (1024 * 1024)
    srv_uptime = _format_uptime(time.time() - psutil.boot_time())
    bot_uptime = _format_uptime(time.time() - bot_started_at)
    mysql_st, nginx_st = await asyncio.gather(
        _check_systemd_active("mysql"),
        _check_systemd_active("nginx"),
    )

    rich = InputRichMessage(
        blocks=[
            InputRichBlockSectionHeading(text="Метрика сервера", size=1),
            InputRichBlockParagraph(
                text=[
                    "CPU: ",
                    RichTextBold(text=f"{cpu:.1f}%"),
                    "\nRAM: ",
                    RichTextBold(
                        text=(
                            f"{mem.used / (1024**3):.2f} / "
                            f"{mem.total / (1024**3):.2f} ГБ ({mem.percent:.0f}%)"
                        )
                    ),
                    "\nДиск (/): ",
                    RichTextBold(
                        text=(
                            f"{disk.used / (1024**3):.1f} / "
                            f"{disk.total / (1024**3):.1f} ГБ ({disk.percent:.0f}%)"
                        )
                    ),
                    "\nПроцесс бота: ",
                    RichTextBold(text=f"{bot_mem_mb:.1f} МБ"),
                ]
            ),
            InputRichBlockDivider(),
            InputRichBlockParagraph(
                text=[
                    "Аптайм сервера: ",
                    RichTextBold(text=srv_uptime),
                    "\nАптайм бота: ",
                    RichTextBold(text=bot_uptime),
                    "\nСлужбы: ",
                    RichTextCode(text=f"mysql={mysql_st} | nginx={nginx_st}"),
                ]
            ),
            InputRichBlockButtons(
                buttons=[
                    make_rich_button(
                        "Обновить",
                        callback_data="admin:server",
                        style="primary",
                        emoji_key="regen",
                    ),
                    make_rich_button(
                        "В админку",
                        callback_data="admin:home",
                        emoji_key="back",
                    ),
                ]
            ),
        ]
    )
    await callback.message.edit_text(rich_message=rich)
    await callback.answer()


@router.callback_query(F.data == "admin:users")
async def cb_admin_users(
    callback: CallbackQuery,
    settings: Settings,
    repo: UserRepository,
) -> None:
    """Show user engagement metrics and most clicked buttons."""
    if not callback.from_user or not callback.message:
        return
    if not _is_admin(callback.from_user.id, settings):
        await callback.answer("Нет доступа", show_alert=True)
        return

    m = await repo.get_user_metrics()
    top_lines = [
        f"• {ev['event_name']} ({ev['event_type']}): {ev['cnt']}"
        for ev in m["top_events"]
    ] or ["• Пока нет событий"]

    recent_lines = []
    for u in m["recent_users"]:
        uname = f"@{u['username']}" if u.get("username") else str(u["telegram_id"])
        recent_lines.append(
            f"• {uname} — треков: {u['tracks_sent']}, текстов: {u['lyrics_sent']}"
        )
    if not recent_lines:
        recent_lines = ["• Нет пользователей"]

    rich = InputRichMessage(
        blocks=[
            InputRichBlockSectionHeading(text="Метрика пользователей", size=1),
            InputRichBlockParagraph(
                text=[
                    "Всего пользователей: ",
                    RichTextBold(text=str(m["total"])),
                    "\nПодключено расширений: ",
                    RichTextBold(text=str(m["connected"])),
                    "\nАктивны за 24ч: ",
                    RichTextBold(text=str(m["active_24h"])),
                    " · за 7д: ",
                    RichTextBold(text=str(m["active_7d"])),
                ]
            ),
            InputRichBlockDivider(),
            InputRichBlockParagraph(
                text=[
                    RichTextBold(text="Топ кликов и событий:\n"),
                    "\n".join(top_lines),
                ]
            ),
            InputRichBlockDivider(),
            InputRichBlockParagraph(
                text=[
                    RichTextBold(text="Последние пользователи:\n"),
                    "\n".join(recent_lines),
                ]
            ),
            InputRichBlockButtons(
                buttons=[
                    make_rich_button(
                        "Обновить",
                        callback_data="admin:users",
                        style="primary",
                        emoji_key="regen",
                    ),
                    make_rich_button(
                        "В админку",
                        callback_data="admin:home",
                        emoji_key="back",
                    ),
                ]
            ),
        ]
    )
    await callback.message.edit_text(rich_message=rich)
    await callback.answer()


@router.callback_query(F.data == "admin:stats")
async def cb_admin_stats(
    callback: CallbackQuery,
    settings: Settings,
    repo: UserRepository,
) -> None:
    """Show overall delivery and event statistics."""
    if not callback.from_user or not callback.message:
        return
    if not _is_admin(callback.from_user.id, settings):
        await callback.answer("Нет доступа", show_alert=True)
        return

    st = await repo.get_bot_stats()
    rich = InputRichMessage(
        blocks=[
            InputRichBlockSectionHeading(text="Статистика бота", size=1),
            InputRichBlockParagraph(
                text=[
                    "Отправлено треков: ",
                    RichTextBold(text=str(st["tracks_total"])),
                    f" (за 24ч: {st['tracks_24h']})",
                    "\nОтправлено текстов (всего): ",
                    RichTextBold(text=str(st["lyrics_total"])),
                    "\nЗапросов текста из бота: ",
                    RichTextBold(text=str(st["bot_lyrics_total"])),
                    "\nЗапросов обложки из бота: ",
                    RichTextBold(text=str(st["covers_total"])),
                ]
            ),
            InputRichBlockDivider(),
            InputRichBlockParagraph(
                text=[
                    "Событий за 24ч: ",
                    RichTextBold(text=str(st["events_24h"])),
                    "\nСобытий за 7 дней: ",
                    RichTextBold(text=str(st["events_7d"])),
                    "\nВсего событий: ",
                    RichTextBold(text=str(st["events_total"])),
                ]
            ),
            InputRichBlockButtons(
                buttons=[
                    make_rich_button(
                        "Обновить",
                        callback_data="admin:stats",
                        style="primary",
                        emoji_key="regen",
                    ),
                    make_rich_button(
                        "В админку",
                        callback_data="admin:home",
                        emoji_key="back",
                    ),
                ]
            ),
        ]
    )
    await callback.message.edit_text(rich_message=rich)
    await callback.answer()


@router.callback_query(F.data == "admin:broadcast")
async def cb_admin_broadcast_start(
    callback: CallbackQuery,
    settings: Settings,
    state: FSMContext,
) -> None:
    """Start broadcast composition flow."""
    if not callback.from_user or not callback.message:
        return
    if not _is_admin(callback.from_user.id, settings):
        await callback.answer("Нет доступа", show_alert=True)
        return

    await state.set_state(BroadcastStates.waiting_content)
    rich = InputRichMessage(
        blocks=[
            InputRichBlockSectionHeading(text="Рассылка пользователям", size=1),
            InputRichBlockParagraph(
                text=(
                    "Отправьте сообщение (текст или фото с подписью), "
                    "которое нужно разослать всем пользователям бота."
                )
            ),
            InputRichBlockButtons(
                buttons=[
                    make_rich_button(
                        "Отмена",
                        callback_data="admin:home",
                        emoji_key="cancel",
                    )
                ]
            ),
        ]
    )
    await callback.message.edit_text(rich_message=rich)
    await callback.answer()


@router.message(BroadcastStates.waiting_content)
async def msg_broadcast_receive(
    message: Message,
    settings: Settings,
    repo: UserRepository,
    state: FSMContext,
) -> None:
    """Store admin broadcast message and ask for confirmation."""
    if not _is_admin(message.from_user.id if message.from_user else None, settings):
        return

    users = await repo.get_all_user_ids()
    await state.update_data(
        src_chat_id=message.chat.id,
        src_message_id=message.message_id,
    )
    await state.set_state(BroadcastStates.confirm)

    rich = InputRichMessage(
        blocks=[
            InputRichBlockSectionHeading(text="Подтверждение рассылки", size=1),
            InputRichBlockParagraph(
                text=[
                    "Сообщение выше будет отправлено ",
                    RichTextBold(text=f"{len(users)} пользователям"),
                    ". Подтвердить запуск?",
                ]
            ),
            InputRichBlockButtons(
                buttons=[
                    make_rich_button(
                        "Отправить всем",
                        callback_data="admin:broadcast_confirm",
                        style="primary",
                        emoji_key="confirm",
                    ),
                    make_rich_button(
                        "Отмена",
                        callback_data="admin:home",
                        emoji_key="cancel",
                    ),
                ]
            ),
        ]
    )
    await message.answer_rich(rich)


@router.callback_query(F.data == "admin:broadcast_confirm", BroadcastStates.confirm)
async def cb_admin_broadcast_confirm(
    callback: CallbackQuery,
    bot: Bot,
    settings: Settings,
    repo: UserRepository,
    state: FSMContext,
) -> None:
    """Execute broadcast to all registered users with gentle rate-limiting."""
    if not callback.from_user or not callback.message:
        return
    if not _is_admin(callback.from_user.id, settings):
        await callback.answer("Нет доступа", show_alert=True)
        return

    data = await state.get_data()
    src_chat_id = data.get("src_chat_id")
    src_message_id = data.get("src_message_id")
    await state.clear()

    if not src_chat_id or not src_message_id:
        await callback.answer("Сообщение для рассылки не найдено", show_alert=True)
        return

    await callback.answer("Рассылка запущена...")
    user_ids = await repo.get_all_user_ids()
    sent = 0
    blocked = 0
    failed = 0

    for uid in user_ids:
        try:
            await bot.copy_message(
                chat_id=uid,
                from_chat_id=src_chat_id,
                message_id=src_message_id,
            )
            sent += 1
        except TelegramForbiddenError:
            blocked += 1
        except Exception:
            failed += 1
        await asyncio.sleep(0.05)

    rich = InputRichMessage(
        blocks=[
            InputRichBlockSectionHeading(text="Рассылка завершена", size=1),
            InputRichBlockParagraph(
                text=[
                    "Доставлено: ",
                    RichTextBold(text=str(sent)),
                    "\nЗаблокировали бота: ",
                    RichTextBold(text=str(blocked)),
                    "\nОшибки: ",
                    RichTextBold(text=str(failed)),
                ]
            ),
            InputRichBlockButtons(
                buttons=[
                    make_rich_button(
                        "В админку",
                        callback_data="admin:home",
                        style="primary",
                        emoji_key="back",
                    )
                ]
            ),
        ]
    )
    await callback.message.edit_text(rich_message=rich)


def _get_pkg_versions_text() -> str:
    """Return formatted installed versions of core dependencies."""
    lines = []
    for pkg in UPGRADE_PACKAGES:
        try:
            ver = version(pkg)
        except PackageNotFoundError:
            ver = "—"
        lines.append(f"{pkg}=={ver}")
    return "\n".join(lines)


@router.callback_query(F.data == "admin:deps")
async def cb_admin_deps(callback: CallbackQuery, settings: Settings) -> None:
    """Show installed dependency versions and upgrade action."""
    if not callback.from_user or not callback.message:
        return
    if not _is_admin(callback.from_user.id, settings):
        await callback.answer("Нет доступа", show_alert=True)
        return

    rich = InputRichMessage(
        blocks=[
            InputRichBlockSectionHeading(text="Зависимости", size=1),
            InputRichBlockParagraph(
                text=[
                    "Текущие версии пакетов:\n",
                    RichTextCode(text=_get_pkg_versions_text()),
                ]
            ),
            InputRichBlockButtons(
                buttons=[
                    make_rich_button(
                        "Обновить пакеты (pip)",
                        callback_data="admin:deps_run",
                        style="primary",
                        emoji_key="deps",
                    )
                ]
            ),
            InputRichBlockButtons(
                buttons=[
                    make_rich_button(
                        "Перезапустить бота",
                        callback_data="admin:restart",
                        emoji_key="restart",
                    ),
                    make_rich_button(
                        "В админку",
                        callback_data="admin:home",
                        emoji_key="back",
                    ),
                ]
            ),
        ]
    )
    await callback.message.edit_text(rich_message=rich)
    await callback.answer()


@router.callback_query(F.data == "admin:deps_run")
async def cb_admin_deps_run(callback: CallbackQuery, settings: Settings) -> None:
    """Run pip install --upgrade for core dependencies asynchronously."""
    if not callback.from_user or not callback.message:
        return
    if not _is_admin(callback.from_user.id, settings):
        await callback.answer("Нет доступа", show_alert=True)
        return

    await callback.answer("Обновляем зависимости...")
    await callback.message.edit_text(
        rich_message=InputRichMessage(
            blocks=[
                InputRichBlockSectionHeading(text="Обновление зависимостей", size=1),
                InputRichBlockParagraph(
                    text="Выполняется pip install --upgrade (yt-dlp, aiogram, fastapi и др.)..."
                ),
            ]
        )
    )

    proc = await asyncio.create_subprocess_exec(
        sys.executable,
        "-m",
        "pip",
        "install",
        "--upgrade",
        *UPGRADE_PACKAGES,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.STDOUT,
    )
    out, _ = await proc.communicate()
    output_tail = "\n".join(out.decode(errors="replace").strip().splitlines()[-8:])
    status_label = "Успешно обновлено" if proc.returncode == 0 else f"Ошибка (код {proc.returncode})"

    rich = InputRichMessage(
        blocks=[
            InputRichBlockSectionHeading(text="Обновление зависимостей", size=1),
            InputRichBlockParagraph(
                text=[
                    "Результат: ",
                    RichTextBold(text=status_label),
                    "\n\n",
                    RichTextCode(text=output_tail[:900] or "OK"),
                ]
            ),
            InputRichBlockButtons(
                buttons=[
                    make_rich_button(
                        "Перезапустить бота",
                        callback_data="admin:restart",
                        style="primary",
                        emoji_key="restart",
                    ),
                    make_rich_button(
                        "В админку",
                        callback_data="admin:home",
                        emoji_key="back",
                    ),
                ]
            ),
            InputRichBlockFooter(
                text="Перезапустите бота, чтобы применить новые версии библиотек."
            ),
        ]
    )
    await callback.message.edit_text(rich_message=rich)


@router.callback_query(F.data == "admin:restart")
async def cb_admin_restart(callback: CallbackQuery, settings: Settings) -> None:
    """Trigger graceful process exit so systemd restarts the bot cleanly."""
    if not callback.from_user or not callback.message:
        return
    if not _is_admin(callback.from_user.id, settings):
        await callback.answer("Нет доступа", show_alert=True)
        return

    await callback.answer("Перезапускаем бота...")
    await callback.message.edit_text(
        rich_message=InputRichMessage(
            blocks=[
                InputRichBlockSectionHeading(text="Перезапуск бота", size=1),
                InputRichBlockParagraph(
                    text="Бот перезапускается через systemd (~5 секунд)..."
                ),
            ]
        )
    )
    loop = asyncio.get_running_loop()
    loop.call_later(1.0, os._exit, 0)
