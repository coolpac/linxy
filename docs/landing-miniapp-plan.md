# План разработки Telegram mini-app конструктора лендингов (Linxy)

> Документ — пошаговый blueprint для команды и Cursor.
> Базируется на анализе [shopperapp](https://github.com/coolpac/shopperapp) и адаптирован под лендинги/визитки.
> **Полный набор промптов**: см. `landing-miniapp-prompts.md` (~80 детальных промптов)

---

## КРИТИЧЕСКИ ВАЖНО: Как работают мини-приложения пользователей

### Механизм генерации ссылок на лендинги

Когда пользователь подключает СВОЙ бот через токен:

1. **Валидация токена**:
   ```
   POST https://api.telegram.org/bot{TOKEN}/getMe
   → Получаем: { id: 123456789, username: "user_landing_bot", first_name: "..." }
   ```

2. **Регистрация webhook**:
   ```
   POST https://api.telegram.org/bot{TOKEN}/setWebhook
   {
     "url": "https://linxy.app/api/bot/123456789/webhook",
     "secret_token": "random_secret_for_this_bot"
   }
   ```

3. **Настройка меню бота** (кнопка открытия лендинга):
   ```
   POST https://api.telegram.org/bot{TOKEN}/setChatMenuButton
   {
     "menu_button": {
       "type": "web_app",
       "text": "Открыть",
       "web_app": { "url": "https://linxy.app/landing/{slug}" }
     }
   }
   ```

4. **ВАЖНО: Два формата ссылок для пользователя**:
   
   **А) HTTPS ссылка на нашем домене** (для вставки куда угодно, embed):
   ```
   https://linxy.app/landing/{slug}
   или 
   https://linxy.app/l/{shortCode}
   ```
   Пример как на скриншоте: `linxy.app/cmfwgznz401s74mav...`
   
   **Б) Telegram deep link** (для открытия через бота):
   - `t.me/user_landing_bot` → открывает бота, там кнопка меню
   - `t.me/user_landing_bot?startapp={slug}` → сразу открывает лендинг как WebApp
   - `t.me/user_landing_bot/app` (если настроен short_name через BotFather)

5. **Приветственное сообщение их бота**:
   При /start отправляем кастомное сообщение + inline-кнопку:
   ```json
   {
     "text": "Добро пожаловать! Нажмите кнопку ниже.",
     "reply_markup": {
       "inline_keyboard": [[{
         "text": "🔗 Открыть страницу",
         "web_app": { "url": "https://linxy.app/landing/{slug}" }
       }]]
     }
   }
   ```

6. **Страница "Ссылка на ваш лендинг"** (как в beutoapp BookingLink.tsx):
   - Показываем HTTPS URL: `linxy.app/{slug}`
   - Кнопка "Копировать"
   - Кнопка "Поделиться" 
   - QR-код для печати
   - Статистика: переходы, уникальные, конверсии
   - Интеграция с каналом (вставить в описание)

### Из shopperapp заимствуем:

- **Структура онбординга**: welcome → store-info → store-type → launch (у нас: welcome → bot-token → landing-info → template → plan → done)
- **Zustand store** для хранения данных между шагами онбординга
- **useMainButton hook** для управления кнопкой Telegram
- **verifyInitData** для проверки подписи от Telegram
- **SafeArea компонент** для корректных отступов
- **UI в стиле Telegram**: CSS переменные, темизация light/dark
- **Паттерн валидации токена**: regex + API call getMe

---

---

## Анализ shopperapp (референсный проект)

### Структура проекта shopperapp
```
apps/web/
├── src/
│   ├── app/
│   │   ├── (onboarding)/     # Онбординг-флоу
│   │   │   ├── welcome/      # Приветствие
│   │   │   ├── store-info/   # Информация о магазине
│   │   │   ├── store-type/   # Тип магазина
│   │   │   ├── launch/       # Ввод токена бота
│   │   │   └── done/         # Успех (confetti!)
│   │   ├── admin/            # Админка владельца
│   │   │   ├── dashboard/    # Главная
│   │   │   ├── products/     # Товары → у нас Services
│   │   │   ├── categories/   # Категории
│   │   │   ├── orders/       # Заказы → у нас Bookings
│   │   │   ├── mailing/      # Рассылки
│   │   │   ├── analytics/    # Аналитика
│   │   │   ├── bot-settings/ # Настройки бота
│   │   │   ├── managers/     # Менеджеры → у нас Editors
│   │   │   ├── verification/ # Верификация (бейдж)
│   │   │   ├── branding/     # Брендинг (убрать "Powered by")
│   │   │   └── plans/        # Тарифы
│   │   ├── api/              # API routes
│   │   └── store/[slug]/     # Публичная витрина → у нас landing/[slug]
│   ├── components/
│   │   ├── app/              # Бизнес-компоненты
│   │   ├── telegram/         # SafeArea и TG-специфичные
│   │   └── ui/               # UI Kit
│   ├── hooks/
│   │   └── useMainButton.ts  # Управление MainButton
│   ├── lib/
│   │   ├── tg.ts             # Telegram WebApp API хелперы
│   │   ├── api.ts            # Fetch wrapper
│   │   └── server/verifyInitData.ts # Верификация initData
│   ├── stores/
│   │   └── onboarding.ts     # Zustand store для онбординга
│   └── providers/            # React providers
```

### Ключевые паттерны из shopperapp

**1. Валидация токена бота (launch/page.tsx:12)**
```typescript
const tokenSchema = z.string().regex(/^(\d+):[A-Za-z0-9_-]{35}$/, "Invalid bot token format");
```

**2. useMainButton hook (hooks/useMainButton.ts)**
- Показывает/скрывает кнопку
- Устанавливает текст и цвет
- Подписывается на onClick
- Очищает при unmount

**3. Telegram helpers (lib/tg.ts)**
```typescript
export const tg = typeof window !== 'undefined' ? window.Telegram?.WebApp : undefined
export const initDataRaw = () => tg?.initData || ''
export const haptic = (type) => tg?.HapticFeedback?.impactOccurred?.(type)
```

**4. verifyInitData (lib/server/verifyInitData.ts)**
```typescript
const secret = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest()
const calc = crypto.createHmac('sha256', secret).update(data).digest('hex')
return crypto.timingSafeEqual(Buffer.from(calc,'hex'), Buffer.from(hash,'hex'))
```

**5. CSS переменные для темизации (globals.css)**
```css
:root { --bg:#F3F3F7; --card:#FFFFFF; --text:#0F1012; --primary:#2B6CF6; ... }
[data-theme="dark"] { --bg:#000000; --card:#1C1C1E; --text:#F2F2F7; ... }
```

**6. Middleware для проверки initData (middleware.ts)**
```typescript
const init = req.headers.get('x-telegram-init-data') || ''
if (!init) return new NextResponse(JSON.stringify({error:{code:'NO_INIT_DATA'}}),{status:401})
```

---

## A. Детальный разбор твоей идеи (чтобы свериться)
- Пользователи (бизнес, спикеры, мастера и т.д.) создают лендинги/визитки внутри Telegram mini-app, с готовыми шаблонами по ролям/нишам (Telegram-стиль, бизнес, организация/NGO, SEO, спикер, творческий).
- Они загружают фото (аватар/фон/галерея), заполняют блоки (о себе, услуги/цены, расписание с записью, кнопки/соцсети, FAQ, отзывы, CTA).
- На лендинге есть брендовая плашка платформы с линком; можно убрать за плату. Есть доп.бейдж верификации за плату.
- Подписки: Pro (2000 ₽) с базовым шаблоном и ограничениями; Premium (5000 ₽) с полным доступом. Аддоны: покупка отдельных шаблонов, снятие бренда, бейдж, расширенная аналитика, доп.лимиты рассылок.
- Реферальная программа: пользователи приглашают новых, получают вознаграждение.
- Локализация RU/EN, поддержка: кнопка в поддержку (tg link), FAQ.
- Редакторы: владелец может выдать ссылку-ключ редактору для правок лендинга.
- Клиентский бот каждого пользователя: подключается по их токену; поддерживает приветствие, рассылки, выдачу материалов за подписку на канал, уведомления о бронированиях.
- Платформенный бот: онбординг, биллинг/напоминания, алерты лимитов, рефералы, саппорт.
- Аналитика: визиты, клики, конверсии в запись, доход по подпискам/аддонам, эффективность рефералов/рассылок; у Pro часть ограничена, аддон открывает полные данные.

## B. Параллели и заимствования из shopperapp
- Общий паттерн: Telegram WebApp + Bot API, подключение клиентского бота по токену (как магазины в shopperapp), валидация getMe, хранение токена зашифрованно, регистрация вебхука.
- В shopperapp — каталоги/товары; у нас — шаблоны/блоки лендинга. Схожий CRUD/превью паттерн и публикация витрины.
- Платежи/подписки по аналогии с оплатой магазинов: вебхуки с idempotency, фичефлаги на подписку/аддоны.
- Рассылки и уведомления — очереди + rate limits, как массовые рассылки в магазине.
- Реферальные ссылки — похожи на промо/партнёрки: генерация, атрибуция, антифрод.
- Админка платформы — модерация, биллинг, контроль шаблонов и контента (аналог управления магазинами/ассортиментом).

## 0. Цели и основные роли
- Пользователь (владелец лендинга), Редактор (по инвайту), Посетитель, Платформенный админ, Саппорт.
- Монетизация: Pro/Premium подписки, аддоны (шаблон, бейдж верификации, снятие бренда, расширенная аналитика), реферальные бонусы.

## 1. Архитектура (в духе shopperapp, но под лендинги)
- Клиент: Telegram WebApp (React + TypeScript), i18n (RU/EN), Telegram theme-aware UI, модуль шаблонов.
- Боты:
  - Платформенный бот: онбординг, биллинг, рефералы, алерты лимитов, саппорт.
  - Клиентский бот: подключение по токену, приветствие, gated-материалы (проверка подписки на канал), уведомления о брони, рассылки.
- Backend (NestJS/TypeScript):
  - API Gateway (REST) для WebApp.
  - Bot Webhook handler.
  - Worker (BullMQ/Redis) для рассылок, ретраев, уведомлений.
- Хранилища: Postgres (основные данные), Redis (кэш, rate limits, очереди), S3-совместимое хранилище + CDN (медиа).
- Платежи: Telegram Stars + YooKassa (ЮKassa) для карт; idempotency на вебхуках.
- Наблюдаемость: OpenTelemetry + Prometheus/Grafana, Sentry, structured logging.
- Деплой: Docker, миграции (Prisma/TypeORM), env через secrets manager, healthchecks.

## 2. Основные сущности
- User, Workspace/Org, BotInstance (платформенный/клиентский), Template, Landing, Block (typed), Media, Service (услуга), ScheduleSlot, Booking, Broadcast, AudienceMember, Subscription, Addon (template purchase, badge, brandStrip, analytics), Payment/Invoice, ReferralLink/ReferralReward, EditorInvite, LocaleText, AuditLog.

## 3. Ключевые флоу (step-by-step)
### 3.1 Онбординг владельца
1) Авторизация через Telegram initData.  
2) Ввод токена клиентского бота → проверка `getMe`, сохранение шифрованно (KMS), регистрация вебхука.  
3) Выбор тарифа (Pro/Premium) → Telegram Payments.  
4) Выбор шаблона (дефолт бесплатный, платные доступны/покупаются).  
5) Создание черновика лендинга.

### 3.2 Редактор лендинга
- Формы по блокам: hero (аватар/фон/CTA), about, services (цены/описания), schedule, CTA-кнопки/соцсети, галерея, отзывы, FAQ, контакты.  
- Превью в реальном времени, автосохранение черновика, публикация (статус published).  
- Медиа: загрузка → presigned URL → валидация форматов/размеров → CDN URL.  
- Переключение RU/EN контента (две версии или ключ-значение с locale).

### 3.3 Бронирование/расписание
- Настройка слотов с TZ.  
- Бронирование посетителем (через WebApp или бота владельца) → проверка коллизий → запись + уведомления владельцу/клиенту.  
- Напоминания (worker) и отмена/перенос.

### 3.4 Рассылки
- Сегменты: all/active/subscribed-to-channel/custom.  
- Черновик → предпросмотр → планирование отправки → очередь с rate limit/retry.  
- Метрики: доставлено/клики, стоп кампании.

### 3.5 Рефералы
- Генерация ссылки, атрибуция визитов/регистраций, начисления (баланс/скидка), антифрод (IP/device/rate).

### 3.6 Аддоны
- Бейдж верификации, снятие бренда, покупка шаблона, апгрейд аналитики — отдельные платежи, фичефлаги на уровне Landing.

### 3.7 Редакторы
- Приглашение по одноразовой ссылке, роль editor, аудит действий, отзыв доступа.

### 3.8 Аналитика
- Сырьевые события (визиты, клики, запись, платеж, рассылка) → Redis/Kafka stream → rollup в Postgres.  
- Дашборды: конверсии, доход по подпискам/аддонам, эффективность рефералов и рассылок.

## 4. API/контракты (укрупненно)
- Auth: `/auth/init` (Telegram initData verify).  
- Templates: `/templates/list`, `/templates/{id}/purchase`.  
- Landing: CRUD `/landings`, `/landings/{id}/publish`, `/landings/{id}/blocks`.  
- Media: `/media/presign`, `/media/complete`.  
- Schedule/Booking: `/schedule`, `/bookings`.  
- Broadcast: `/broadcasts` (create/preview/schedule/cancel).  
- Billing: `/subscriptions`, `/addons`, вебхуки `/billing/webhook`.  
- Referrals: `/referrals/link`, `/referrals/stats`.  
- Editors: `/editors/invite`, `/editors/revoke`.  
- Analytics: `/analytics/summary`, `/analytics/events`.

## 5. Ботовые фразы (минимальный набор)
- Приветствие, успешное подключение токена, ошибка токена/прав, подтверждение рассылки, алерт о лимитах, напоминание о платеже, уведомление о брони, ссылка для редактора, реферальный успех, upsell Premium/шаблон/бейдж.

## 6. Безопасность и надежность
- Шифрование токенов, запрет логирования секретов.  
- Подписи и idempotency на платежных вебхуках.  
- Rate limit на ботовых апдейтах и рассылках.  
- Валидация медиа, антиспам форм.  
- Бэкапы БД/файлов, аудит действий редакторов/админов.  
- CSP и ограниченный список доменов для WebApp.

## 7. Пошаговый план реализации (итерации)
1) Каркас: репо, CI, линтеры, Docker, миграции, базовые сущности User/BotInstance/Template/Landing.  
2) Auth и Telegram initData verify; подключение платформенного бота.  
3) Подключение клиентского бота по токену, вебхуки, базовое приветствие.  
4) Шаблоны и блоки: схема блоков, CRUD лендинга, превью, медиа-presign.  
5) Биллинг: тарифы, аддоны, Telegram Payments вебхуки (idempotent).  
6) Расписание/бронирование + уведомления.  
7) Рассылки с очередями и метриками.  
8) Рефералы и учет наград.  
9) Аналитика: сбор событий → rollup API.  
10) Админка (модерация, шаблоны, биллинг, рефералы, аудит).  
11) Полировка: локализация RU/EN, anti-abuse, тесты (unit/e2e/load), алерты.

## 8. Стек (рекомендуемый)
- Front: React + TypeScript (Telegram WebApp SDK), Zustand/Redux, i18next, UI-kit в стиле Telegram.  
- Back: NestJS + TypeScript, Prisma/TypeORM; BullMQ/Redis; OpenAPI спецификация.  
- DB: Postgres; Redis; S3+CDN.  
- Payments: Telegram Stars + YooKassa (НЕ Stripe!).  
- Ops: Docker, GitHub Actions, Sentry, Prometheus/Grafana, Vault/KMS.

## 9. Тестирование и качество
- Unit (модели/сервисы), contract tests для API, e2e (WebApp + bot вебхуки), нагрузочные для рассылок и бронирований.  
- Линтеры/форматтеры, pre-commit, миграции в CI, canary деплой для ботов.

## 10. Готовые промпты для Cursor (использовать по задачам)
- «Сделай модуль landing в NestJS: сущности Landing/Block/Template, CRUD, публикация, валидация блоков, OpenAPI».  
- «Добавь подключение клиентского бота: приём токена, getMe, сохранение шифром, регистрация вебхука, базовое приветствие».  
- «Выполни интеграцию Telegram Payments: тарифы Pro/Premium, аддоны, вебхуки с idempotency, обновление подписки и фичефлагов».  
- «Собери React WebApp с i18n RU/EN, формами блоков, превью, автосохранением, загрузкой медиа через presign».  
- «Реализуй broadcast сервис с очередью BullMQ, сегментами, предпросмотром, метриками доставок/кликов и остановкой кампании».  
- «Сделай реферальный модуль: генерация ссылки, атрибуция, начисления, антифрод, отчёты».  
- «Добавь аудит действий редакторов и админов, журнал в Postgres, выборки по объекту/пользователю».

---
Документ можно использовать как чеклист и как основу для задач в Cursor. Приоритет итераций — сверху вниз; платежи и безопасность — не откладывать.

## C. Расширенный пошаговый чеклист (детальнее)
1) Repo & CI: инициализировать монорепу (apps: webapp, api, bot, worker), настроить eslint/prettier, husky, GitHub Actions (lint/test/build).  
2) Infra base: Docker-compose (Postgres, Redis, Minio), миграции (Prisma/TypeORM), секреты через dotenv + шаблон `.env.example`.  
3) Auth/WebApp: верификация Telegram initData, хранение сессии, базовый guard, подключение платформенного бота.  
4) Client bot connect: форма ввода токена → getMe → шифрование токена → регистрация вебхука → базовое приветствие и команда /help.  
5) Templates/Blocks: схема блоков (hero/about/services/schedule/cta/social/gallery/faq/reviews), CRUD лендинга, превью, статус draft/published, graceful degradation, локализация RU/EN.  
6) Media: presigned upload, валидация, ресайз/сжатие, CDN URLs, удаление старых файлов.  
7) Billing: тарифы Pro/Premium, аддоны (template, badge, brand strip, analytics), Telegram Payments + fallback, вебхуки idempotent, фичефлаги.  
8) Scheduling/Booking: слоты с TZ, проверка коллизий, уведомления (владелец/клиент), напоминания, отмена/перенос.  
9) Broadcast: сегменты, предпросмотр, планирование, очередь BullMQ, rate limit, stop campaign, метрики доставок/кликов.  
10) Referrals: генерация ссылок, атрибуция, начисления (скидка/баланс), антифрод.  
11) Analytics: сбор событий → stream → rollup, API для дашбордов, ограничения для Pro.  
12) Editors: инвайты, роли, ACL на лендинг, аудит действий.  
13) Admin panel: модерация, управление шаблонами/биллингом/рефералами, просмотр логов/аудита.  
14) Hardening: rate limits, CSP, подписи вебхуков, бэкапы, алерты/метрики, тесты (unit/contract/e2e/load), canary для ботов.  
15) UX polish: тексты бота (RU/EN), FAQ, поддержка-кнопка, upsell-сценарии, брендинг-плашка и её скрытие при аддоне.

