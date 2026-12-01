"""Async MySQL connection pool and schema initialization."""

from __future__ import annotations

import aiomysql

from app.config import Settings

SCHEMA_STATEMENTS = [
    """
    CREATE TABLE IF NOT EXISTS users (
        telegram_id BIGINT PRIMARY KEY,
        username VARCHAR(255) NULL,
        first_name VARCHAR(255) NULL,
        token VARCHAR(64) NOT NULL UNIQUE,
        is_connected TINYINT(1) NOT NULL DEFAULT 0,
        audio_format VARCHAR(16) NOT NULL DEFAULT 'mp3',
        show_caption TINYINT(1) NOT NULL DEFAULT 1,
        tracks_sent INT NOT NULL DEFAULT 0,
        lyrics_sent INT NOT NULL DEFAULT 0,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    """,
    """
    CREATE TABLE IF NOT EXISTS tracks_history (
        id BIGINT AUTO_INCREMENT PRIMARY KEY,
        telegram_id BIGINT NOT NULL,
        title VARCHAR(300) NOT NULL,
        artist VARCHAR(300) NOT NULL,
        source_url VARCHAR(1024) NOT NULL,
        cover_url VARCHAR(1024) NULL,
        duration INT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_tracks_tg (telegram_id),
        INDEX idx_tracks_created (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    """,
    """
    CREATE TABLE IF NOT EXISTS bot_events (
        id BIGINT AUTO_INCREMENT PRIMARY KEY,
        telegram_id BIGINT NULL,
        event_type VARCHAR(32) NOT NULL,
        event_name VARCHAR(128) NOT NULL,
        meta VARCHAR(255) NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_events_type_name (event_type, event_name),
        INDEX idx_events_created (created_at),
        INDEX idx_events_tg (telegram_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    """,
]


async def create_db_pool(settings: Settings) -> aiomysql.Pool:
    """Create localhost-only aiomysql pool and ensure tables exist."""
    pool = await aiomysql.create_pool(
        host=settings.mysql_host,
        port=settings.mysql_port,
        user=settings.mysql_user,
        password=settings.mysql_password.get_secret_value(),
        db=settings.mysql_database,
        charset="utf8mb4",
        autocommit=True,
        minsize=1,
        maxsize=10,
    )
    async with pool.acquire() as conn:
        async with conn.cursor() as cur:
            for stmt in SCHEMA_STATEMENTS:
                await cur.execute(stmt)
    return pool
