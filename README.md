<p align="center">
  <a href="https://t.me/nodehost_bot?start=638">
    <img src="https://raw.githubusercontent.com/Crone720/Discord-AutoVoice/refs/heads/main/readme-components/NodeHost%20-%20%20Github%20banner.png" width="100%" alt="NodeHost">
  </a>
</p>

# SoundLyrics Backend (Telegram Bot + FastAPI)

Официальный self-hosted бэкенд для расширения **[SoundLyrics](https://github.com/Crone720/SoundLyrics)**: Telegram-бот на **Aiogram 3** (Rich Messages, Inline Mode, админ-панель, метрики) + **FastAPI** API + **MySQL** (`aiomysql`) + **yt-dlp / FFmpeg**.

Любой пользователь может развернуть собственный экземпляр этого бэкенда на своём VPS и подключить его прямо в настройках расширения (**Настройки → Telegram Бот → Указать свой API сервер**).

---

## Возможности

- **Rich Messages (Telegram Bot API 10+):** меню, настройки, экран токена, админ-панель и карточки отправленных треков с кнопками прямо внутри пузыря сообщения (`style="primary"`, `CopyTextButton`, поддержка `custom_emoji_id`).
- **Отправка треков в 1 клик (`/v1/sendMusic`):**
  - скачивание с SoundCloud через `yt-dlp` + `FFmpeg` (выбор формата в боте: **MP3 320 kbps** или **Оригинал**);
  - автоматический fallback на YouTube при DRM / региональных ограничениях на SoundCloud;
  - чистая квадратная обложка с SoundCloud (через oEmbed);
  - под каждым треком кнопки **«Получить текст»** (отправляет текст сообщением + `.txt` в формате LRC) и **«Получить обложку»** (полноразмерное фото).
- **Отправка текстов из расширения (`/v1/sendLyrics`):** `lrc`, `lrc_translate`, `text`, `text_translate` файлами `.lrc` / `.txt`.
- **Inline Mode:** введите `@ваш_бот <название песни или ссылка>` в любом чате — бот покажет статус загрузки и заменит сообщение на готовый аудиофайл.
- **Метрики и Админ-панель (`/admin`):**
  - **Метрика сервера** (CPU, RAM, диск, аптайм, статус `mysql` / `nginx`);
  - **Метрика пользователей** (активные за 24ч / 7д, топ кликов и событий, последние пользователи);
  - **Статистика** отправок треков, текстов и обложек;
  - **Рассылка** всем пользователям с подтверждением и отчётом;
  - **Обновление зависимостей** (`pip install --upgrade yt-dlp aiogram ...`) и перезапуск через `systemd`.
- **Безопасность:** все секреты хранятся в `.env` через `pydantic-settings` + `SecretStr`; MySQL слушает строго на `127.0.0.1`.

---

## Структура проекта

```text
├── .env.example            # Шаблон переменных окружения
├── pyproject.toml          # Настройки PEP 8 / Ruff
├── requirements.txt        # Зависимости Python
├── main.py                 # Единая точка входа (Aiogram 3 + Uvicorn)
└── app/
    ├── config.py           # Pydantic BaseSettings + SecretStr
    ├── database/
    │   ├── pool.py         # Пул aiomysql + автомиграция таблиц
    │   └── repository.py   # Пользователи, токены, история треков, метрики
    ├── services/
    │   ├── downloader.py   # yt-dlp загрузчик (SoundCloud + YouTube fallback)
    │   ├── lyrics.py       # Серверный поиск текстов LRCLIB + SoundCloud oEmbed cover
    │   └── sender.py       # Доставка Rich Audio, текстов и приветствий
    ├── bot/
    │   ├── emojis.py       # Реестр эмодзи / custom_emoji_id
    │   ├── keyboards.py    # Rich Message конструкторы
    │   ├── middlewares/
    │   │   └── metrics.py  # Сбор метрик кликов и команд
    │   └── handlers/
    │       ├── start.py        # /start, /start connect, главное меню
    │       ├── token.py        # Просмотр и перевыпуск токена
    │       ├── settings.py     # Формат аудио и подпись к треку
    │       ├── track_actions.py# Кнопки «Получить текст» и «Получить обложку»
    │       ├── inline.py       # Inline Mode (@bot <песня / ссылка>)
    │       └── admin.py        # Админ-панель (/admin)
    └── api/
        ├── app.py          # Фабрика FastAPI + CORS
        ├── schemas.py      # Pydantic-схемы запросов и ответов
        └── routes.py       # /v1/health, /v1/welcome, /v1/sendMusic, /v1/sendLyrics
```

---

## Быстрая установка на Ubuntu / Debian VPS

### 1. Системные пакеты

```bash
sudo apt update
sudo apt install -y mysql-server nginx ffmpeg python3-venv python3-pip certbot python3-certbot-nginx
```

### 2. Настройка локального MySQL (закрыт извне)

Убедитесь, что в `/etc/mysql/mysql.conf.d/mysqld.cnf` стоит `bind-address = 127.0.0.1`, и создайте БД:

```sql
CREATE DATABASE soundlyrics_bot CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'soundlyrics'@'127.0.0.1' IDENTIFIED BY 'STRONG_PASSWORD';
GRANT ALL PRIVILEGES ON soundlyrics_bot.* TO 'soundlyrics'@'127.0.0.1';
FLUSH PRIVILEGES;
```

### 3. Установка бота и API

```bash
git clone -b Backend https://github.com/Crone720/SoundLyrics.git /home/soundlyrics_bot
cd /home/soundlyrics_bot
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
cp .env.example .env
nano .env
```

Заполните в `.env`:
- `BOT_TOKEN` — токен от `@BotFather`
- `BOT_USERNAME` — username бота без `@`
- `ADMIN_IDS` — ваш Telegram ID (или несколько через запятую)
- `MYSQL_PASSWORD` — пароль пользователя `soundlyrics`
- `PUBLIC_API_URL` — ваш домен (например, `https://api.example.com`)

> [!IMPORTANT]
> **Обязательно для работы Inline Mode (`@ваш_бот <песня / ссылка>`):**
> Откройте `@BotFather` → `/mybots` → ваш бот → **Bot Settings**:
> 1. **Inline Mode** → **Turn on**
> 2. **Inline Feedback** → выберите **`100%`**
>
> Без включения **Inline Feedback = 100%** Telegram не отправляет боту событие `chosen_inline_result`, и бот не сможет заменить заглушку загрузки на скачанный трек.

### 4. Nginx + HTTPS (Let's Encrypt)

```nginx
server {
    listen 80;
    server_name api.example.com;
    client_max_body_size 50M;

    location / {
        proxy_pass http://127.0.0.1:8085;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 180s;
    }
}
```

```bash
sudo certbot --nginx -d api.example.com --redirect
```

### 5. Запуск через systemd

```ini
[Unit]
Description=SoundLyrics Telegram Bot and FastAPI Service
After=network-online.target mysql.service

[Service]
Type=simple
User=root
WorkingDirectory=/home/soundlyrics_bot
ExecStart=/home/soundlyrics_bot/.venv/bin/python /home/soundlyrics_bot/main.py
Restart=always
RestartSec=5
Environment=PYTHONUNBUFFERED=1

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now soundlyrics-bot.service
```

---

## API Эндпоинты

| Метод | Путь | Описание |
| --- | --- | --- |
| `GET` | `/v1/health` | Проверка сервера: `{"status":"ok","via":"Soundlyrics Dev Backend","usernamebot":"..."}` |
| `POST` | `/v1/welcome` | Проверка токена `{ "token": "..." }` и отправка приветствия в Telegram |
| `POST` | `/v1/sendMusic` | Загрузка и отправка трека `{ "token", "url", "title", "artist", "artwork_url" }` |
| `POST` | `/v1/sendLyrics` | Отправка текста `{ "token", "format": "lrc\|lrc_translate\|text\|text_translate", "content", "title", "artist" }` |

---

## Подключение своего сервера в расширении SoundLyrics

1. Откройте окно **SoundLyrics** → **Настройки** → **Telegram Бот**.
2. Нажмите на ссылку **«Указать свой API сервер»**.
3. Введите ваш URL (например, `https://api.example.com`) и нажмите **«Проверить и применить»**.
4. Расширение проверит `/v1/health` и автоматически переключится на ваш сервер и вашего Telegram-бота.
