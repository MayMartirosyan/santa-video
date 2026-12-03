# 🎅 SantaVideo — видео-поздравления от Деда Мороза

Монорепо (npm workspaces):

```
santa-video/
├─ apps/
│  ├─ web/        Next.js 15 (App Router) — лендинг + страницы /orders/[slug]
│  └─ api/        Express + PostgreSQL + воркер генерации видео (ffmpeg)
├─ packages/
│  └─ shared/     общий код (транслитерация имени → slug)
└─ docker-compose.yml   PostgreSQL 16
```

## Быстрый старт

Нужны **Node 20.6+**, **Docker** (или свой Postgres) и **ffmpeg** в `PATH`.

```bash
npm install
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local

npm run db:up        # поднять Postgres в Docker
npm run db:migrate   # создать таблицы
npm run dev          # API :4000 + сайт :3000
```

Откройте http://localhost:3000, заполните форму → вас перекинет на
`/orders/arsen-from-santa`. Через несколько секунд воркер соберёт ролик и страница сама покажет плеер.

## Как это устроено

```
Форма на лендинге ──POST /api/orders──▶ Express ──INSERT──▶ orders (status=pending)
                                                              │
                         воркер (FOR UPDATE SKIP LOCKED) ◀────┘
                                    │ ffmpeg: титры с именем, достижениями, желанием
                                    ▼
                       apps/api/media/<slug>/video.mp4 + poster.jpg  → status=ready
                                    │
/orders/<slug> (Next) ── опрос GET /api/orders/<slug> каждые 3 с ──▶ показывает видео
```

- **Slug**: имя транслитерируется (русский, армянский, латиница) → `arsen-from-santa`,
  при совпадении — `arsen-from-santa-2`. Логика лежит в `packages/shared/slug.js` и используется
  и сервером, и формой (превью ссылки).
- **Очередь** — прямо в PostgreSQL, без Redis. Можно запустить несколько API-инстансов:
  `FOR UPDATE SKIP LOCKED` не даст обработать заказ дважды. Чтобы вынести воркер отдельно,
  запустите API с `DISABLE_WORKER=1`, а воркер — отдельным процессом.
- **Видео**: положите свой ролик с Дедом Морозом в `apps/api/assets/template.mp4` —
  титры наложатся на него. Без шаблона ffmpeg рисует ночное небо со снегом.
  Чтобы подключить AI-аватар/озвучку имени (HeyGen, D-ID, ElevenLabs и т.п.), замените
  `generateVideo()` в `apps/api/src/services/videoGenerator.js` — остальной код менять не нужно.
- **Публичная страница** не показывает e-mail и данные родителя — только имя и видео.

## API

| Метод | Путь | Описание |
|---|---|---|
| `POST` | `/api/orders` | `{ childName, childAge?, achievements?, wishes?, parentName, email, plan }` → `{ slug, status, … }` |
| `GET` | `/api/orders/:slug` | статус заказа и ссылки на видео/постер |
| `POST` | `/api/feedback` | `{ name, email, message }` — форма обратной связи |
| `GET` | `/api/health` | проверка API и БД |
| `GET` | `/media/:slug/video.mp4` | готовый ролик |

Next проксирует `/api/*` и `/media/*` в Express (`next.config.mjs`), поэтому в браузере всё на одном домене.

## Фронтенд-эффекты

- **Lenis** — инерционный скролл (на нём же построен locomotive-scroll v5).
- **framer-motion** — `Parallax speed={…}` (аналог `data-scroll-speed`), `Reveal` (аналог `is-inview`),
  построчное появление заголовков, бегущая строка, скорость которой зависит от скролла, полоса прогресса.
- **Embla Carousel** — карусели примеров и отзывов (свайп, автоплей, точки, стрелки).
- Снег на canvas, параллакс-слои в hero (луна, холмы).
- **react-icons** — Instagram, TikTok, e-mail (ссылки меняются в `apps/web/lib/content.js`).
- Учтён `prefers-reduced-motion`.

Тексты, тарифы, отзывы и соцсети — в `apps/web/lib/content.js`.

## Что добавить перед продом

- Оплату: создавать заказ со статусом `awaiting_payment`, переводить в `pending` из вебхука платёжки
  (место помечено комментарием в `routes/orders.js`; не забудьте добавить статус в CHECK в миграции).
- Письмо родителю, когда видео готово (там же, где `status = 'ready'` в воркере).
- Хранение роликов в S3/R2 вместо локальной папки `media/`.
