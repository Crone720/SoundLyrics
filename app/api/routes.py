"""FastAPI v1 routes for SoundLyrics extension integration."""

from __future__ import annotations

import base64

from aiogram import Bot
from aiogram.exceptions import TelegramBadRequest, TelegramForbiddenError
from fastapi import APIRouter, HTTPException, Request, status

from app.api.schemas import (
    SendLyricsRequest,
    SendLyricsResponse,
    SendMusicRequest,
    SendMusicResponse,
    WelcomeRequest,
    WelcomeResponse,
)
from app.config import Settings
from app.database.repository import UserRepository
from app.services.downloader import DownloadError
from app.services.sender import (
    send_lyrics_to_user,
    send_music_to_user,
    send_welcome_message,
)

router = APIRouter(prefix="/v1", tags=["v1"])


def _decode_b64_text(raw_b64: str) -> str:
    """Decode UTF-8 text from base64."""
    try:
        return base64.b64decode(raw_b64.encode("ascii")).decode("utf-8")
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Некорректные данные Base64",
        ) from exc


@router.get("/health")
async def healthcheck(request: Request) -> dict[str, str]:
    """Liveness and backend identity probe for the SoundLyrics extension."""
    settings: Settings = request.app.state.settings
    live_username = getattr(request.app.state, "bot_username", None) or settings.bot_username
    return {
        "status": "ok",
        "via": "Soundlyrics Dev Backend",
        "usernamebot": str(live_username).lstrip("@"),
    }


@router.post("/welcome", response_model=WelcomeResponse)
async def welcome(payload: WelcomeRequest, request: Request) -> WelcomeResponse:
    """Verify extension token and send welcome confirmation in Telegram."""
    repo: UserRepository = request.app.state.repo
    bot: Bot = request.app.state.bot

    user = await repo.get_by_token(payload.token)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Неверный токен. Получите актуальный токен в боте.",
        )

    try:
        await send_welcome_message(bot, user)
    except TelegramForbiddenError as exc:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Бот заблокирован в Telegram. Разблокируйте бота и нажмите /start.",
        ) from exc
    except TelegramBadRequest as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Ошибка Telegram: {exc.message}",
        ) from exc

    await repo.mark_connected(user.telegram_id)
    await repo.log_event(user.telegram_id, "api", "welcome")
    return WelcomeResponse(
        ok=True,
        message="Вы успешно подключились к Telegram-боту!",
        username=user.username,
        audio_format=user.audio_format,
    )


@router.post("/sendMusic", response_model=SendMusicResponse)
async def send_music(payload: SendMusicRequest, request: Request) -> SendMusicResponse:
    """Download a SoundCloud track and deliver it to the user's Telegram chat."""
    repo: UserRepository = request.app.state.repo
    bot: Bot = request.app.state.bot
    settings: Settings = request.app.state.settings

    user = await repo.get_by_token(payload.token)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Неверный или устаревший токен. Подключите бота заново.",
        )

    track_url = (payload.url or "").strip()
    if not track_url and payload.url_base64:
        track_url = _decode_b64_text(payload.url_base64).strip()
    if not track_url:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Не передана ссылка на трек SoundCloud",
        )

    try:
        result = await send_music_to_user(
            bot=bot,
            repo=repo,
            settings=settings,
            user=user,
            track_url=track_url,
            title=payload.title,
            artist=payload.artist,
            artwork_url=payload.artwork_url,
        )
    except DownloadError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc
    except TelegramForbiddenError as exc:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Бот заблокирован в Telegram. Разблокируйте его и повторите.",
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Не удалось отправить трек: {exc}",
        ) from exc

    return SendMusicResponse(
        ok=True,
        title=result["title"],
        artist=result["artist"],
        format=result["format"],
    )


@router.post("/sendLyrics", response_model=SendLyricsResponse)
async def send_lyrics(payload: SendLyricsRequest, request: Request) -> SendLyricsResponse:
    """Deliver lyrics (.lrc or .txt, original or translated) as a file in Telegram."""
    repo: UserRepository = request.app.state.repo
    bot: Bot = request.app.state.bot

    user = await repo.get_by_token(payload.token)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Неверный или устаревший токен. Подключите бота заново.",
        )

    content = (payload.content or "").strip()
    if not content and payload.content_base64:
        content = _decode_b64_text(payload.content_base64).strip()
    if not content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Текст песни пуст",
        )

    try:
        result = await send_lyrics_to_user(
            bot=bot,
            repo=repo,
            user=user,
            fmt=payload.format,
            content=content,
            title=payload.title,
            artist=payload.artist,
        )
    except TelegramForbiddenError as exc:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Бот заблокирован в Telegram. Разблокируйте его и повторите.",
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Не удалось отправить текст: {exc}",
        ) from exc

    return SendLyricsResponse(
        ok=True,
        filename=result["filename"],
        format=result["format"],
    )
