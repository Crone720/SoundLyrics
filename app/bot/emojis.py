"""Button emoji registry supporting Telegram custom_emoji_id with Unicode fallback."""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class ButtonEmoji:
    """Holds optional Telegram custom_emoji_id and fallback Unicode emoji."""

    fallback: str
    custom_id: str | None = None


BUTTON_EMOJIS: dict[str, ButtonEmoji] = {
    "connect": ButtonEmoji(fallback="🔗", custom_id=None),
    "token": ButtonEmoji(fallback="🔑", custom_id=None),
    "settings": ButtonEmoji(fallback="⚙️", custom_id=None),
    "regen": ButtonEmoji(fallback="🔄", custom_id=None),
    "github": ButtonEmoji(fallback="💻", custom_id=None),
    "support": ButtonEmoji(fallback="🆘", custom_id=None),
    "audio": ButtonEmoji(fallback="🎵", custom_id=None),
    "caption": ButtonEmoji(fallback="📝", custom_id=None),
    "back": ButtonEmoji(fallback="⬅️", custom_id=None),
    "confirm": ButtonEmoji(fallback="✅", custom_id=None),
    "cancel": ButtonEmoji(fallback="✖️", custom_id=None),
    "admin": ButtonEmoji(fallback="🛡️", custom_id=None),
    "server": ButtonEmoji(fallback="🖥️", custom_id=None),
    "users": ButtonEmoji(fallback="👥", custom_id=None),
    "stats": ButtonEmoji(fallback="📊", custom_id=None),
    "broadcast": ButtonEmoji(fallback="📢", custom_id=None),
    "deps": ButtonEmoji(fallback="⬆️", custom_id=None),
    "restart": ButtonEmoji(fallback="♻️", custom_id=None),
}
