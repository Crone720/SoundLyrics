"""Aiogram middleware that tracks user commands and inline button clicks."""

from __future__ import annotations

import logging
from typing import Any, Awaitable, Callable

from aiogram import BaseMiddleware
from aiogram.types import CallbackQuery, Message, TelegramObject

from app.database.repository import UserRepository

logger = logging.getLogger("soundlyrics_bot.metrics")


def _normalize_callback_name(data: str) -> str:
    """Group parameterized callbacks like track:lyrics:42 -> track:lyrics."""
    parts = data.split(":")
    if len(parts) >= 3 and parts[0] == "track":
        return f"{parts[0]}:{parts[1]}"
    return data[:128]


class MetricsMiddleware(BaseMiddleware):
    """Logs every command and callback click into MySQL bot_events."""

    def __init__(self, repo: UserRepository) -> None:
        self._repo = repo

    async def __call__(
        self,
        handler: Callable[[TelegramObject, dict[str, Any]], Awaitable[Any]],
        event: TelegramObject,
        data: dict[str, Any],
    ) -> Any:
        try:
            if isinstance(event, CallbackQuery) and event.from_user and event.data:
                await self._repo.log_event(
                    telegram_id=event.from_user.id,
                    event_type="click",
                    event_name=_normalize_callback_name(event.data),
                    meta=event.data[:255],
                )
            elif isinstance(event, Message) and event.from_user and event.text:
                text = event.text.strip()
                if text.startswith("/"):
                    cmd = text.split()[0].split("@")[0][:64]
                    await self._repo.log_event(
                        telegram_id=event.from_user.id,
                        event_type="command",
                        event_name=cmd,
                        meta=text[:255],
                    )
        except Exception as exc:
            logger.debug("Metrics logging skipped: %s", exc)
        return await handler(event, data)
