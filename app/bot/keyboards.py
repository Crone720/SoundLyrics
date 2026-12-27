from __future__ import annotations

from aiogram.types import (
    CopyTextButton,
    InputRichBlockButtons,
    InputRichBlockDivider,
    InputRichBlockFooter,
    InputRichBlockParagraph,
    InputRichBlockSectionHeading,
    InputRichMessage,
    RichMessageButton,
    RichTextBold,
    RichTextCode,
    RichTextCustomEmoji,
    RichTextItalic,
)

from app.bot.emojis import BUTTON_EMOJIS
from app.config import Settings
from app.database.repository import UserRecord


def _button_label(text: str, emoji_key: str | None = None):

    emoji = BUTTON_EMOJIS.get(emoji_key) if emoji_key else None
    if emoji and emoji.custom_id:
        return [
            RichTextCustomEmoji(
                custom_emoji_id=emoji.custom_id,
                alternative_text=emoji.fallback,
            ),
            f" {text}",
        ]
    if emoji:
        return f"{emoji.fallback} {text}"
    return text


def make_rich_button(
    text: str,
    *,
    callback_data: str | None = None,
    url: str | None = None,
    copy_text: str | None = None,
    style: str | None = None,
    emoji_key: str | None = None,
) -> RichMessageButton:

    kwargs: dict = {"text": _button_label(text, emoji_key)}
    if callback_data is not None:
        kwargs["callback_data"] = callback_data
    if url is not None:
        kwargs["url"] = url
    if copy_text is not None:
        kwargs["copy_text"] = CopyTextButton(text=copy_text)
    if style is not None:
        kwargs["style"] = style
    return RichMessageButton(**kwargs)


def build_main_menu_rich(user: UserRecord, settings: Settings) -> InputRichMessage:

    primary_label = "Мой токен подключения" if user.is_connected else "Подключить расширение"
    status_text = "Подключено" if user.is_connected else "Не подключено"
    fmt_text = "MP3 320 kbps" if user.audio_format == "mp3" else "Оригинал"

    blocks: list = [
        InputRichBlockSectionHeading(text="Главное меню", size=1),
        InputRichBlockParagraph(text="Выбирай, куда пойдём"),
        InputRichBlockButtons(
            buttons=[
                make_rich_button(
                    primary_label,
                    callback_data="menu:token",
                    style="primary",
                    emoji_key="connect",
                )
            ]
        ),
        InputRichBlockButtons(
            buttons=[
                make_rich_button(
                    "Настройки",
                    callback_data="menu:settings",
                    emoji_key="settings",
                ),
                make_rich_button(
                    "Новый токен",
                    callback_data="token:confirm_regen",
                    emoji_key="regen",
                ),
            ]
        ),
        InputRichBlockButtons(
            buttons=[
                make_rich_button(
                    "GitHub",
                    url=settings.github_url,
                    emoji_key="github",
                ),
                make_rich_button(
                    "Поддержка",
                    url=settings.support_url,
                    emoji_key="support",
                ),
            ]
        ),
    ]

    if user.telegram_id in settings.admin_ids_set:
        blocks.append(
            InputRichBlockButtons(
                buttons=[
                    make_rich_button(
                        "Админ-панель",
                        callback_data="admin:home",
                        style="primary",
                        emoji_key="admin",
                    )
                ]
            )
        )

    blocks.append(
        InputRichBlockFooter(
            text=(
                f"Статус: {status_text} · {fmt_text} · "
                f"Треков: {user.tracks_sent} · Текстов: {user.lyrics_sent}"
            )
        )
    )
    return InputRichMessage(blocks=blocks)


def build_token_rich(user: UserRecord) -> InputRichMessage:

    return InputRichMessage(
        blocks=[
            InputRichBlockSectionHeading(text="Подключение SoundLyrics", size=1),
            InputRichBlockParagraph(
                text=[
                    "Ваш персональный токен:\n",
                    RichTextCode(text=user.token),
                ]
            ),
            InputRichBlockParagraph(
                text=[
                    "1. Откройте SoundCloud → окно ",
                    RichTextBold(text="SoundLyrics"),
                    " → ",
                    RichTextBold(text="Настройки"),
                    "\n2. В блоке ",
                    RichTextBold(text="Telegram Бот"),
                    " вставьте токен\n3. Нажмите ",
                    RichTextBold(text="Подключить"),
                ]
            ),
            InputRichBlockButtons(
                buttons=[
                    make_rich_button(
                        "Скопировать токен",
                        copy_text=user.token,
                        style="primary",
                        emoji_key="token",
                    )
                ]
            ),
            InputRichBlockButtons(
                buttons=[
                    make_rich_button(
                        "Перевыпустить",
                        callback_data="token:confirm_regen",
                        emoji_key="regen",
                    ),
                    make_rich_button(
                        "Главное меню",
                        callback_data="menu:home",
                        emoji_key="back",
                    ),
                ]
            ),
            InputRichBlockFooter(
                text=RichTextItalic(
                    text="Никому не передавайте токен — по нему бот отправляет файлы именно вам."
                )
            ),
        ]
    )


def build_regen_confirm_rich() -> InputRichMessage:

    return InputRichMessage(
        blocks=[
            InputRichBlockSectionHeading(text="Перевыпустить токен?", size=1),
            InputRichBlockParagraph(
                text=(
                    "Старый токен сразу перестанет работать. "
                    "Новый нужно будет снова вставить в настройках расширения."
                )
            ),
            InputRichBlockButtons(
                buttons=[
                    make_rich_button(
                        "Да, перевыпустить",
                        callback_data="token:regen",
                        style="primary",
                        emoji_key="confirm",
                    ),
                    make_rich_button(
                        "Отмена",
                        callback_data="menu:home",
                        emoji_key="cancel",
                    ),
                ]
            ),
        ]
    )


def build_settings_rich(user: UserRecord) -> InputRichMessage:

    fmt_val = "MP3 320 kbps" if user.audio_format == "mp3" else "Оригинал"
    cap_val = "Вкл" if user.show_caption else "Выкл"

    return InputRichMessage(
        blocks=[
            InputRichBlockSectionHeading(text="Настройки бота", size=1),
            InputRichBlockParagraph(
                text=[
                    "Формат аудио: ",
                    RichTextBold(text=fmt_val),
                    "\nПодпись к треку: ",
                    RichTextBold(text=cap_val),
                ]
            ),
            InputRichBlockDivider(),
            InputRichBlockButtons(
                buttons=[
                    make_rich_button(
                        f"Формат: {fmt_val}",
                        callback_data="settings:toggle_format",
                        style="primary",
                        emoji_key="audio",
                    )
                ]
            ),
            InputRichBlockButtons(
                buttons=[
                    make_rich_button(
                        f"Подпись к треку: {cap_val}",
                        callback_data="settings:toggle_caption",
                        emoji_key="caption",
                    )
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
