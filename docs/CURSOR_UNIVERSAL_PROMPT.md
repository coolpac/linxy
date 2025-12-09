# Универсальный промпт для Cursor — Linxy Production

> Копируй этот промпт в начало каждого запроса к Cursor для качественной реализации функций.

---

## СИСТЕМНЫЙ КОНТЕКСТ (вставлять всегда)

```
Ты реализуешь функционал для production-ready SaaS приложения Linxy — конструктор лендингов в Telegram Mini App.

КРИТИЧЕСКИ ВАЖНЫЕ ПРАВИЛА:

1. **НЕТ MOCK ДАННЫХ** — всё через реальную БД (Prisma + PostgreSQL)
2. **НЕТ localStorage для данных** — только для UI состояния (темы, язык)
3. **НЕТ захардкоженных значений** — загружай из БД или env
4. **НЕТ TODO комментариев** — реализуй полностью или не трогай
5. **Полная обработка ошибок** — try/catch, валидация, user-friendly сообщения
6. **Типизация** — строгий TypeScript, никаких any
7. **Безопасность** — валидация входных данных через zod, проверка прав доступа

АРХИТЕКТУРА ПРОЕКТА:
- /apps/web — Next.js 14 (App Router)
- /packages/db — Prisma схема и клиент
- /packages/ui — UI компоненты
- /packages/bot — логика ботов (grammy)
- /packages/types — общие типы

СТЕК:
- Frontend: Next.js 14, TypeScript, Tailwind, Zustand, React Query
- Backend: Next.js API Routes, Prisma, PostgreSQL
- Payments: Telegram Stars + YooKassa (НЕ Stripe!)
- Bot: grammy
- Storage: S3-совместимое (Minio/AWS)
- Cache: Redis

ПАТТЕРНЫ КОДА:

1. API Routes — всегда:
   - Валидация через zod
   - Проверка initData (Telegram auth)
   - Транзакции для связанных операций
   - Idempotency для платежей
   - Правильные HTTP статусы

2. React компоненты — всегда:
   - "use client" только где нужно
   - React Query для данных (useQuery/useMutation)
   - Loading/Error states
   - Skeleton при загрузке
   - Haptic feedback для действий

3. Prisma — всегда:
   - Используй существующие модели из schema.prisma
   - Include/Select для оптимизации
   - Транзакции для связанных записей
   - Soft delete где нужно (статус ARCHIVED)

РЕФЕРЕНСЫ В ПРОЕКТЕ:
- /reference/beutoapp — UI паттерны, сервисы, бронирования
- /reference/shopperapp — онбординг, верификация initData, UI kit
```

---

## ШАБЛОН ЗАПРОСА (копируй и заполняй)

```
[Вставь СИСТЕМНЫЙ КОНТЕКСТ выше]

ЗАДАЧА: [Краткое описание]

ЧТО РЕАЛИЗОВАТЬ:
1. [Конкретный пункт]
2. [Конкретный пункт]
...

КОНТЕКСТ:
- Текущие файлы: [перечисли релевантные]
- Связанные модели Prisma: [перечисли]
- Зависимости от других фич: [если есть]

ТРЕБОВАНИЯ:
- [ ] Данные из БД (не mock)
- [ ] Полная валидация
- [ ] Обработка ошибок
- [ ] Loading states
- [ ] Типизация
- [ ] Проверка прав доступа

ОЖИДАЕМЫЙ РЕЗУЛЬТАТ:
- Файлы: [какие создать/изменить]
- API: [какие endpoints]
- UI: [какие компоненты]
```

---

## ГОТОВЫЕ ПРОМПТЫ ПО МОДУЛЯМ

### 1. УСЛУГИ (Services) — Полная реализация

```
[СИСТЕМНЫЙ КОНТЕКСТ]

ЗАДАЧА: Реализовать полный CRUD услуг с сохранением в БД

ЧТО РЕАЛИЗОВАТЬ:
1. API endpoints:
   - GET /api/services — список услуг текущего лендинга
   - POST /api/services — создание услуги
   - PUT /api/services/[id] — обновление
   - DELETE /api/services/[id] — удаление
   - PATCH /api/services/[id]/order — изменение порядка

2. Каждый endpoint должен:
   - Верифицировать initData
   - Проверять что пользователь — владелец лендинга
   - Валидировать данные через zod
   - Возвращать правильные HTTP статусы

3. Обновить /apps/web/src/app/admin/services/page.tsx:
   - Удалить useServicesStore (localStorage)
   - Использовать React Query: useQuery для загрузки, useMutation для CRUD
   - Добавить Skeleton при загрузке
   - Добавить toast при успехе/ошибке

4. Обновить /apps/web/src/app/admin/services/[id]/page.tsx:
   - Загрузка существующей услуги через API
   - Сохранение через API
   - Валидация формы на клиенте

МОДЕЛЬ PRISMA (уже есть):
model Service {
  id, landingId, title, description, price, duration, imageUrl,
  ctaEnabled, ctaText, ctaType, ctaUrl, order, isActive
}

ТРЕБОВАНИЯ:
- Проверять лимит услуг по подписке (Pro: 5, Premium: безлимит)
- При превышении лимита — показать upsell на Premium
- При удалении — каскадно удалять связанные bookings
```

### 2. ОНБОРДИНГ — Завершение с сохранением в БД

```
[СИСТЕМНЫЙ КОНТЕКСТ]

ЗАДАЧА: Завершить онбординг с полным сохранением в БД

ЧТО РЕАЛИЗОВАТЬ:
1. Обновить /api/onboarding/launch/route.ts:

   В транзакции Prisma:
   a) Создать или найти User по telegramId из initData
   b) Проверить что botId не занят другим пользователем
   c) Создать BotInstance:
      - Зашифровать токен через encryptBotToken
      - Сгенерировать webhookSecret
   d) Зарегистрировать webhook в Telegram:
      POST https://api.telegram.org/bot{TOKEN}/setWebhook
      { url: "{APP_URL}/api/bot/{botId}/webhook", secret_token: webhookSecret }
   e) Установить меню бота:
      POST https://api.telegram.org/bot{TOKEN}/setChatMenuButton
      { menu_button: { type: "web_app", text: "Открыть", web_app: { url: "{APP_URL}/landing/{slug}" } } }
   f) Создать Landing:
      - slug = slugify(name) + "-" + randomId
      - status = DRAFT
      - blocks = []
   g) Создать Subscription:
      - plan = PRO или PREMIUM
      - status = ACTIVE
      - currentPeriodStart = now
      - currentPeriodEnd = now + 30 days (или trial)
   h) Если есть реферальный код — обновить ReferralLink

2. При ошибке — откатить транзакцию, удалить webhook

3. Вернуть:
   { ok: true, landingId, landingSlug, botUsername, landingUrl, telegramUrl }

ВАЖНО:
- Использовать реальные API вызовы к Telegram
- Обработать все ошибки (невалидный токен, бот занят, webhook не установился)
- Логировать действия в AuditLog
```

### 3. DASHBOARD — Реальные данные

```
[СИСТЕМНЫЙ КОНТЕКСТ]

ЗАДАЧА: Dashboard с реальными данными из БД

ЧТО РЕАЛИЗОВАТЬ:
1. API endpoint GET /api/dashboard:
   - Верифицировать initData
   - Найти Landing пользователя
   - Вернуть:
     - landing: { id, slug, title, status, publishedAt }
     - subscription: { plan, status, daysLeft }
     - features: { hasVerificationBadge, hasBrandRemoved, hasScheduleFeature }
     - stats: { views7d, bookings7d, ctaClicks7d } (из AnalyticsEvent)

2. Обновить /apps/web/src/app/admin/dashboard/page.tsx:
   - useQuery для загрузки данных
   - Skeleton при загрузке
   - Реальные данные вместо захардкоженных
   - Показывать статус подписки (активна/истекает/истекла)

3. Если нет лендинга — редирект на /onboarding/welcome

МОДЕЛИ:
- Landing, Subscription, AnalyticsEvent
```

### 4. ПУБЛИЧНЫЙ ЛЕНДИНГ — Отображение

```
[СИСТЕМНЫЙ КОНТЕКСТ]

ЗАДАЧА: Публичная страница лендинга по slug

ЧТО РЕАЛИЗОВАТЬ:
1. Страница /apps/web/src/app/landing/[slug]/page.tsx:
   - Server Component для SEO
   - Загрузить Landing по slug
   - Если не найден или DRAFT — 404
   - Если ARCHIVED — 410

2. Рендеринг блоков:
   - Загрузить Template и его themeVars
   - Применить CSS переменные темы
   - Отрендерить только заполненные блоки:
     - Hero (всегда если есть title)
     - About (если есть текст)
     - Services (если есть услуги с isActive=true)
     - Partners (если есть партнёры)
     - Gallery (если есть медиа type='gallery')
     - FAQ, Reviews, Contacts, Social — аналогично

3. Брендинг внизу:
   - Если !hasBrandRemoved — показать "Создано в Linxy" с ссылкой
   - Если hasVerificationBadge — показать бейдж рядом с названием

4. Аналитика:
   - При загрузке страницы — POST /api/analytics/event { type: 'view', landingId }
   - При клике на CTA — POST /api/analytics/event { type: 'cta_click', ... }

5. SEO:
   - generateMetadata() с title, description, og:image
```

### 5. WEBHOOK БОТА ПОЛЬЗОВАТЕЛЯ

```
[СИСТЕМНЫЙ КОНТЕКСТ]

ЗАДАЧА: Webhook handler для ботов пользователей

ЧТО РЕАЛИЗОВАТЬ:
1. /apps/web/src/app/api/bot/[botId]/webhook/route.ts:

   a) Верифицировать secret_token из заголовка X-Telegram-Bot-Api-Secret-Token
   b) Найти BotInstance по botId
   c) Расшифровать токен бота
   d) Парсить Update от Telegram

2. Обработка команд:
   /start:
   - Создать/обновить AudienceMember
   - Отправить greetingMessage (или дефолтный)
   - Кнопка "Открыть" → web_app с URL лендинга

   /start {param}:
   - Если param начинается с "ref_" — трекинг реферала

3. Проверка подписки на канал:
   - Если requiredChannelId задан:
     - Проверить getChatMember
     - Если не подписан — показать сообщение + кнопку на канал
     - Если подписан — выдать материалы

4. Обновление lastSeenAt для AudienceMember при любом сообщении

5. Использовать grammy для удобства работы с Bot API
```

### 6. ПЛАТЕЖИ (Telegram Stars + YooKassa)

```
[СИСТЕМНЫЙ КОНТЕКСТ]

ЗАДАЧА: Интеграция платежей

ЧТО РЕАЛИЗОВАТЬ:
1. /packages/payments/src/telegram.ts:
   - createInvoiceLink(params) — создание ссылки на оплату Stars
   - Payload: { type, userId, landingId, idempotencyKey }

2. /packages/payments/src/yookassa.ts:
   - createPayment(params) — создание платежа в YooKassa
   - Использовать @yookassa/sdk

3. API endpoints:
   - POST /api/payments/create — создать платёж (Stars или YooKassa)
   - POST /api/payments/telegram/webhook — webhook от Telegram
   - POST /api/payments/yookassa/webhook — webhook от YooKassa

4. Webhook обработка:
   - Проверить idempotencyKey — если уже обработан, skip
   - В транзакции:
     - Создать Payment record
     - Обновить Subscription или Landing флаги
     - Начислить реферальное вознаграждение
   - Отправить уведомление пользователю через бота

5. UI компонент PaymentModal:
   - Выбор способа оплаты
   - При Stars — tg.openInvoice()
   - При карте — редирект на YooKassa

ТИПЫ ПЛАТЕЖЕЙ:
- SUBSCRIPTION (Pro/Premium)
- ADDON_BADGE, ADDON_BRAND_REMOVAL, ADDON_ANALYTICS
- TEMPLATE_PURCHASE
```

### 7. ССЫЛКА НА ЛЕНДИНГ

```
[СИСТЕМНЫЙ КОНТЕКСТ]

ЗАДАЧА: Страница со ссылкой на лендинг пользователя

ЧТО РЕАЛИЗОВАТЬ:
1. /apps/web/src/app/admin/landing-link/page.tsx:
   - Загрузить данные лендинга через API
   - Показать:
     - HTTPS ссылка: linxy.app/landing/{slug}
     - Telegram ссылка: t.me/{botUsername}
     - Кнопка "Копировать" (navigator.clipboard)
     - Кнопка "Поделиться" (Web Share API или через бота)
     - Toggle "Ссылка активна"
     - QR код (библиотека qrcode)

2. Статистика (из AnalyticsEvent):
   - Всего переходов
   - За эту неделю
   - Уникальных посетителей
   - Конверсия (если есть bookings)

3. API endpoint GET /api/landing/link-stats:
   - Агрегация из AnalyticsEvent
   - Подсчёт уникальных visitorId

Референс: /reference/beutoapp/apps/miniapp/src/pages/owner/BookingLink.tsx
```

### 8. РАССЫЛКИ (Broadcast)

```
[СИСТЕМНЫЙ КОНТЕКСТ]

ЗАДАЧА: Система рассылок

ЧТО РЕАЛИЗОВАТЬ:
1. API endpoints:
   - GET /api/broadcasts — список рассылок
   - POST /api/broadcasts — создать черновик
   - POST /api/broadcasts/[id]/send — отправить
   - POST /api/broadcasts/[id]/cancel — отменить

2. Worker для отправки (BullMQ или cron job):
   - Получить Broadcast со статусом SCHEDULED и scheduledAt <= now
   - Получить AudienceMember по сегменту
   - Отправлять с rate limit (30 msg/sec)
   - Обновлять delivered/failed счётчики
   - При блокировке пользователем — пометить isBlocked

3. UI страница /admin/broadcast:
   - Форма создания (message, image, button)
   - Выбор сегмента (all/active/subscribed)
   - Предпросмотр
   - Планирование отправки
   - История рассылок с метриками

4. Лимиты:
   - Pro: 100 получателей/месяц
   - Premium: безлимит
   - Проверять лимит перед отправкой
```

---

## ЧЕКЛИСТ ПЕРЕД ОТПРАВКОЙ ПРОМПТА

- [ ] Вставил СИСТЕМНЫЙ КОНТЕКСТ
- [ ] Указал конкретные файлы для создания/изменения
- [ ] Указал связанные модели Prisma
- [ ] Указал зависимости от других фич
- [ ] Описал ожидаемый результат
- [ ] Проверил что не прошу mock данные

---

## ЧЕКЛИСТ ПОСЛЕ РЕАЛИЗАЦИИ

- [ ] Нет TODO комментариев
- [ ] Нет mock данных / localStorage для бизнес-данных
- [ ] Все API защищены проверкой initData
- [ ] Все формы валидируются на клиенте и сервере
- [ ] Есть loading/error states
- [ ] Типизация без any
- [ ] Обработаны edge cases (нет данных, ошибка сети, etc.)



