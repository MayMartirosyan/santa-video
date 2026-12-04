# 🎅 SantaVideo — видео-поздравления от Деда Мороза

Монорепо (npm workspaces): лендинг на **3 языках** (հայերեն / русский / English), оплата,
автоматическая генерация видео и админка.

```
santa-video/
├─ apps/
│  ├─ web/        Next.js 15 — сайт /hy /ru /en, страницы заказов, оплата, админка /admin
│  └─ api/        Express + PostgreSQL + воркер генерации видео (ffmpeg)
├─ packages/
│  └─ shared/     общий код: транслитерация имени → slug, тарифы и цены
└─ docker-compose.yml   PostgreSQL 16
```

## Быстрый старт

Нужны **Node 20.6+**, **Docker** (или свой Postgres) и **ffmpeg** в `PATH`.

```bash
npm install
cp apps/api/.env.example apps/api/.env          # тут пароль админки и способ оплаты
cp apps/web/.env.example apps/web/.env.local

npm run db:up        # Postgres в Docker
npm run db:migrate   # таблицы (миграции 001 и 002)
npm run dev          # API :4000 + сайт :3000
```

- Сайт: http://localhost:3000 → перекинет на `/ru`, `/hy` или `/en` (по языку браузера)
- Админка: http://localhost:3000/admin — пароль `ADMIN_PASSWORD` из `apps/api/.env` (по умолчанию `change-me`)

---

## Как работает система

Есть **два способа** получить видео — оба кончаются одной и той же страницей `/orders/<имя>-from-santa`.

### 1. Клиент сам — после оплаты (автоматически)

```
 Лендинг                 API                         Воркер                    Страница заказа
 ───────                 ───                         ──────                    ───────────────
 форма заказа ──POST /api/orders──▶ заказ: awaiting_payment
                         ◀── checkoutUrl
 оплата (mock / Stripe) ──────────▶ markPaid() ──▶ status: pending
                                                    │
                                     каждые 4 с ◀───┘ берёт заказ из очереди
                                                    ffmpeg собирает видео
                                                    status: ready ─────────▶ /hy/orders/arsen-from-santa
                                                                              (страница сама опрашивает
                                                                               API и показывает плеер)
```

Статусы заказа: `awaiting_payment → pending → processing → ready` (или `failed`).

### 2. Вы — из админки в один клик

`/admin` → блок **«Видео в один клик»** → имя ребёнка, язык, (по желанию) достижения и желание →
**«Сделать видео»**. Заказ создаётся сразу оплаченным, воркер начинает генерацию, в таблице
статус меняется в реальном времени. Дальше — кнопка «копировать ссылку» и отправляете родителям.

В таблице заказов для каждой строки есть:

| Кнопка | Что делает |
|---|---|
| 💲 | Отметить оплаченным вручную (оплатили переводом) → видео уходит в очередь |
| ▶ / ⟳ | Сгенерировать сейчас / перегенерировать (например, после смены шаблона) |
| ↗ | Открыть страницу заказа |
| ⧉ | Скопировать ссылку |
| 🗑 | Удалить заказ вместе с видео |

Вкладка **«Обратная связь»** — сообщения из формы контактов на сайте.

---

## Оплата

Переключается в `apps/api/.env` → `PAYMENT_PROVIDER`:

| Значение | Как работает |
|---|---|
| `mock` *(по умолчанию)* | Тестовая страница оплаты на сайте, кнопка «Оплатить» — деньги не списываются. Для разработки. |
| `stripe` | Stripe Checkout. Нужны `STRIPE_SECRET_KEY` и `STRIPE_WEBHOOK_SECRET`; вебхук: `POST https://ваш-api/api/payments/stripe/webhook`, событие `checkout.session.completed`. |
| `none` | Без оплаты: заказ с сайта сразу уходит на генерацию. |

**Армянские эквайринги** (Ameriabank vPOS, Idram, Telcell, ArCa) подключаются по той же схеме в
`apps/api/src/services/payments.js`: `createCheckout()` возвращает ссылку на оплату,
вебхук/колбэк банка вызывает `markPaid(slug, paymentId)` — всё остальное уже работает.

Сумма всегда берётся на сервере из `packages/shared/plans.js` (клиент не может подменить цену).
Валюта зависит от языка видео: `hy → AMD`, `ru → RUB`, `en → USD`.

---

## Языки

- Тексты сайта: `apps/web/i18n/dictionaries/{hy,ru,en}.js` — структура у всех трёх одинаковая.
- Адреса: `/hy`, `/ru`, `/en`. `middleware.js` выбирает язык по cookie → языку браузера → `ru`.
  Старые ссылки вида `/orders/arsen-from-santa` тоже работают — middleware добавит язык.
- Язык **видео** выбирается в форме заказа отдельно от языка сайта; титры в ролике —
  `TEXTS` в `apps/api/src/services/videoGenerator.js`.
- Шрифты: Unbounded + Manrope (латиница/кириллица) и Noto Sans Armenian для армянских букв.

## Видео: говорящий Дед Мороз на ИИ

Как делается ролик (`apps/api/src/services/videoGenerator.js`):

```
данные заказа ──▶ 1. текст речи         шаблоны на hy/ru/en (+ Claude шлифует, если есть ключ)
              ──▶ 2. голос               ElevenLabs eleven_v3 — один «дедушкин» голос на 3 языка
              ──▶ 3. оживление фото      fal.ai → VEED Fabric: портрет говорит этим голосом
              ──▶ 4. монтаж              заставка с именем → Дед Мороз → снег, плашка, музыка
```

Длина: «Классика» ≈ 1 мин, «Волшебство» ≈ 1,5 мин, «Чудо» ≈ 2 мин.
Себестоимость при Fabric 480p: ≈ $5–9 за ролик (+ копейки за голос).

### Бесплатный тест на Mac ($0)

Голос Microsoft Edge (армянский Hayk, русский Dmitry, английский Guy) + фото Деда Мороза
с медленным наездом камеры. Губы не двигаются — это проверка всего процесса без затрат.

```bash
brew install ffmpeg pipx && pipx ensurepath && pipx install edge-tts   # один раз
# положите портрет Деда Мороза в apps/api/assets/santa.jpg
npm run video:test -- --name Արսեն --locale hy --age 6 --wishes "փոքրիկ շնիկ"
npm run video:test -- --name Арсен --locale ru --plan premium
```

Где взять фото бесплатно: бесплатные генераторы картинок (Gemini, ChatGPT, Microsoft Designer)
по описанию из `apps/api/scripts/generate-santa-image.js`, или стоки с бесплатной лицензией (Pexels, Unsplash).
Для режима `ai` (оживление) используйте сгенерированное лицо, а не фото реального человека.

Голос Edge — неофициальный бесплатный сервис: для тестов отлично, для продажи переключитесь
на ElevenLabs (`TTS_PROVIDER=elevenlabs`, тариф Starter даёт коммерческую лицензию).

### Запуск по шагам (говорящий Дед Мороз)

1. **Ключи** в `apps/api/.env`:
   - `ELEVENLABS_API_KEY` — [elevenlabs.io](https://elevenlabs.io) → Settings → API Keys
   - `ELEVENLABS_VOICE_ID` — голос Деда Мороза. В Voice Library найдите тёплый пожилой мужской голос
     или создайте в **Voice Design** по описанию: *«warm, deep, kind elderly man, slightly raspy, jolly grandfather»*.
     Один голос говорит на всех трёх языках.
   - `FAL_KEY` — [fal.ai](https://fal.ai) → Dashboard → Keys
   - *(необязательно)* `ANTHROPIC_API_KEY` — чтобы Claude делал речь ещё естественнее
2. **Лицо Деда Мороза**: `npm run santa:image` → 4 варианта в `apps/api/assets/santa-options/` →
   лучший скопируйте в `apps/api/assets/santa.jpg`.
3. **Тест без сайта и базы**:
   ```bash
   npm run video:test -- --name Арсен --locale ru --age 6 \
     --achievements "научился кататься на велосипеде" --wishes "большой конструктор"
   npm run video:test -- --name Մարիամ --locale hy --plan premium
   npm run video:test -- --name Emma --locale en --mode voice   # сначала дёшево подобрать голос
   npm run video:test -- --name Арсен --script-only              # только текст речи, бесплатно
   ```
   Видео появится в `apps/api/media/_test/…/video.mp4`.
4. Дальше всё работает само: заказы с сайта и кнопка «Сделать видео» в админке используют тот же процесс.
   В админке у каждого заказа видно режим, длину и **текст речи**.

Без ключей система не ломается: `VIDEO_MODE=auto` выбирает лучший доступный режим
(`ai` → `voice` → `titles`), а `TTS_PROVIDER=auto` — ElevenLabs или бесплатный edge-tts.

## API

| Метод | Путь | Описание |
|---|---|---|
| `POST` | `/api/orders` | `{ childName, childAge?, achievements?, wishes?, parentName, email, plan, locale }` → `{ slug, checkoutUrl, … }` |
| `GET` | `/api/orders/:slug` | публичный статус заказа |
| `POST` | `/api/orders/:slug/checkout` | новая ссылка на оплату |
| `POST` | `/api/payments/mock/:slug/confirm` | тестовая оплата (только `mock`) |
| `POST` | `/api/payments/stripe/webhook` | вебхук Stripe |
| `POST` | `/api/feedback` | форма обратной связи |
| `POST` | `/api/admin/login` | `{ password }` → `{ token }` |
| `GET` | `/api/admin/stats` · `/api/admin/orders` · `/api/admin/feedback` | данные для админки (Bearer token) |
| `POST` | `/api/admin/orders` | видео в один клик |
| `POST` | `/api/admin/orders/:id/generate` · `/mark-paid` | действия с заказом |
| `DELETE` | `/api/admin/orders/:id` | удалить заказ и видео |

## SEO

Что уже настроено:

- **Мета-теги на 3 языках**: свои title/description/keywords для `/hy`, `/ru`, `/en`
  (`seo` в словарях `i18n/dictionaries/*.js`).
- **hreflang + canonical**: каждая языковая версия ссылается на остальные и на `x-default`.
- **`/sitemap.xml`** с языковыми альтернативами и **`/robots.txt`** (закрыты `/admin`, `/api/`,
  `/media/`, страницы оплаты).
- **Структурированные данные (JSON-LD)**: Organization, WebSite, WebPage, Product с ценами
  в валюте языка (AggregateOffer), FAQPage.
- **Open Graph и Twitter Card**: картинка 1200×630 на каждом языке (`public/og/*.jpg`) —
  красивое превью ссылки в Telegram, WhatsApp, Facebook. У страниц заказа превью — кадр из видео ребёнка.
- **Приватность детей**: страницы заказов, оплата и сами видео — `noindex`
  (meta-тег + заголовок `X-Robots-Tag`), в sitemap не попадают.
- **Иконки и PWA-манифест**: favicon (SVG + ICO), apple-touch-icon, `manifest.webmanifest`.
- **Core Web Vitals**: первый экран появляется на чистом CSS, без ожидания JavaScript (быстрый LCP);
  шрифты через `next/font` с `display: swap`; один `h1` на страницу, остальные заголовки — `h2/h3`.
- **Доступность**: skip-link, видимый фокус, дубли бегущих строк скрыты от скринридеров,
  счётчики дублируются текстом для поисковиков.

После деплоя:

1. Укажите боевой домен в `NEXT_PUBLIC_SITE_URL`.
2. Добавьте сайт в [Google Search Console](https://search.google.com/search-console) и
   [Яндекс Вебмастер](https://webmaster.yandex.ru), вставьте коды в `GOOGLE_SITE_VERIFICATION`
   и `YANDEX_VERIFICATION`, отправьте `https://ваш-домен/sitemap.xml`.
3. Проверьте разметку в [Rich Results Test](https://search.google.com/test/rich-results)
   и превью ссылки в [opengraph.xyz](https://www.opengraph.xyz).
4. **Замените примеры отзывов и цифры** («12 000+ видео», «4.9») на реальные — сейчас это
   демо-тексты. Разметку отзывов (Review / AggregateRating) добавляйте только для настоящих
   отзывов клиентов: за выдуманные Google снимает расширенные сниппеты.

## Дизайн

Тёмная тема «Aurora Night»: северное сияние и зерно на фоне, стеклянные карточки,
плавающее меню-«таблетка», макет видео с 3D-наклоном за курсором, «стопка» карточек
в разделе «Как это работает», bento-сетка преимуществ, карточка тарифа с бегущей
градиентной рамкой, бесконечные ленты отзывов, магнитные кнопки.
Плавный скролл — Lenis (на нём построен locomotive-scroll v5), анимации — framer-motion,
карусель — Embla.

## Перед продом

- Сменить `ADMIN_PASSWORD`, задать `ADMIN_SECRET`.
- Подключить реальную оплату (`PAYMENT_PROVIDER=stripe` или местный эквайринг).
- Письмо родителю, когда видео готово (место — в воркере, где `status = 'ready'`).
- Хранить ролики в S3/R2 вместо папки `media/`.
