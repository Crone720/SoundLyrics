"""Unified entrypoint running Aiogram 3 polling and FastAPI (uvicorn) together."""

from __future__ import annotations

import asyncio
import logging
import time

import uvicorn
from aiogram import Bot, Dispatcher
from aiogram.client.default import DefaultBotProperties
from aiogram.enums import ParseMode
from aiogram.fsm.storage.memory import MemoryStorage

from app.api.app import create_api_app
from app.bot.handlers import admin as admin_handler
from app.bot.handlers import inline as inline_handler
from app.bot.handlers import settings as settings_handler
from app.bot.handlers import start as start_handler
from app.bot.handlers import token as token_handler
from app.bot.handlers import track_actions as track_actions_handler
from app.bot.middlewares.metrics import MetricsMiddleware
from app.config import get_settings
from app.database.pool import create_db_pool
from app.database.repository import UserRepository

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
)
logger = logging.getLogger("soundlyrics_bot")


async def run() -> None:
    """Initialize DB pool, Aiogram dispatcher, and FastAPI server."""
    started_at = time.time()
    settings = get_settings()
    pool = await create_db_pool(settings)
    repo = UserRepository(pool)

    bot = Bot(
        token=settings.bot_token.get_secret_value(),
        default=DefaultBotProperties(parse_mode=ParseMode.HTML),
    )
    me = await bot.get_me()
    live_username = (me.username or settings.bot_username).lstrip("@")
    settings.bot_username = live_username

    dp = Dispatcher(storage=MemoryStorage())
    dp["repo"] = repo
    dp["settings"] = settings
    dp["bot_started_at"] = started_at

    metrics_mw = MetricsMiddleware(repo)
    dp.message.middleware(metrics_mw)
    dp.callback_query.middleware(metrics_mw)

    dp.include_router(admin_handler.router)
    dp.include_router(inline_handler.router)
    dp.include_router(start_handler.router)
    dp.include_router(token_handler.router)
    dp.include_router(settings_handler.router)
    dp.include_router(track_actions_handler.router)

    api_app = create_api_app(bot=bot, repo=repo, settings=settings)
    api_app.state.bot_username = live_username
    uvicorn_config = uvicorn.Config(
        app=api_app,
        host=settings.api_host,
        port=settings.api_port,
        log_level="info",
        access_log=True,
    )
    server = uvicorn.Server(uvicorn_config)

    logger.info(
        "Starting SoundLyrics bot (@%s) and FastAPI on %s:%s",
        settings.bot_username,
        settings.api_host,
        settings.api_port,
    )

    await bot.delete_webhook(drop_pending_updates=True)

    api_task = asyncio.create_task(server.serve(), name="fastapi-server")
    bot_task = asyncio.create_task(
        dp.start_polling(
            bot,
            handle_signals=False,
            allowed_updates=dp.resolve_used_update_types(),
        ),
        name="aiogram-polling",
    )

    try:
        done, pending = await asyncio.wait(
            {api_task, bot_task},
            return_when=asyncio.FIRST_COMPLETED,
        )
        for task in done:
            exc = task.exception()
            if exc:
                raise exc
        for task in pending:
            task.cancel()
    finally:
        server.should_exit = True
        await bot.session.close()
        pool.close()
        await pool.wait_closed()
        logger.info("Shutdown complete.")


if __name__ == "__main__":
    asyncio.run(run())
