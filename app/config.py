"""Application configuration loaded from environment variables."""

from functools import lru_cache

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Typed application settings with SecretStr protection for credentials."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    bot_token: SecretStr
    bot_username: str = "soundlyrics_ai_bot"
    public_api_url: str = "https://scapi.runs-at.dev"
    admin_ids: str = ""

    mysql_host: str = "127.0.0.1"
    mysql_port: int = 3306
    mysql_user: str = "soundlyrics"
    mysql_password: SecretStr
    mysql_database: str = "soundlyrics_bot"

    api_host: str = "127.0.0.1"
    api_port: int = 8085
    max_download_duration_sec: int = 1200

    github_url: str = "https://github.com/Crone720/SoundLyrics"
    support_url: str = "https://t.me/jsjsjsnp"
    channel_url: str = "https://t.me/laguna_vkripa"

    @property
    def admin_ids_set(self) -> set[int]:
        """Parse comma-separated ADMIN_IDS into a set of integers."""
        result: set[int] = set()
        for chunk in self.admin_ids.split(","):
            part = chunk.strip()
            if part.isdigit():
                result.add(int(part))
        return result


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached settings instance."""
    return Settings()
