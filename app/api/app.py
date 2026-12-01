"""FastAPI application factory."""

from __future__ import annotations

from aiogram import Bot
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import router as v1_router
from app.config import Settings
from app.database.repository import UserRepository


def create_api_app(bot: Bot, repo: UserRepository, settings: Settings) -> FastAPI:
    """Create and configure the FastAPI application."""
    app = FastAPI(
        title="SoundLyrics Telegram API",
        version="1.0.0",
        docs_url=None,
        redoc_url=None,
    )
    app.state.bot = bot
    app.state.repo = repo
    app.state.settings = settings

    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type", "Accept"],
    )
    app.include_router(v1_router)
    return app
