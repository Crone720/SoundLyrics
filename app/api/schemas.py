"""Pydantic request and response schemas for the SoundLyrics API."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


class WelcomeRequest(BaseModel):
    """Payload for connecting the extension with a bot token."""

    token: str = Field(..., min_length=8, max_length=128)


class WelcomeResponse(BaseModel):
    """Response returned on successful token verification."""

    ok: bool = True
    message: str
    username: str | None = None
    audio_format: str = "mp3"


class SendMusicRequest(BaseModel):
    """Payload for sending a SoundCloud track to Telegram."""

    token: str = Field(..., min_length=8, max_length=128)
    url: str | None = Field(default=None, max_length=2048)
    url_base64: str | None = Field(default=None, max_length=4096)
    title: str = Field(default="", max_length=300)
    artist: str = Field(default="", max_length=300)
    artwork_url: str = Field(default="", max_length=1024)


class SendMusicResponse(BaseModel):
    """Response returned after delivering an audio track."""

    ok: bool = True
    title: str
    artist: str
    format: str


class SendLyricsRequest(BaseModel):
    """Payload for sending lyrics (.lrc or .txt) to Telegram."""

    token: str = Field(..., min_length=8, max_length=128)
    format: Literal["lrc", "lrc_translate", "text", "text_translate"]
    content: str | None = Field(default=None, max_length=500_000)
    content_base64: str | None = Field(default=None, max_length=700_000)
    title: str = Field(default="", max_length=300)
    artist: str = Field(default="", max_length=300)


class SendLyricsResponse(BaseModel):
    """Response returned after delivering a lyrics file."""

    ok: bool = True
    filename: str
    format: str
