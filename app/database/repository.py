"""User, track history, and event metrics persistence layer."""

from __future__ import annotations

import secrets
from dataclasses import dataclass

import aiomysql


@dataclass(slots=True)
class UserRecord:
    """Represents a Telegram user connected to SoundLyrics."""

    telegram_id: int
    username: str | None
    first_name: str | None
    token: str
    is_connected: bool
    audio_format: str
    show_caption: bool
    tracks_sent: int
    lyrics_sent: int

    @classmethod
    def from_row(cls, row: dict) -> UserRecord:
        """Build a UserRecord from an aiomysql DictCursor row."""
        return cls(
            telegram_id=int(row["telegram_id"]),
            username=row.get("username"),
            first_name=row.get("first_name"),
            token=str(row["token"]),
            is_connected=bool(row["is_connected"]),
            audio_format=str(row.get("audio_format") or "mp3"),
            show_caption=bool(row.get("show_caption", 1)),
            tracks_sent=int(row.get("tracks_sent") or 0),
            lyrics_sent=int(row.get("lyrics_sent") or 0),
        )


@dataclass(slots=True)
class TrackHistoryRecord:
    """Represents a sent track stored for on-demand lyrics/cover buttons."""

    id: int
    telegram_id: int
    title: str
    artist: str
    source_url: str
    cover_url: str | None
    duration: int | None

    @classmethod
    def from_row(cls, row: dict) -> TrackHistoryRecord:
        """Build a TrackHistoryRecord from an aiomysql DictCursor row."""
        return cls(
            id=int(row["id"]),
            telegram_id=int(row["telegram_id"]),
            title=str(row["title"]),
            artist=str(row["artist"]),
            source_url=str(row["source_url"]),
            cover_url=row.get("cover_url"),
            duration=int(row["duration"]) if row.get("duration") is not None else None,
        )


def generate_secure_token() -> str:
    """Generate a high-entropy URL-safe token."""
    return f"sl_{secrets.token_urlsafe(24)}"


class UserRepository:
    """Async repository for managing users, tokens, tracks, and metrics."""

    def __init__(self, pool: aiomysql.Pool) -> None:
        self._pool = pool

    async def get_by_telegram_id(self, telegram_id: int) -> UserRecord | None:
        """Fetch a user by Telegram ID."""
        query = "SELECT * FROM users WHERE telegram_id = %s LIMIT 1"
        async with self._pool.acquire() as conn:
            async with conn.cursor(aiomysql.DictCursor) as cur:
                await cur.execute(query, (telegram_id,))
                row = await cur.fetchone()
        return UserRecord.from_row(row) if row else None

    async def get_by_token(self, token: str) -> UserRecord | None:
        """Fetch a user by unique extension token."""
        cleaned = token.strip()
        if not cleaned:
            return None
        query = "SELECT * FROM users WHERE token = %s LIMIT 1"
        async with self._pool.acquire() as conn:
            async with conn.cursor(aiomysql.DictCursor) as cur:
                await cur.execute(query, (cleaned,))
                row = await cur.fetchone()
        return UserRecord.from_row(row) if row else None

    async def get_or_create(
        self,
        telegram_id: int,
        username: str | None = None,
        first_name: str | None = None,
    ) -> UserRecord:
        """Return existing user or create a new one with a unique token."""
        existing = await self.get_by_telegram_id(telegram_id)
        if existing:
            if existing.username != username or existing.first_name != first_name:
                query = "UPDATE users SET username = %s, first_name = %s WHERE telegram_id = %s"
                async with self._pool.acquire() as conn:
                    async with conn.cursor() as cur:
                        await cur.execute(query, (username, first_name, telegram_id))
                existing.username = username
                existing.first_name = first_name
            return existing

        token = generate_secure_token()
        query = (
            "INSERT INTO users (telegram_id, username, first_name, token) "
            "VALUES (%s, %s, %s, %s)"
        )
        async with self._pool.acquire() as conn:
            async with conn.cursor() as cur:
                await cur.execute(query, (telegram_id, username, first_name, token))
        return UserRecord(
            telegram_id=telegram_id,
            username=username,
            first_name=first_name,
            token=token,
            is_connected=False,
            audio_format="mp3",
            show_caption=True,
            tracks_sent=0,
            lyrics_sent=0,
        )

    async def regenerate_token(self, telegram_id: int) -> str:
        """Issue a fresh token and invalidate the previous one."""
        new_token = generate_secure_token()
        query = "UPDATE users SET token = %s, is_connected = 0 WHERE telegram_id = %s"
        async with self._pool.acquire() as conn:
            async with conn.cursor() as cur:
                await cur.execute(query, (new_token, telegram_id))
        return new_token

    async def mark_connected(self, telegram_id: int) -> None:
        """Mark the user's extension as connected."""
        query = "UPDATE users SET is_connected = 1 WHERE telegram_id = %s"
        async with self._pool.acquire() as conn:
            async with conn.cursor() as cur:
                await cur.execute(query, (telegram_id,))

    async def set_audio_format(self, telegram_id: int, audio_format: str) -> str:
        """Update preferred audio format ('mp3' or 'original')."""
        normalized = "original" if audio_format == "original" else "mp3"
        query = "UPDATE users SET audio_format = %s WHERE telegram_id = %s"
        async with self._pool.acquire() as conn:
            async with conn.cursor() as cur:
                await cur.execute(query, (normalized, telegram_id))
        return normalized

    async def toggle_caption(self, telegram_id: int) -> bool:
        """Toggle track caption visibility in Telegram messages."""
        user = await self.get_by_telegram_id(telegram_id)
        next_val = not user.show_caption if user else True
        query = "UPDATE users SET show_caption = %s WHERE telegram_id = %s"
        async with self._pool.acquire() as conn:
            async with conn.cursor() as cur:
                await cur.execute(query, (1 if next_val else 0, telegram_id))
        return next_val

    async def increment_tracks_sent(self, telegram_id: int) -> None:
        """Increment sent tracks counter."""
        query = "UPDATE users SET tracks_sent = tracks_sent + 1 WHERE telegram_id = %s"
        async with self._pool.acquire() as conn:
            async with conn.cursor() as cur:
                await cur.execute(query, (telegram_id,))

    async def increment_lyrics_sent(self, telegram_id: int) -> None:
        """Increment sent lyrics counter."""
        query = "UPDATE users SET lyrics_sent = lyrics_sent + 1 WHERE telegram_id = %s"
        async with self._pool.acquire() as conn:
            async with conn.cursor() as cur:
                await cur.execute(query, (telegram_id,))

    async def save_track_history(
        self,
        telegram_id: int,
        title: str,
        artist: str,
        source_url: str,
        cover_url: str | None,
        duration: int | None,
    ) -> int:
        """Persist track metadata so inline lyrics/cover buttons always work."""
        query = (
            "INSERT INTO tracks_history (telegram_id, title, artist, source_url, cover_url, duration) "
            "VALUES (%s, %s, %s, %s, %s, %s)"
        )
        async with self._pool.acquire() as conn:
            async with conn.cursor() as cur:
                await cur.execute(
                    query,
                    (
                        telegram_id,
                        title[:300],
                        artist[:300],
                        source_url[:1024],
                        cover_url[:1024] if cover_url else None,
                        duration,
                    ),
                )
                return int(cur.lastrowid)

    async def get_track_history(self, track_id: int) -> TrackHistoryRecord | None:
        """Fetch saved track metadata by ID."""
        query = "SELECT * FROM tracks_history WHERE id = %s LIMIT 1"
        async with self._pool.acquire() as conn:
            async with conn.cursor(aiomysql.DictCursor) as cur:
                await cur.execute(query, (track_id,))
                row = await cur.fetchone()
        return TrackHistoryRecord.from_row(row) if row else None

    async def log_event(
        self,
        telegram_id: int | None,
        event_type: str,
        event_name: str,
        meta: str | None = None,
    ) -> None:
        """Record a user click, command, or API event for bot analytics."""
        query = (
            "INSERT INTO bot_events (telegram_id, event_type, event_name, meta) "
            "VALUES (%s, %s, %s, %s)"
        )
        async with self._pool.acquire() as conn:
            async with conn.cursor() as cur:
                await cur.execute(
                    query,
                    (
                        telegram_id,
                        event_type[:32],
                        event_name[:128],
                        meta[:255] if meta else None,
                    ),
                )

    async def get_all_user_ids(self) -> list[int]:
        """Return all registered Telegram user IDs for broadcasting."""
        query = "SELECT telegram_id FROM users"
        async with self._pool.acquire() as conn:
            async with conn.cursor() as cur:
                await cur.execute(query)
                rows = await cur.fetchall()
        return [int(r[0]) for r in rows]

    async def get_user_metrics(self) -> dict:
        """Aggregate user activity and top clicked actions."""
        async with self._pool.acquire() as conn:
            async with conn.cursor(aiomysql.DictCursor) as cur:
                await cur.execute(
                    "SELECT COUNT(*) AS total, SUM(is_connected) AS connected FROM users"
                )
                u_row = await cur.fetchone() or {}

                await cur.execute(
                    "SELECT COUNT(DISTINCT telegram_id) AS active_24h "
                    "FROM bot_events WHERE telegram_id IS NOT NULL "
                    "AND created_at >= NOW() - INTERVAL 1 DAY"
                )
                a24 = (await cur.fetchone() or {}).get("active_24h") or 0

                await cur.execute(
                    "SELECT COUNT(DISTINCT telegram_id) AS active_7d "
                    "FROM bot_events WHERE telegram_id IS NOT NULL "
                    "AND created_at >= NOW() - INTERVAL 7 DAY"
                )
                a7d = (await cur.fetchone() or {}).get("active_7d") or 0

                await cur.execute(
                    "SELECT event_type, event_name, COUNT(*) AS cnt "
                    "FROM bot_events "
                    "GROUP BY event_type, event_name "
                    "ORDER BY cnt DESC LIMIT 6"
                )
                top_events = await cur.fetchall() or []

                await cur.execute(
                    "SELECT telegram_id, username, first_name, tracks_sent, lyrics_sent "
                    "FROM users ORDER BY updated_at DESC LIMIT 5"
                )
                recent_users = await cur.fetchall() or []

        return {
            "total": int(u_row.get("total") or 0),
            "connected": int(u_row.get("connected") or 0),
            "active_24h": int(a24),
            "active_7d": int(a7d),
            "top_events": top_events,
            "recent_users": recent_users,
        }

    async def get_bot_stats(self) -> dict:
        """Aggregate global bot delivery and event statistics."""
        async with self._pool.acquire() as conn:
            async with conn.cursor(aiomysql.DictCursor) as cur:
                await cur.execute(
                    "SELECT COALESCE(SUM(tracks_sent), 0) AS tracks_total, "
                    "COALESCE(SUM(lyrics_sent), 0) AS lyrics_total FROM users"
                )
                totals = await cur.fetchone() or {}

                await cur.execute(
                    "SELECT COUNT(*) AS cnt FROM tracks_history "
                    "WHERE created_at >= NOW() - INTERVAL 1 DAY"
                )
                tracks_24h = (await cur.fetchone() or {}).get("cnt") or 0

                await cur.execute(
                    "SELECT COUNT(*) AS cnt FROM bot_events WHERE event_name = 'track:cover'"
                )
                covers_total = (await cur.fetchone() or {}).get("cnt") or 0

                await cur.execute(
                    "SELECT COUNT(*) AS cnt FROM bot_events WHERE event_name = 'track:lyrics'"
                )
                bot_lyrics_total = (await cur.fetchone() or {}).get("cnt") or 0

                await cur.execute(
                    "SELECT COUNT(*) AS total_ev, "
                    "SUM(CASE WHEN created_at >= NOW() - INTERVAL 1 DAY THEN 1 ELSE 0 END) AS ev_24h, "
                    "SUM(CASE WHEN created_at >= NOW() - INTERVAL 7 DAY THEN 1 ELSE 0 END) AS ev_7d "
                    "FROM bot_events"
                )
                ev = await cur.fetchone() or {}

        return {
            "tracks_total": int(totals.get("tracks_total") or 0),
            "tracks_24h": int(tracks_24h),
            "lyrics_total": int(totals.get("lyrics_total") or 0),
            "bot_lyrics_total": int(bot_lyrics_total),
            "covers_total": int(covers_total),
            "events_total": int(ev.get("total_ev") or 0),
            "events_24h": int(ev.get("ev_24h") or 0),
            "events_7d": int(ev.get("ev_7d") or 0),
        }
