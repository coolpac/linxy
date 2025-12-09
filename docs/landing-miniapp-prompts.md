# Полный набор промптов для Cursor — Telegram Mini App конструктор лендингов

> Документ основан на анализе [shopperapp](https://github.com/coolpac/shopperapp) и лучших практиках Telegram Mini Apps.
> Промпты идут в логическом порядке — от инфраструктуры к фичам. Каждый промпт самодостаточен и ссылается на предыдущие артефакты.

---

## Часть 0. Понимание проекта (для Cursor)

### 0.1 Контекст проекта
```
Ты разрабатываешь SaaS-платформу "Linxy" — Telegram Mini App для создания лендинг-визиток.

КОНЦЕПЦИЯ:
- Пользователи подключают СВОЙ Telegram бот (вводят токен)
- Мы проверяем токен через getMe, сохраняем зашифрованно
- Регистрируем webhook на нашем сервере для их бота
- Генерируем ссылку на их мини-приложение: t.me/ИХ_БОТ/app или t.me/ИХ_БОТ?startapp=landingId
- В приветственном сообщении их бота — кнопка открытия их лендинга
- Наше основное приложение — это админка для владельцев лендингов
- Есть также наш платформенный бот для биллинга, саппорта, рефералов

РОЛИ:
- Owner (владелец лендинга) — создаёт и настраивает свой лендинг
- Editor (редактор по инвайту) — помогает заполнять контент
- Visitor (посетитель) — видит готовый лендинг через бота владельца
- Platform Admin — модерация, биллинг, шаблоны

ПОДПИСКИ:
- Pro (2000₽/мес): базовый шаблон, ограниченная аналитика, бренд "Powered by Linxy"
- Premium (5000₽/мес): все шаблоны, полная аналитика, без ограничений

АДДОНЫ (покупаются отдельно навсегда):
- Верификация (бейдж) — 3000₽
- Снятие бренда — 2500₽
- Покупка дополнительного шаблона — 1000₽
- Расширенная аналитика (для Pro) — 2000₽

ШАБЛОНЫ:
1. Telegram (дефолт) — минималистичный в стиле TG
2. Business — строгий корпоративный
3. Organization — для NGO/организаций
4. Speaker — для экспертов/спикеров
5. Creative — для художников/музыкантов/спортсменов
6. SEO — с упором на ключевые слова
7. Influencer — для блогеров/инфлюенсеров продающих курсы/продукты

БЛОКИ ЛЕНДИНГА (все опциональные — если не заполнен, не отображается!):
- Hero (аватар, фон, заголовок, подзаголовок, CTA-кнопка с кастомной ссылкой)
- About (текст о себе/компании)
- Services (карточки услуг с ценами + опциональная кнопка "Связаться" с кастомной ссылкой)
- Schedule (расписание + запись) — ТОЛЬКО Premium или отдельная покупка!
- Gallery (фотографии)
- Reviews (отзывы)
- FAQ (вопросы-ответы)
- Contacts (контакты, локация)
- Social (кнопки соцсетей)
- Partners (логотипы/названия партнёров — "Наши партнёры" / "Мои партнёры")
- Custom CTA (произвольные кнопки с кастомными ссылками)
- Products (для инфлюенсеров — карточки курсов/продуктов с кнопкой покупки)

ВАЖНО: В каждом блоке где логично — возможность добавить кнопку с кастомной ссылкой!

СТЕК:
- Frontend: Next.js 14 + TypeScript + Tailwind + Zustand + React Query + i18next
- Backend: Next.js API Routes (или отдельный NestJS если масштаб)
- DB: PostgreSQL (Prisma ORM)
- Cache/Queue: Redis + BullMQ
- Storage: S3-совместимое + CDN
- Payments: Telegram Stars + YooKassa (ЮKassa) — НЕ Stripe!
- Bot: grammy или node-telegram-bot-api

РЕФЕРЕНС: Изучи /reference/shopperapp — там паттерны UI, SafeArea, useMainButton, initData verify, onboarding flow.
```

---

## Часть 1. Инфраструктура и каркас

### 1.1 Инициализация монорепо
```
Создай монорепо для проекта Linxy:

1. Инициализируй pnpm workspace в корне:
   - /apps/web — Next.js 14 приложение (App Router)
   - /packages/db — Prisma схема и клиент
   - /packages/bot — общая логика для ботов
   - /packages/ui — переиспользуемые UI компоненты
   - /packages/types — общие TypeScript типы

2. Настрой:
   - TypeScript с strict mode
   - ESLint + Prettier с единой конфигурацией
   - Husky + lint-staged для pre-commit
   - turbo.json для кэширования билдов

3. Добавь .env.example с переменными:
   - DATABASE_URL, REDIS_URL
   - TELEGRAM_BOT_TOKEN (платформенный бот)
   - ENCRYPTION_KEY (для шифрования токенов пользователей)
   - S3_*, CDN_URL
   - STRIPE_*, TELEGRAM_PAYMENT_TOKEN
   - NEXT_PUBLIC_APP_URL

4. Добавь docker-compose.yml для локальной разработки:
   - postgres:16
   - redis:7
   - minio (S3-совместимый)

Используй структуру из /reference/shopperapp как пример организации кода.
```

### 1.2 Prisma схема — базовые сущности
```
Создай Prisma схему в /packages/db/prisma/schema.prisma:

model User {
  id            String   @id @default(cuid())
  telegramId    BigInt   @unique
  username      String?
  firstName     String?
  lastName      String?
  languageCode  String   @default("ru")
  
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
  
  // Связи
  ownedLandings Landing[] @relation("LandingOwner")
  editorAccess  EditorInvite[]
  subscription  Subscription?
  referralLink  ReferralLink?
  referredBy    ReferralLink? @relation("ReferredUsers", fields: [referredById], references: [id])
  referredById  String?
  payments      Payment[]
  auditLogs     AuditLog[]
}

model BotInstance {
  id              String   @id @default(cuid())
  
  // Зашифрованный токен бота пользователя
  encryptedToken  String
  botId           BigInt   @unique
  botUsername     String
  
  // Webhook URL который мы зарегистрировали
  webhookSecret   String
  
  // Настройки бота пользователя
  greetingMessage String?
  greetingImageUrl String?
  
  // Проверка подписки на канал перед выдачей материалов
  requiredChannelId BigInt?
  requiredChannelUsername String?
  
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  
  landing         Landing?
}

model Landing {
  id              String   @id @default(cuid())
  slug            String   @unique // для URL: t.me/bot?startapp=slug
  
  ownerId         String
  owner           User     @relation("LandingOwner", fields: [ownerId], references: [id])
  
  botInstanceId   String   @unique
  botInstance     BotInstance @relation(fields: [botInstanceId], references: [id])
  
  templateId      String
  template        Template @relation(fields: [templateId], references: [id])
  
  status          LandingStatus @default(DRAFT)
  
  // Контент блоков (JSONB)
  blocks          Json     @default("[]")
  
  // Мета
  title           String
  description     String?
  
  // Флаги фич
  hasVerificationBadge Boolean @default(false)
  hasBrandRemoved      Boolean @default(false)
  
  // Локализованный контент
  contentRu       Json?
  contentEn       Json?
  
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  publishedAt     DateTime?
  
  // Флаг доступа к функции записи
  hasScheduleFeature Boolean @default(false)
  
  // Связи
  services        Service[]
  partners        Partner[]
  products        Product[]
  scheduleSlots   ScheduleSlot[]
  bookings        Booking[]
  media           Media[]
  editors         EditorInvite[]
  analytics       AnalyticsEvent[]
}

enum LandingStatus {
  DRAFT
  PUBLISHED
  ARCHIVED
}

model Template {
  id          String   @id @default(cuid())
  slug        String   @unique
  name        String
  nameRu      String
  description String?
  
  // JSON схема блоков которые поддерживает шаблон
  blockSchema Json
  
  // CSS переменные темы
  themeVars   Json
  
  // Превью изображение
  previewUrl  String?
  
  // Доступность
  isDefault   Boolean  @default(false) // дефолтный для Pro
  isPremium   Boolean  @default(false) // только для Premium
  price       Int?     // цена для отдельной покупки (в копейках)
  
  createdAt   DateTime @default(now())
  
  landings    Landing[]
  purchases   TemplatePurchase[]
}

model TemplatePurchase {
  id          String   @id @default(cuid())
  userId      String
  templateId  String
  template    Template @relation(fields: [templateId], references: [id])
  
  paymentId   String?
  
  createdAt   DateTime @default(now())
  
  @@unique([userId, templateId])
}

model Service {
  id          String   @id @default(cuid())
  landingId   String
  landing     Landing  @relation(fields: [landingId], references: [id], onDelete: Cascade)
  
  title       String
  titleRu     String?
  titleEn     String?
  
  description String?
  descriptionRu String?
  descriptionEn String?
  
  price       Int?     // в копейках
  currency    String   @default("RUB")
  duration    Int?     // минуты (для услуг с записью)
  
  imageUrl    String?
  
  // Кнопка действия
  ctaEnabled  Boolean  @default(false)
  ctaText     String?  // "Связаться", "Записаться", "Подробнее"
  ctaType     String?  // "link" | "booking" | "telegram"
  ctaUrl      String?  // URL для type='link'
  
  order       Int      @default(0)
  isActive    Boolean  @default(true)
  
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  
  bookings    Booking[]
}

model Partner {
  id          String   @id @default(cuid())
  landingId   String
  landing     Landing  @relation(fields: [landingId], references: [id], onDelete: Cascade)
  
  name        String
  logoUrl     String?
  websiteUrl  String?
  
  order       Int      @default(0)
  isActive    Boolean  @default(true)
  
  createdAt   DateTime @default(now())
}

model Product {
  id          String   @id @default(cuid())
  landingId   String
  landing     Landing  @relation(fields: [landingId], references: [id], onDelete: Cascade)
  
  title       String
  description String?
  
  imageUrl    String?
  
  price       Int?     // текущая цена
  oldPrice    Int?     // старая цена (зачёркнутая)
  currency    String   @default("RUB")
  
  // Кнопка покупки
  ctaText     String   @default("Купить")
  ctaUrl      String   // ссылка на GetCourse, Tilda, etc.
  
  order       Int      @default(0)
  isActive    Boolean  @default(true)
  
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}

model ScheduleSlot {
  id          String   @id @default(cuid())
  landingId   String
  landing     Landing  @relation(fields: [landingId], references: [id], onDelete: Cascade)
  
  dayOfWeek   Int      // 0-6 (воскресенье-суббота)
  startTime   String   // "09:00"
  endTime     String   // "18:00"
  
  // или конкретная дата
  specificDate DateTime?
  
  slotDuration Int     @default(60) // минуты
  maxBookings  Int     @default(1)
  
  isActive    Boolean  @default(true)
  
  createdAt   DateTime @default(now())
}

model Booking {
  id          String   @id @default(cuid())
  landingId   String
  landing     Landing  @relation(fields: [landingId], references: [id])
  
  serviceId   String?
  service     Service? @relation(fields: [serviceId], references: [id])
  
  // Кто забронировал
  visitorTelegramId BigInt
  visitorName       String?
  visitorPhone      String?
  
  dateTime    DateTime
  status      BookingStatus @default(PENDING)
  
  notes       String?
  
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}

enum BookingStatus {
  PENDING
  CONFIRMED
  CANCELLED
  COMPLETED
}

model Subscription {
  id          String   @id @default(cuid())
  userId      String   @unique
  user        User     @relation(fields: [userId], references: [id])
  
  plan        SubscriptionPlan
  status      SubscriptionStatus @default(ACTIVE)
  
  currentPeriodStart DateTime
  currentPeriodEnd   DateTime
  
  // Telegram Stars или Stripe
  provider    String   @default("telegram")
  externalId  String?
  
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}

enum SubscriptionPlan {
  PRO
  PREMIUM
}

enum SubscriptionStatus {
  ACTIVE
  PAST_DUE
  CANCELLED
  EXPIRED
}

model Payment {
  id              String   @id @default(cuid())
  userId          String
  user            User     @relation(fields: [userId], references: [id])
  
  type            PaymentType
  amount          Int      // в копейках
  currency        String   @default("RUB")
  
  status          PaymentStatus @default(PENDING)
  
  provider        String   // "telegram" | "stripe"
  externalId      String?  @unique
  
  // Идемпотентность
  idempotencyKey  String   @unique
  
  // Что покупали
  metadata        Json?
  
  createdAt       DateTime @default(now())
  completedAt     DateTime?
}

enum PaymentType {
  SUBSCRIPTION
  ADDON_BADGE
  ADDON_BRAND_REMOVAL
  ADDON_ANALYTICS
  TEMPLATE_PURCHASE
}

enum PaymentStatus {
  PENDING
  COMPLETED
  FAILED
  REFUNDED
}

model ReferralLink {
  id          String   @id @default(cuid())
  userId      String   @unique
  user        User     @relation(fields: [userId], references: [id])
  
  code        String   @unique
  
  // Статистика
  clicks      Int      @default(0)
  signups     Int      @default(0)
  conversions Int      @default(0) // оплатившие
  
  // Заработок
  totalEarned Int      @default(0) // в копейках
  
  createdAt   DateTime @default(now())
  
  referredUsers User[] @relation("ReferredUsers")
  rewards     ReferralReward[]
}

model ReferralReward {
  id              String   @id @default(cuid())
  referralLinkId  String
  referralLink    ReferralLink @relation(fields: [referralLinkId], references: [id])
  
  referredUserId  String
  
  type            String   // "signup" | "first_payment"
  amount          Int      // в копейках
  
  status          String   @default("pending") // pending | paid
  
  createdAt       DateTime @default(now())
  paidAt          DateTime?
}

model EditorInvite {
  id          String   @id @default(cuid())
  landingId   String
  landing     Landing  @relation(fields: [landingId], references: [id], onDelete: Cascade)
  
  inviteCode  String   @unique
  
  // Кто приглашён
  invitedUserId String?
  invitedUser   User?   @relation(fields: [invitedUserId], references: [id])
  
  permissions Json     @default("{\"canEditContent\": true, \"canEditServices\": true, \"canEditSchedule\": false}")
  
  status      String   @default("pending") // pending | accepted | revoked
  
  createdAt   DateTime @default(now())
  acceptedAt  DateTime?
  revokedAt   DateTime?
}

model Media {
  id          String   @id @default(cuid())
  landingId   String
  landing     Landing  @relation(fields: [landingId], references: [id], onDelete: Cascade)
  
  type        String   // "avatar" | "cover" | "gallery" | "service"
  url         String
  
  // Метаданные
  filename    String?
  mimeType    String?
  size        Int?
  width       Int?
  height      Int?
  
  createdAt   DateTime @default(now())
}

model Broadcast {
  id          String   @id @default(cuid())
  landingId   String
  
  // Контент
  message     String
  imageUrl    String?
  buttonText  String?
  buttonUrl   String?
  
  // Сегмент
  segment     String   @default("all") // all | active | subscribed
  
  // Статус
  status      BroadcastStatus @default(DRAFT)
  scheduledAt DateTime?
  startedAt   DateTime?
  completedAt DateTime?
  
  // Метрики
  totalRecipients Int @default(0)
  delivered       Int @default(0)
  failed          Int @default(0)
  clicked         Int @default(0)
  
  createdAt   DateTime @default(now())
}

enum BroadcastStatus {
  DRAFT
  SCHEDULED
  SENDING
  COMPLETED
  CANCELLED
}

model AudienceMember {
  id              String   @id @default(cuid())
  botInstanceId   String
  
  telegramId      BigInt
  username        String?
  firstName       String?
  
  // Активность
  firstSeenAt     DateTime @default(now())
  lastSeenAt      DateTime @default(now())
  messageCount    Int      @default(0)
  
  // Подписка на канал (если требуется)
  isChannelMember Boolean  @default(false)
  
  // Для рассылок
  isBlocked       Boolean  @default(false)
  
  @@unique([botInstanceId, telegramId])
}

model AnalyticsEvent {
  id          String   @id @default(cuid())
  landingId   String
  landing     Landing  @relation(fields: [landingId], references: [id], onDelete: Cascade)
  
  type        String   // "view" | "cta_click" | "service_view" | "booking" | "social_click"
  
  // Кто
  visitorId   String?  // анонимный ID или telegramId
  
  // Контекст
  metadata    Json?
  
  // Время
  timestamp   DateTime @default(now())
  
  @@index([landingId, type, timestamp])
}

model AuditLog {
  id          String   @id @default(cuid())
  
  userId      String
  user        User     @relation(fields: [userId], references: [id])
  
  action      String   // "landing.create" | "landing.publish" | "service.update" etc
  entityType  String   // "landing" | "service" | "booking"
  entityId    String
  
  changes     Json?    // diff
  
  ip          String?
  userAgent   String?
  
  createdAt   DateTime @default(now())
  
  @@index([entityType, entityId])
  @@index([userId])
}

Сгенерируй миграцию: npx prisma migrate dev --name init
Создай seed файл с дефолтными шаблонами.
```

### 1.3 Утилиты шифрования токенов
```
Создай /packages/db/src/encryption.ts:

Реализуй функции для безопасного хранения токенов ботов пользователей:

1. encryptBotToken(token: string): string
   - Используй AES-256-GCM
   - Ключ из env ENCRYPTION_KEY (32 байта)
   - Возвращай base64(iv + ciphertext + authTag)

2. decryptBotToken(encrypted: string): string
   - Обратная операция

3. generateWebhookSecret(): string
   - Криптографически стойкий random для верификации webhook

ВАЖНО:
- Никогда не логируй токены
- Используй constant-time comparison для секретов
- Добавь типы и JSDoc
```

### 1.4 Telegram initData верификация
```
Создай /apps/web/src/lib/server/telegram-auth.ts:

Реализуй серверную верификацию initData от Telegram WebApp:

1. verifyInitData(initData: string, botToken: string): boolean
   - Парси URLSearchParams
   - Извлеки hash
   - Собери data-check-string (отсортированные пары без hash)
   - Вычисли HMAC-SHA256: secret = HMAC-SHA256("WebAppData", botToken)
   - Вычисли signature = HMAC-SHA256(secret, data-check-string)
   - Сравни с hash через timingSafeEqual

2. parseInitData(initData: string): TelegramUser | null
   - Извлеки user JSON
   - Вали дируй структуру через zod

3. extractAuthDate(initData: string): Date | null
   - Проверяй что auth_date не старше 24 часов

Используй пример из /reference/shopperapp/apps/web/src/lib/server/verifyInitData.ts
```

---

## Часть 2. UI Kit и базовые компоненты

### 2.1 Telegram-style UI компоненты
```
Создай /packages/ui/src/components/ — набор компонентов в стиле Telegram:

Изучи компоненты из /reference/shopperapp/apps/web/src/components/ и создай аналоги:

1. SafeArea — обёртка с отступами для safe-area-inset
2. Cell — строка списка с иконкой, текстом, chevron
3. List — группа Cell с разделителями
4. Card — карточка с тенью и скруглениями
5. Field — инпут в стиле TG
6. Switch — переключатель
7. SegmentedTabs — табы
8. ProgressBar — прогресс-бар
9. SectionTitle — заголовок секции (caps, muted)
10. Hint — подсказка под полем
11. BigCTA — большая кнопка действия

CSS переменные (как в /reference/shopperapp):
--bg, --card, --text, --muted, --border, --primary, --danger, --success, --shadow, --radius

Поддержи светлую и тёмную тему через data-theme="dark".
Используй Tailwind + CSS variables.
Добавь Storybook stories для каждого компонента.
```

### 2.2 useMainButton hook
```
Создай /apps/web/src/hooks/useMainButton.ts:

Хук для управления MainButton Telegram WebApp:

interface UseMainButtonProps {
  text: string;
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
  color?: string;
}

function useMainButton(props: UseMainButtonProps): void

Функционал:
- При монтировании показывает кнопку с текстом
- При disabled скрывает или делает неактивной
- При loading показывает progress
- При размонтировании скрывает и отписывается от onClick
- Синхронизирует цвет с --primary из темы

Референс: /reference/shopperapp/apps/web/src/hooks/useMainButton.ts
```

### 2.3 useBackButton hook
```
Создай /apps/web/src/hooks/useBackButton.ts:

Хук для управления BackButton Telegram WebApp:

function useBackButton(onBack?: () => void): void

- Если передан onBack — показывает BackButton и вызывает при клике
- Если не передан — скрывает
- При размонтировании очищает
```

### 2.4 useTelegram hook
```
Создай /apps/web/src/hooks/useTelegram.ts:

Хук для доступа к Telegram WebApp API:

function useTelegram(): {
  tg: TelegramWebApp | undefined;
  user: TelegramUser | undefined;
  initData: string;
  initDataUnsafe: WebAppInitData;
  colorScheme: 'light' | 'dark';
  themeParams: ThemeParams;
  isExpanded: boolean;
  viewportHeight: number;
  viewportStableHeight: number;
  
  // Методы
  expand: () => void;
  close: () => void;
  openLink: (url: string) => void;
  openTelegramLink: (url: string) => void;
  showAlert: (message: string) => Promise<void>;
  showConfirm: (message: string) => Promise<boolean>;
  showPopup: (params: PopupParams) => Promise<string>;
  hapticFeedback: (type: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft') => void;
  
  // Готовность
  isReady: boolean;
}

Добавь типы из @twa-dev/types или напиши свои.
```

### 2.5 ThemeProvider с поддержкой Telegram
```
Создай /apps/web/src/providers/ThemeProvider.tsx:

Провайдер темы который:
1. Слушает colorScheme от Telegram WebApp
2. Применяет data-theme="dark" или "light" к body
3. Подписывается на themeChanged event
4. Передаёт themeParams в CSS переменные

Также создай /apps/web/src/app/globals.css с базовыми стилями как в /reference/shopperapp.
```

---

## Часть 3. Онбординг и подключение бота

### 3.1 Welcome страница
```
Создай /apps/web/src/app/(onboarding)/welcome/page.tsx:

Приветственная страница (первый шаг онбординга):

1. Заголовок "Добро пожаловать в Linxy"
2. 3-4 буллета с иконками (Zap, Layout, Users, Star):
   - "Создайте лендинг за 2 минуты"
   - "Красивые шаблоны для любой ниши"
   - "Запись клиентов и аналитика"
   - "Рассылки и уведомления"
3. Кнопка смены языка (RU/EN)
4. Progress dots (1 из 5)
5. MainButton "Продолжить" → переход к /onboarding/bot-token

Стиль: как в /reference/shopperapp/apps/web/src/app/(onboarding)/welcome/page.tsx
Анимации: fade-in для буллетов с stagger delay.
```

### 3.2 Ввод токена бота
```
Создай /apps/web/src/app/(onboarding)/bot-token/page.tsx:

Страница ввода токена бота пользователя:

1. Заголовок "Подключите своего бота"
2. Инструкция:
   - "Создайте бота в @BotFather или используйте существующего"
   - "Скопируйте токен бота"
   - Кнопка "Открыть BotFather" → tg.openTelegramLink('https://t.me/BotFather')
3. Поле ввода токена с валидацией:
   - Regex: /^(\d+):[A-Za-z0-9_-]{35}$/
   - Показывать ошибку если формат неверный
4. При вводе валидного токена:
   - Показать loading "Проверяем бота..."
   - Вызвать API POST /api/onboarding/verify-bot
   - При успехе показать имя бота и username
   - При ошибке показать сообщение (токен невалидный, бот уже используется)
5. Progress dots (2 из 5)
6. MainButton "Продолжить" → /onboarding/landing-info

Используй Zustand store для хранения данных онбординга между шагами.
Референс: /reference/shopperapp/apps/web/src/app/(onboarding)/launch/page.tsx
```

### 3.3 API верификации бота
```
Создай /apps/web/src/app/api/onboarding/verify-bot/route.ts:

POST endpoint для проверки токена бота:

Request:
{
  token: string;
  initData: string; // для аутентификации пользователя
}

Логика:
1. Верифицируй initData через наш платформенный бот токен
2. Извлеки userId из initData
3. Проверь формат токена
4. Вызови Telegram Bot API getMe с этим токеном:
   - Если ошибка 401 — "Невалидный токен"
   - Если успех — получи bot_id, username, first_name
5. Проверь что этот bot_id ещё не зарегистрирован в системе:
   - Если уже есть — "Этот бот уже используется другим пользователем"
6. Верни:
   {
     ok: true,
     bot: { id, username, firstName }
   }

НЕ сохраняй токен на этом этапе — только валидируй.
Добавь rate limiting: max 5 запросов в минуту на пользователя.
```

### 3.4 Информация о лендинге
```
Создай /apps/web/src/app/(onboarding)/landing-info/page.tsx:

Страница базовой информации о лендинге:

1. Заголовок "Расскажите о себе"
2. Поля:
   - Название (обязательное, max 50 символов)
   - Описание (опционально, max 200 символов)
   - Категория/ниша (select): Бизнес, Спикер, Мастер, Спортсмен, Художник, Организация, Другое
3. Progress dots (3 из 5)
4. MainButton "Продолжить" → /onboarding/template

Сохраняй в Zustand onboarding store.
```

### 3.5 Выбор шаблона
```
Создай /apps/web/src/app/(onboarding)/template/page.tsx:

Страница выбора шаблона:

1. Заголовок "Выберите стиль"
2. Горизонтальный скролл с превью шаблонов:
   - Telegram (дефолт, бесплатный для Pro)
   - Business (Premium или покупка)
   - Speaker (Premium или покупка)
   - Creative (Premium или покупка)
   - Organization (Premium или покупка)
3. Каждая карточка:
   - Превью изображение
   - Название
   - Бейдж "FREE" / "PREMIUM" / цена
   - При клике — выбор (визуальная подсветка)
4. Hint: "Шаблон можно изменить позже"
5. Progress dots (4 из 5)
6. MainButton "Продолжить" → /onboarding/plan

Загружай шаблоны через React Query: GET /api/templates
```

### 3.6 Выбор тарифа
```
Создай /apps/web/src/app/(onboarding)/plan/page.tsx:

Страница выбора тарифа:

1. Заголовок "Выберите тариф"
2. Две карточки:

   PRO — 2000₽/месяц:
   - Базовый шаблон
   - До 5 услуг
   - Базовая аналитика (7 дней)
   - Расписание и запись
   - Рассылка до 100 чел/мес
   - Брендинг "Powered by Linxy"
   
   PREMIUM — 5000₽/месяц:
   - Все шаблоны
   - Безлимит услуг
   - Полная аналитика (365 дней)
   - Расширенные рассылки
   - Без брендинга
   - Приоритетная поддержка
   - Редакторы (до 3)

3. Карточка Trial:
   - "3 дня бесплатно на Premium"
   - Gradient background как в /reference/shopperapp
   
4. Progress dots (5 из 5)
5. MainButton "Запустить" → вызов API и переход к /onboarding/done
```

### 3.7 API создания лендинга
```
Создай /apps/web/src/app/api/onboarding/launch/route.ts:

POST endpoint для финального создания лендинга:

Request:
{
  initData: string;
  botToken: string;
  landingInfo: { name, description, category };
  templateId: string;
  plan: "PRO" | "PREMIUM";
}

Логика (в транзакции):
1. Верифицируй initData
2. Повторно проверь токен через getMe
3. Создай или обнови User
4. Зашифруй токен и создай BotInstance:
   - encryptedToken
   - botId, botUsername
   - webhookSecret = generateWebhookSecret()
5. Зарегистрируй webhook через Bot API:
   - setWebhook({ url: `${APP_URL}/api/bot/${botId}/webhook`, secret_token: webhookSecret })
6. Установи меню бота через setChatMenuButton:
   - web_app: { url: `${APP_URL}/landing/${slug}` }
7. Создай Landing со статусом DRAFT
8. Создай Subscription (trial или active)
9. Если есть referral code в cookies — создай ReferralReward
10. Верни:
    {
      ok: true,
      landingId: string,
      landingSlug: string,
      botUsername: string
    }

Обработай ошибки:
- Токен невалидный
- Бот уже используется
- Не удалось установить webhook
```

### 3.8 Страница успеха
```
Создай /apps/web/src/app/(onboarding)/done/page.tsx:

Страница успешного создания:

1. Анимация confetti (как в /reference/shopperapp)
2. Иконка CheckCircle в зелёном круге
3. Заголовок "Ваш лендинг готов!"
4. Текст: "Теперь заполните информацию и опубликуйте"
5. Показать ссылку на мини-приложение: t.me/botUsername
6. MainButton "Перейти к редактору" → /admin/dashboard

Очисти onboarding store после успеха.
```

---

## Часть 4. Админка владельца лендинга

### 4.1 Layout админки
```
Создай /apps/web/src/app/admin/layout.tsx:

Layout для админки:
1. SafeArea обёртка
2. Проверка авторизации:
   - Если нет initData или невалидный — редирект на /
   - Если нет лендинга — редирект на /onboarding/welcome
3. Загрузка данных пользователя и лендинга через React Query
4. Передача в context: user, landing, subscription
```

### 4.2 Dashboard
```
Создай /apps/web/src/app/admin/dashboard/page.tsx:

Главная страница админки (как в /reference/shopperapp):

1. HeaderCover компонент:
   - Обложка лендинга (или плейсхолдер)
   - Название
   - Кнопка "Редактировать" → /admin/landing/edit
   - Кнопка "Просмотр" → открыть лендинг

2. SubscriptionCard:
   - Текущий план (Pro/Premium)
   - Дней до окончания
   - Кнопка "Улучшить" → /admin/plans

3. FeatureTiles (как в /reference/shopperapp):
   - Premium (статус)
   - Verification (статус + кнопка купить)
   - Branding (статус + кнопка убрать)

4. SectionList — Контент:
   - Услуги → /admin/services
   - Расписание → /admin/schedule
   - Галерея → /admin/gallery

5. SectionList — Клиенты:
   - Записи → /admin/bookings
   - Аудитория → /admin/audience
   - Рассылка → /admin/broadcast
   - Аналитика → /admin/analytics

6. SectionList — Настройки:
   - Настройки бота → /admin/bot-settings
   - Редакторы → /admin/editors
   - Язык → /admin/language

7. SectionList — Помощь:
   - Поддержка → открыть t.me/linxy_support
   - FAQ → /admin/faq
   - Новости → /admin/news
```

### 4.3 Редактор лендинга
```
Создай /apps/web/src/app/admin/landing/edit/page.tsx:

Страница редактирования лендинга:

1. Табы: "Контент" | "Дизайн" | "Настройки"

TAB "Контент":
Аккордеон блоков (каждый раскрывается):

- Hero блок:
  - Аватар (загрузка)
  - Фон/обложка (загрузка)
  - Заголовок (input)
  - Подзаголовок (textarea)
  - CTA текст кнопки
  - CTA action (link/scroll/booking)

- About блок:
  - Текст о себе (rich textarea)
  - Toggle: показывать/скрыть

- Services блок (ссылка на /admin/services):
  - Превью карточек услуг
  - Кнопка "Управлять услугами"

- Schedule блок (ссылка на /admin/schedule):
  - Превью расписания
  - Кнопка "Настроить расписание"

- Gallery блок (ссылка на /admin/gallery):
  - Превью галереи
  - Кнопка "Управлять фото"

- Social блок:
  - Добавление кнопок соцсетей
  - Telegram, Instagram, WhatsApp, YouTube, TikTok, VK, Website
  - Drag-n-drop порядок

- FAQ блок:
  - Список вопрос-ответ
  - Добавить/удалить
  
- Contacts блок:
  - Телефон
  - Email
  - Адрес
  - Карта (опционально)

TAB "Дизайн":
- Превью текущего шаблона
- Кнопка сменить шаблон → /admin/templates
- Цветовая схема (если поддерживает шаблон)

TAB "Настройки":
- Slug (URL лендинга)
- SEO title
- SEO description
- Язык контента по умолчанию

Кнопки внизу:
- "Сохранить черновик"
- "Опубликовать" (если есть изменения)

Автосохранение каждые 30 секунд.
```

### 4.4 Управление услугами
```
Создай /apps/web/src/app/admin/services/page.tsx:

Список услуг (референс: /reference/beutoapp/apps/miniapp/src/pages/owner/Services.tsx):

1. Заголовок "Мои услуги"
2. Статистика: Всего / Активных / Скрытых
3. Список карточек услуг:
   - Статус-индикатор (зелёный/серый)
   - Изображение
   - Название
   - Описание (truncated)
   - Цена + длительность (если есть)
   - Меню (три точки): Редактировать / Скрыть / Удалить
4. Кнопка "Добавить услугу" → /admin/services/new
5. Drag-n-drop для изменения порядка

Создай /apps/web/src/app/admin/services/[id]/page.tsx:

Форма услуги (референс: /reference/beutoapp/apps/miniapp/src/pages/owner/ServiceEdit.tsx):

1. Фото услуги (grid загрузки)
2. Основная информация:
   - Название (обязательно)
   - Описание
   - Категория (select)
3. Время и стоимость:
   - Длительность (выбор: 30/45/60/90/120 мин) — опционально
   - Цена (обязательно)
4. Кнопка действия:
   - Toggle "Добавить кнопку"
   - Если включено:
     - Текст кнопки: "Связаться" / "Записаться" / "Подробнее" / свой
     - Тип: Ссылка / Запись / Telegram
     - URL (если тип = ссылка)
5. Дополнительно:
   - Toggle "Хит" (выделение)
   - Toggle "Активна"
6. Sticky кнопка "Сохранить"

Лимит для Pro: 5 услуг, показывать upsell на Premium.
```

### 4.4.1 Управление партнёрами
```
Создай /apps/web/src/app/admin/partners/page.tsx:

Список партнёров:
1. Заголовок "Партнёры"
2. Настройка заголовка блока:
   - "Наши партнёры" / "Мои партнёры" / свой текст
3. Список карточек:
   - Логотип (если есть) или заглушка
   - Название
   - Ссылка на сайт (если есть)
   - Меню: Редактировать / Удалить
4. Кнопка "Добавить партнёра"
5. Drag-n-drop для изменения порядка

Форма партнёра (модалка или отдельная страница):
- Название (обязательно)
- Логотип (загрузка)
- Ссылка на сайт (опционально)
- Toggle "Активен"
```

### 4.4.2 Управление продуктами/курсами (для Influencer шаблона)
```
Создай /apps/web/src/app/admin/products/page.tsx:

Список продуктов/курсов:
1. Заголовок "Мои продукты"
2. Список карточек:
   - Изображение
   - Название
   - Цена (текущая / старая зачёркнутая)
   - Ссылка на покупку
   - Toggle активности
3. Кнопка "Добавить продукт"
4. Drag-n-drop

Форма продукта:
1. Изображение (загрузка)
2. Название
3. Описание
4. Цена:
   - Текущая цена
   - Старая цена (опционально, будет зачёркнута)
5. Кнопка покупки:
   - Текст: "Купить" / "Записаться" / "Подробнее" / свой
   - URL (обязательно) — ссылка на GetCourse, Tilda, etc.
6. Toggle "Активен"
```

### 4.5 Расписание и записи (PREMIUM или отдельная покупка!)
```
Создай /apps/web/src/app/admin/schedule/page.tsx:

ВАЖНО: Функция записи доступна только для Premium или при отдельной покупке (1500₽)!

Если нет доступа — показать:
1. Описание функции
2. Карточка "Записи от клиентов"
3. Что включено: расписание, уведомления, напоминания
4. Кнопка "Подключить за 1500₽" или "Перейти на Premium"

Если есть доступ — настройка расписания:
1. Заголовок "Расписание"
2. Переключатель: "Принимаю записи" (on/off)
3. Дни недели — для каждого:
   - Toggle активности
   - Время начала (select)
   - Время окончания (select)
   - Перерыв (опционально)
4. Длительность слота (15/30/45/60/90 мин)
5. Максимум записей на слот
6. Таймзона (auto-detect + select)

Создай /apps/web/src/app/admin/bookings/page.tsx:

Список записей:
1. Табы: "Предстоящие" | "Прошедшие" | "Отменённые"
2. Карточки записей:
   - Дата и время
   - Имя клиента
   - Услуга (если выбрана)
   - Телефон
   - Статус
   - Кнопки: Подтвердить / Отменить / Связаться
3. Пустое состояние: "Записей пока нет"
```

### 4.5.1 Страница "Ссылка на лендинг" (как в beutoapp)
```
Создай /apps/web/src/app/admin/landing-link/page.tsx:

Страница с ссылкой на лендинг пользователя:

1. Заголовок "Ссылка на ваш лендинг"
2. Карточка с URL:
   - HTTPS ссылка: linxy.app/{slug}
   - Telegram ссылка: t.me/{botUsername}
   - Toggle активности ссылки
   - Кнопка "Копировать"
   - Кнопка "Поделиться" (Web Share API или через бота)

3. QR-код:
   - Кнопка "Показать QR"
   - Модалка с QR-кодом для печати
   - Кнопка "Скачать QR"

4. Статистика (карточки):
   - Всего переходов
   - За эту неделю
   - Уникальных посетителей
   - Конверсия (если есть запись — % записавшихся)

5. Настройки ссылки:
   - Toggle "Ссылка активна"
   - Приветственное сообщение для бота
   - Preview: как выглядит при открытии

6. Интеграция:
   - Инструкция: "Добавьте ссылку в описание канала"
   - Кнопка "Открыть канал" (если подключён)

Референс: /reference/beutoapp/apps/miniapp/src/pages/owner/BookingLink.tsx
```

### 4.6 Настройки бота пользователя
```
Создай /apps/web/src/app/admin/bot-settings/page.tsx:

Список настроек бота:
1. SectionList:
   - Приветствие → /admin/bot-settings/greeting
   - Требование подписки → /admin/bot-settings/channel
   - Уведомления → /admin/bot-settings/notifications

Создай /apps/web/src/app/admin/bot-settings/greeting/page.tsx:

Настройка приветственного сообщения:
1. Textarea для текста (с плейсхолдерами {name}, {username})
2. Загрузка изображения (опционально)
3. Кнопка под сообщением:
   - Текст кнопки
   - URL (по умолчанию открывает лендинг)
4. Превью как будет выглядеть

Создай /apps/web/src/app/admin/bot-settings/channel/page.tsx:

Требование подписки на канал:
1. Toggle "Требовать подписку"
2. Input для @username канала
3. Hint: "Бот должен быть админом канала"
4. Проверка что бот админ канала
```

### 4.7 Рассылки
```
Создай /apps/web/src/app/admin/broadcast/page.tsx:

Страница рассылок:
1. Заголовок "Рассылка"
2. Статистика:
   - Всего подписчиков: N
   - Активных за 7 дней: N
   - Заблокировали бота: N
3. Карточка создания рассылки:
   - Textarea для текста
   - Загрузка изображения
   - Кнопка (текст + URL)
4. Сегмент (select):
   - Все подписчики
   - Активные за 7 дней
   - Подписанные на канал
5. Кнопка "Предпросмотр" → модалка с превью
6. Кнопка "Запланировать" → выбор даты/времени
7. Кнопка "Отправить сейчас"

История рассылок:
- Список прошлых рассылок с метриками (доставлено, ошибки)

Лимит для Pro: 100 получателей/месяц.
```

### 4.8 Аналитика
```
Создай /apps/web/src/app/admin/analytics/page.tsx:

Дашборд аналитики:
1. Период (select): 7 дней / 30 дней / 90 дней / Всё время
2. Карточки метрик:
   - Просмотры лендинга
   - Уникальные посетители
   - Клики по CTA
   - Записи
3. График визитов по дням (линейный)
4. Воронка: Визиты → CTA клики → Записи
5. Популярные услуги (если есть)
6. География (по language_code)

Для Pro: только 7 дней, остальное — blur + upsell.
Для Premium: полный доступ.
```

### 4.9 Редакторы (приглашения)
```
Создай /apps/web/src/app/admin/editors/page.tsx:

Управление редакторами:
1. Заголовок "Редакторы"
2. Список текущих редакторов:
   - Имя/username
   - Права
   - Кнопка "Отозвать доступ"
3. Кнопка "Пригласить редактора"

При клике "Пригласить":
1. Генерируй одноразовую ссылку: t.me/linxy_bot?start=editor_INVITE_CODE
2. Показать ссылку + кнопка "Поделиться"
3. Чекбоксы прав:
   - Редактировать контент
   - Редактировать услуги
   - Управлять расписанием
   - Видеть записи

Доступно только для Premium (или показать upsell).
```

### 4.10 Покупка верификации
```
Создай /apps/web/src/app/admin/verification/page.tsx:

Страница верификации (как в /reference/shopperapp):

1. Заголовок "Получите бейдж"
2. Описание что даёт верификация:
   - Синяя галочка в лендинге
   - Доверие клиентов
   - Приоритет в поиске (если будет)
3. Если уже есть — показать бейдж
4. Если нет:
   - Карточка "Купить верификацию"
   - Цена: 3000₽ (или 3000 Stars)
   - Кнопка "Купить" → открыть Telegram Payment

Альтернативный путь (как в shopperapp):
- Бесплатная верификация при достижении 1000 клиентов и 500 записей
- Показать прогресс-бары
```

### 4.11 Удаление брендинга
```
Создай /apps/web/src/app/admin/branding/page.tsx:

Страница брендинга (как в /reference/shopperapp):

1. Иконка Crown
2. Заголовок "Ваш бренд"
3. Описание: Уберите "Powered by Linxy" из вашего лендинга
4. Если уже убран:
   - Поля для своего текста и ссылки в footer
5. Если не убран:
   - Карточка "Убрать брендинг"
   - Цена: 2500₽ (или Stars)
   - Кнопка "Купить"

Для Premium брендинг убран по умолчанию.
```

---

## Часть 5. Публичный лендинг (для посетителей)

### 5.1 Роут лендинга
```
Создай /apps/web/src/app/landing/[slug]/page.tsx:

Публичная страница лендинга:

1. Загрузи Landing по slug через API
2. Если не найден или не опубликован — 404
3. Определи шаблон и загрузи его компонент
4. Отрендери блоки согласно шаблону
5. Внизу — брендинг "Powered by Linxy" (если не оплачено удаление)
   - При клике → t.me/linxy_bot

Логируй аналитику:
- POST /api/analytics/event { type: "view", landingId, ... }
```

### 5.2 Шаблон Telegram (дефолтный)
```
Создай /apps/web/src/templates/telegram/index.tsx:

Компонент шаблона в стиле Telegram:

Стиль:
- Фон: var(--bg) (адаптивный light/dark)
- Карточки: var(--card) с var(--shadow)
- Скругления: 16px
- Шрифт: system font
- Минималистичный, чистый

Блоки:
1. Hero:
   - Аватар по центру (круг, 96px)
   - Бейдж верификации (если есть)
   - Заголовок (28px, bold)
   - Подзаголовок (15px, muted)
   - CTA кнопка (primary, full width)

2. About:
   - Card с текстом
   - Заголовок секции "О себе"

3. Services:
   - Горизонтальный скролл карточек
   - Каждая: картинка, название, цена, кнопка

4. Schedule:
   - Card с расписанием
   - Кнопка "Записаться" → открывает форму записи

5. Gallery:
   - Grid 2x2 с превью
   - При клике — fullscreen просмотр

6. FAQ:
   - Аккордеон вопрос-ответ

7. Social:
   - Ряд иконок соцсетей

8. Contacts:
   - Телефон (кликабельный tel:)
   - Email (кликабельный mailto:)
   - Адрес

9. Footer:
   - Branding (если есть)
```

### 5.3 Шаблон Business
```
Создай /apps/web/src/templates/business/index.tsx:

Компонент бизнес-шаблона:

Стиль:
- Тёмный header с фоном
- Акцентный цвет: синий (#2563EB)
- Строгие линии, меньше скруглений (8px)
- Шрифт: Inter или SF Pro

Особенности:
- Hero с фоновым изображением и overlay
- Услуги в виде таблицы/списка с ценами
- Секция "Наши преимущества" (3 колонки)
- CTA с телефоном "Позвонить"
- Footer с копирайтом
```

### 5.4 Шаблон Speaker
```
Создай /apps/web/src/templates/speaker/index.tsx:

Компонент шаблона для спикеров/экспертов:

Стиль:
- Яркий акцент (оранжевый или фиолетовый)
- Большое фото спикера
- Градиентные элементы

Особенности:
- Hero: большое фото + "Эксперт в области X"
- Блок "Достижения" (числа: 10+ лет, 500+ учеников)
- Услуги: Консультация, Курс, Менторство
- Отзывы с фото
- Видео (embed YouTube)
- CTA "Записаться на консультацию"
```

### 5.5 Шаблон Creative
```
Создай /apps/web/src/templates/creative/index.tsx:

Компонент шаблона для творческих людей:

Стиль:
- Нестандартная сетка
- Анимации при скролле
- Яркие цвета или монохром
- Большие изображения

Особенности:
- Hero: fullscreen фото/видео
- Портфолио/галерея — masonry layout
- Минимум текста, максимум визуала
- Музыка/видео embed
- Контакты через социальные сети
```

### 5.6 Шаблон Influencer (для блогеров с курсами/продуктами)
```
Создай /apps/web/src/templates/influencer/index.tsx:

Компонент шаблона для инфлюенсеров/блогеров:

Стиль:
- Яркий, молодёжный
- Градиенты и неон
- Большое фото инфлюенсера
- Социальное доказательство (подписчики, отзывы)

Особенности:
- Hero: фото + "500K подписчиков" + CTA "Купить курс"
- Блок "Обо мне" — кто я, чему учу
- Products блок — карточки курсов/продуктов:
  - Изображение продукта
  - Название
  - Описание
  - Цена (было/стало)
  - Кнопка "Купить" с кастомной ссылкой (на GetCourse, Tilda, etc.)
- Блок "Результаты учеников" — до/после, отзывы
- Блок "Бесплатные материалы" — лид-магниты с подпиской на канал
- Social proof: цифры (учеников, отзывов, лет опыта)
- FAQ про курсы/оплату
- CTA внизу: "Записаться на курс"
```

### 5.7 Блок Partners (Партнёры)
```
Создай /apps/web/src/components/blocks/PartnersBlock.tsx:

Блок "Наши партнёры" / "Мои партнёры":

Props:
- title: string (настраиваемый заголовок)
- partners: Array<{
    name: string;
    logo?: string;
    url?: string;
  }>
- layout: 'grid' | 'carousel' | 'list'

Варианты отображения:
1. Grid: сетка логотипов 3x3 или 4x4
2. Carousel: горизонтальный скролл
3. List: вертикальный список с названиями

Особенности:
- Если logo есть — показываем картинку
- Если нет logo — показываем название в красивом стиле
- При клике — открываем url (если есть)
- Адаптивно под все шаблоны
```

### 5.8 Карточка услуги с кнопкой "Связаться"
```
Создай /apps/web/src/components/blocks/ServiceCard.tsx:

Карточка услуги с опциональной кнопкой:

Props:
- service: {
    id: string;
    title: string;
    description?: string;
    price?: number;
    currency?: string;
    image?: string;
    duration?: number; // минуты (если есть запись)
    
    // Кнопка действия
    ctaEnabled: boolean;
    ctaText?: string; // "Связаться", "Записаться", "Подробнее"
    ctaType: 'link' | 'booking' | 'telegram';
    ctaUrl?: string; // для type='link'
  }
- hasScheduleFeature: boolean; // куплена ли функция записи

Логика:
1. Если ctaType === 'booking' && hasScheduleFeature:
   - Показать кнопку "Записаться" → открывает форму записи
2. Если ctaType === 'booking' && !hasScheduleFeature:
   - Показать кнопку "Записаться" серой с tooltip "Доступно в Premium"
3. Если ctaType === 'link':
   - Показать кнопку с ctaText → открывает ctaUrl
4. Если ctaType === 'telegram':
   - Показать кнопку → открывает tg://resolve?domain={username}
5. Если ctaEnabled === false:
   - Не показывать кнопку вообще

Стили под каждый шаблон через CSS переменные.
```

### 5.9 Логика отображения блоков (опциональность)
```
Создай /apps/web/src/templates/shared/BlockRenderer.tsx:

Компонент рендеринга блоков с логикой опциональности:

Props:
- blocks: LandingBlock[];
- template: TemplateConfig;

Логика:
1. Фильтруй блоки: показывай только если block.enabled === true
2. Для каждого блока проверяй наполненность:
   - Hero: всегда показывать (минимум title)
   - About: показывать если есть текст
   - Services: показывать если есть хотя бы 1 услуга
   - Gallery: показывать если есть хотя бы 1 фото
   - Partners: показывать если есть хотя бы 1 партнёр
   - Schedule: показывать только если hasScheduleFeature
   - Reviews: показывать если есть хотя бы 1 отзыв
   - FAQ: показывать если есть хотя бы 1 вопрос
   - Contacts: показывать если есть хотя бы телефон/email/адрес
   - Social: показывать если есть хотя бы 1 соцсеть
   - Products: показывать если есть хотя бы 1 продукт

3. Применяй стили шаблона к каждому блоку
4. Добавляй анимации появления (stagger)
5. На мобилке — компактные отступы

Пример:
{blocks
  .filter(b => b.enabled && isBlockFilled(b))
  .map((block, i) => (
    <BlockWrapper key={block.id} template={template} delay={i * 0.1}>
      {renderBlock(block, template)}
    </BlockWrapper>
  ))}
```

### 5.6 Форма записи
```
Создай /apps/web/src/components/booking/BookingForm.tsx:

Модальная форма записи:

1. Выбор услуги (если несколько)
2. Календарь с доступными датами
3. Выбор времени (слоты)
4. Имя (обязательно)
5. Телефон (обязательно, с маской)
6. Комментарий (опционально)
7. Кнопка "Записаться"

При отправке:
- POST /api/bookings
- Показать успех
- Отправить уведомление владельцу через бота

Валидация:
- Телефон: международный формат
- Дата: не в прошлом
- Слот: не занят
```

---

## Часть 6. Боты

### 6.1 Платформенный бот — webhook handler
```
Создай /apps/web/src/app/api/platform-bot/webhook/route.ts:

Webhook handler для платформенного бота Linxy:

1. Верифицируй secret_token из headers
2. Парси Update от Telegram

Команды:
- /start — приветствие + главное меню (inline keyboard)
- /start ref_CODE — реферальная регистрация
- /start editor_CODE — принятие приглашения редактора
- /help — справка
- /support — ссылка на саппорт
- /language — смена языка

Callback queries:
- create_landing — открыть WebApp онбординга
- my_landing — открыть WebApp админки
- subscription — информация о подписке
- referral — реферальная ссылка

Уведомления (отправляем из других сервисов):
- Напоминание о продлении подписки
- Подтверждение оплаты
- Новая запись (для владельца)
- Реферальное вознаграждение
```

### 6.2 Клиентский бот — webhook handler
```
Создай /apps/web/src/app/api/bot/[botId]/webhook/route.ts:

Webhook handler для ботов пользователей:

1. Извлеки botId из URL
2. Найди BotInstance по botId
3. Верифицируй webhook secret из headers
4. Расшифруй токен бота
5. Парси Update

Команды:
- /start — приветственное сообщение (кастомное) + кнопка открыть лендинг
- /book — форма записи (если включено)

При любом сообщении:
- Создай/обнови AudienceMember
- Обнови lastSeenAt

Проверка подписки на канал:
- Если требуется и пользователь не подписан — показать сообщение с кнопкой на канал
- После подписки — выдать доступ к материалам

Используй grammy или telegraf для удобства.
```

### 6.3 Сервис отправки уведомлений
```
Создай /packages/bot/src/notifications.ts:

Сервис для отправки уведомлений через ботов:

1. notifyOwnerNewBooking(landingId, booking):
   - Найди владельца и его telegramId
   - Отправь через платформенного бота:
     "🎉 Новая запись!\n\nИмя: {name}\nТелефон: {phone}\nДата: {date}\nУслуга: {service}"

2. notifyOwnerSubscriptionExpiring(userId, daysLeft):
   - "⚠️ Ваша подписка истекает через {daysLeft} дней. Продлите, чтобы не потерять доступ."

3. notifyVisitorBookingConfirmed(booking):
   - Через бота владельца:
     "✅ Ваша запись подтверждена!\n\nДата: {date}\nВремя: {time}\nАдрес: {address}"

4. notifyVisitorBookingReminder(booking):
   - За день до записи:
     "🔔 Напоминаем о записи завтра в {time}"

5. sendBroadcast(broadcastId):
   - Получи broadcast и аудиторию
   - Отправляй с rate limit (30 сообщений/сек)
   - Обновляй счётчики delivered/failed
   - Обрабатывай блокировки (помечай isBlocked)
```

### 6.4 Ботовые фразы (i18n)
```
Создай /packages/bot/src/messages/ru.ts и en.ts:

Все текстовые сообщения ботов:

PLATFORM_BOT:
- welcome: "Привет, {name}! 👋\n\nЯ помогу тебе создать красивый лендинг в Telegram.\n\nНажми кнопку ниже, чтобы начать:"
- welcome_button: "🚀 Создать лендинг"
- help: "Linxy — конструктор лендингов в Telegram.\n\nКоманды:\n/start — главное меню\n/help — справка\n/support — поддержка"
- subscription_active: "✅ Подписка активна\n\nПлан: {plan}\nДо: {endDate}"
- subscription_expired: "❌ Подписка истекла\n\nПродлите, чтобы вернуть доступ к функциям."
- referral_link: "🎁 Ваша реферальная ссылка:\n\n{link}\n\nПриглашайте друзей и получайте бонусы!"
- referral_earned: "🎉 Вы заработали {amount}₽ за приглашённого пользователя!"
- new_booking: "🎉 Новая запись!\n\n👤 {name}\n📱 {phone}\n📅 {date} в {time}\n💼 {service}"
- editor_invite_accepted: "✅ {name} принял приглашение редактора"

CLIENT_BOT:
- default_greeting: "Привет! 👋\n\nДобро пожаловать. Нажмите кнопку ниже, чтобы открыть страницу."
- open_landing_button: "🔗 Открыть"
- channel_required: "Для доступа к материалам подпишитесь на наш канал:"
- subscribe_button: "📢 Подписаться"
- check_subscription: "✅ Проверить подписку"
- booking_received: "✅ Ваша запись принята!\n\nМы свяжемся с вами для подтверждения."
- booking_confirmed: "✅ Запись подтверждена!\n\n📅 {date} в {time}\n📍 {address}"
- booking_cancelled: "❌ Запись отменена\n\nЕсли хотите записаться снова — откройте страницу."
- booking_reminder: "🔔 Напоминание!\n\nЗавтра в {time} у вас запись.\n\n📍 {address}"
```

---

## Часть 7. Платежи

### 7.1 Telegram Payments интеграция (Stars)
```
Создай /apps/web/src/lib/payments/telegram.ts:

Интеграция с Telegram Payments (Stars):

1. createInvoiceLink(params):
   - title, description, payload, prices
   - Вызови Bot API createInvoiceLink
   - Верни ссылку для оплаты

2. Типы платежей:
   - SUBSCRIPTION_PRO: 2000₽ (или эквивалент в Stars)
   - SUBSCRIPTION_PREMIUM: 5000₽
   - ADDON_BADGE: 3000₽
   - ADDON_BRAND_REMOVAL: 2500₽
   - ADDON_ANALYTICS: 2000₽
   - ADDON_SCHEDULE: 1500₽ (функция записи для Pro)
   - TEMPLATE_PURCHASE: 1000₽

Payload структура:
{
  type: PaymentType,
  userId: string,
  landingId?: string,
  templateId?: string,
  idempotencyKey: string
}

Создай /apps/web/src/app/api/payments/telegram/webhook/route.ts:

Webhook для successful_payment:
1. Верифицируй что это от Telegram
2. Парси payload
3. Проверь idempotencyKey — если уже обработан, skip
4. В транзакции:
   - Создай Payment record
   - Обнови Subscription или флаги Landing
   - Начисли реферальное вознаграждение (если есть)
5. Отправь подтверждение пользователю
```

### 7.2 YooKassa (ЮKassa) интеграция
```
Создай /apps/web/src/lib/payments/yookassa.ts:

Интеграция с YooKassa (для оплаты картой в РФ):

1. Установи SDK: npm install @yookassa/sdk

2. createPayment(params):
   const yookassa = new YooKassa({
     shopId: process.env.YOOKASSA_SHOP_ID,
     secretKey: process.env.YOOKASSA_SECRET_KEY
   });
   
   const payment = await yookassa.createPayment({
     amount: { value: amount, currency: 'RUB' },
     confirmation: { type: 'redirect', return_url: returnUrl },
     capture: true,
     description: description,
     metadata: { userId, type, idempotencyKey }
   }, idempotencyKey);
   
   return payment.confirmation.confirmation_url;

3. handleWebhook(event):
   - payment.succeeded → активировать подписку/аддон
   - payment.canceled → отменить
   - refund.succeeded → откатить

Создай /apps/web/src/app/api/payments/yookassa/webhook/route.ts:

Webhook handler:
1. Верифицируй подпись (IP whitelist или HMAC)
2. Парси event
3. Проверь idempotencyKey
4. Обработай по типу события
5. Верни 200 OK
```

### 7.3 UI выбора способа оплаты
```
Создай /apps/web/src/components/payments/PaymentModal.tsx:

Модалка выбора оплаты:

1. Заголовок: что покупаем (план/аддон)
2. Цена в рублях
3. Способы оплаты:
   - Telegram Stars ⭐ (быстро, без комиссии)
   - Банковская карта 💳 (YooKassa)
4. При выборе Stars:
   - Вызови API для создания invoice
   - tg.openInvoice(invoiceLink)
5. При выборе карты:
   - Вызови API для создания YooKassa payment
   - window.location.href = confirmationUrl
6. Показать loading state
7. После оплаты — success screen с confetti
```

---

## Часть 8. Рефералы

### 8.1 Генерация реферальной ссылки
```
Создай /apps/web/src/app/api/referrals/link/route.ts:

GET — получить или создать реферальную ссылку:

1. Верифицируй пользователя
2. Найди или создай ReferralLink с уникальным кодом
3. Верни: { code, link: "t.me/linxy_bot?start=ref_{code}" }
```

### 8.2 Трекинг рефералов
```
При /start ref_CODE в платформенном боте:

1. Найди ReferralLink по коду
2. Инкрементируй clicks
3. Создай нового User с referredById
4. Инкрементируй signups
5. Создай ReferralReward (type: signup, amount: 100₽, status: pending)

При первой оплате реферала:
1. Найди его referredBy
2. Инкрементируй conversions
3. Создай ReferralReward (type: first_payment, amount: 500₽)
4. Начисли на баланс или примени скидку
5. Отправь уведомление рефереру
```

### 8.3 Страница рефералов
```
Создай /apps/web/src/app/admin/referrals/page.tsx:

Реферальная программа:

1. Заголовок "Приглашайте друзей"
2. Описание программы:
   - 100₽ за каждого зарегистрированного
   - 500₽ за первую оплату
3. Ваша ссылка (копируемая)
4. Кнопка "Поделиться"
5. Статистика:
   - Переходов по ссылке
   - Регистраций
   - Оплат
   - Заработано всего
6. История вознаграждений
```

---

## Часть 9. Медиа и файлы

### 9.1 Загрузка файлов
```
Создай /apps/web/src/app/api/media/presign/route.ts:

POST — получить presigned URL для загрузки:

Request:
{
  landingId: string,
  type: "avatar" | "cover" | "gallery" | "service",
  filename: string,
  contentType: string,
  size: number
}

Логика:
1. Проверь права на landingId
2. Валидируй:
   - contentType: image/jpeg, image/png, image/webp
   - size: max 5MB
3. Сгенерируй путь: landings/{landingId}/{type}/{uuid}.{ext}
4. Создай presigned PUT URL (5 минут)
5. Верни: { uploadUrl, fileUrl }
```

### 9.2 Подтверждение загрузки
```
Создай /apps/web/src/app/api/media/complete/route.ts:

POST — подтвердить загрузку:

Request:
{
  landingId: string,
  type: string,
  fileUrl: string
}

Логика:
1. Проверь что файл существует в S3
2. Создай Media record
3. Если type=avatar — сгенерируй thumbnails (через sharp или lambda)
4. Обнови CDN URL
5. Верни: { mediaId, cdnUrl }
```

### 9.3 Компонент загрузки
```
Создай /apps/web/src/components/media/ImageUploader.tsx:

Компонент загрузки изображений:

Props:
- landingId: string
- type: MediaType
- value?: string (текущий URL)
- onChange: (url: string) => void
- aspectRatio?: number
- maxSize?: number

Функционал:
1. Drag-n-drop зона или кнопка выбора
2. Превью выбранного файла
3. Crop (если нужен aspect ratio)
4. Прогресс загрузки
5. Обработка ошибок (размер, формат)
```

---

## Часть 10. Аналитика

### 10.1 Сбор событий
```
Создай /apps/web/src/app/api/analytics/event/route.ts:

POST — записать событие:

Request:
{
  landingId: string,
  type: "view" | "cta_click" | "service_view" | "booking" | "social_click",
  metadata?: {
    ctaId?: string,
    serviceId?: string,
    socialNetwork?: string,
    ...
  }
}

Логика:
1. Не требуй аутентификации (публичные события)
2. Извлеки visitorId из cookies или создай новый
3. Батчируй события в Redis (LPUSH analytics:{landingId})
4. Worker каждую минуту: LRANGE, парс, INSERT в Postgres

Защита:
- Rate limit: 10 событий/минуту на IP
- Валидация landingId
```

### 10.2 Агрегация и API
```
Создай /apps/web/src/app/api/analytics/summary/route.ts:

GET — получить агрегированную аналитику:

Query params:
- landingId
- period: 7d | 30d | 90d | all
- metrics: views,visitors,clicks,bookings

Response:
{
  period: { start, end },
  metrics: {
    views: number,
    uniqueVisitors: number,
    ctaClicks: number,
    bookings: number,
    conversionRate: number
  },
  timeline: [
    { date: "2024-01-01", views: 10, clicks: 2 },
    ...
  ],
  topServices: [...],
  geography: [...]
}

Ограничения по плану:
- Pro: только 7d
- Premium: все периоды
```

---

## Часть 11. Админка платформы

### 11.1 Защищённый роут
```
Создай /apps/web/src/app/platform-admin/layout.tsx:

Layout для админки платформы:

1. Проверь что пользователь — платформенный админ:
   - Список admin telegramId в env PLATFORM_ADMIN_IDS
2. Если нет доступа — 403
3. Sidebar навигация:
   - Dashboard
   - Landings (модерация)
   - Users
   - Templates
   - Subscriptions
   - Payments
   - Referrals
   - Support Tickets
   - Audit Log
```

### 11.2 Dashboard платформы
```
Создай /apps/web/src/app/platform-admin/dashboard/page.tsx:

Дашборд платформы:

1. Метрики:
   - Всего пользователей
   - Активных лендингов
   - MRR (ежемесячная выручка)
   - Новых за сегодня/неделю
2. Графики:
   - Регистрации по дням
   - Выручка по дням
3. Последние действия (аудит)
```

### 11.3 Модерация лендингов
```
Создай /apps/web/src/app/platform-admin/landings/page.tsx:

Список лендингов для модерации:

1. Фильтры: статус, дата, план
2. Таблица:
   - ID, название, владелец, статус, дата
   - Кнопки: просмотр, заблокировать
3. При блокировке — отправить уведомление владельцу
```

### 11.4 Управление шаблонами
```
Создай /apps/web/src/app/platform-admin/templates/page.tsx:

CRUD шаблонов:

1. Список шаблонов
2. Создание/редактирование:
   - Название (RU/EN)
   - Slug
   - Описание
   - Превью изображение
   - Block schema (JSON editor)
   - Theme vars (JSON editor)
   - Флаги: isDefault, isPremium
   - Цена для отдельной покупки
```

---

## Часть 12. Локализация

### 12.1 i18n настройка
```
Настрой i18next в /apps/web/src/lib/i18n.ts:

1. Языки: ru, en
2. Namespace'ы:
   - common (общие фразы)
   - onboarding
   - admin
   - landing
   - bot
3. Загрузка из /public/locales/{lang}/{ns}.json
4. Определение языка:
   - Из Telegram WebApp user.language_code
   - Из localStorage
   - Fallback: ru
```

### 12.2 Переводы
```
Создай файлы переводов:

/public/locales/ru/common.json:
{
  "save": "Сохранить",
  "cancel": "Отмена",
  "delete": "Удалить",
  "edit": "Редактировать",
  "loading": "Загрузка...",
  "error": "Ошибка",
  "success": "Успешно",
  "confirm": "Подтвердить",
  "back": "Назад",
  ...
}

/public/locales/en/common.json:
{
  "save": "Save",
  "cancel": "Cancel",
  ...
}

Аналогично для остальных namespace'ов.
```

### 12.3 Компонент смены языка
```
Создай /apps/web/src/components/LanguageSwitcher.tsx:

Переключатель языка:
1. Текущий язык (флаг + название)
2. При клике — dropdown с выбором
3. При смене — сохранить в localStorage и перезагрузить
```

---

## Часть 13. Тестирование

### 13.1 Unit тесты
```
Настрой Vitest и напиши тесты для:

1. /packages/db/src/encryption.ts:
   - encryptBotToken + decryptBotToken roundtrip
   - Разные токены дают разные ciphertext
   - Неверный ключ не расшифровывает

2. /apps/web/src/lib/server/telegram-auth.ts:
   - verifyInitData с валидными данными
   - verifyInitData с невалидным hash
   - verifyInitData с устаревшим auth_date

3. Бизнес-логика:
   - Создание лендинга
   - Проверка лимитов по плану
   - Расчёт реферальных вознаграждений
```

### 13.2 Integration тесты
```
Напиши интеграционные тесты для API:

1. Онбординг флоу:
   - verify-bot → launch → проверить что Landing создан

2. Платежи:
   - Создание invoice → webhook → проверить Subscription

3. Бронирование:
   - Создать слоты → забронировать → проверить Booking

Используй testcontainers для Postgres и Redis.
```

### 13.3 E2E тесты
```
Настрой Playwright для E2E:

1. Онбординг:
   - Пройти все шаги
   - Проверить что лендинг создан

2. Админка:
   - Редактирование лендинга
   - Добавление услуги
   - Публикация

3. Публичный лендинг:
   - Просмотр
   - Запись

Мокай Telegram WebApp API.
```

---

## Часть 14. Деплой

### 14.1 Dockerfile
```
Создай Dockerfile для production:

FROM node:20-alpine AS builder
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json ./apps/web/
COPY packages/*/package.json ./packages/*/
RUN corepack enable && pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/apps/web/.next/standalone ./
COPY --from=builder /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=builder /app/apps/web/public ./apps/web/public
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
```

### 14.2 GitHub Actions CI/CD
```
Создай .github/workflows/deploy.yml:

name: Deploy
on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v2
      - uses: actions/setup-node@v4
      - run: pnpm install
      - run: pnpm lint
      - run: pnpm test
      
  deploy:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Build and push Docker image
        ...
      - name: Deploy to server
        ...
      - name: Run migrations
        run: pnpm prisma migrate deploy
```

### 14.3 Переменные окружения
```
Создай .env.production.example:

# Database
DATABASE_URL=postgresql://user:pass@host:5432/linxy

# Redis
REDIS_URL=redis://host:6379

# Telegram
TELEGRAM_BOT_TOKEN=xxx (платформенный бот)
TELEGRAM_PAYMENT_TOKEN=xxx

# Security
ENCRYPTION_KEY=32-byte-hex-string
WEBHOOK_SECRET=random-string

# S3
S3_ENDPOINT=https://s3.example.com
S3_BUCKET=linxy
S3_ACCESS_KEY=xxx
S3_SECRET_KEY=xxx
CDN_URL=https://cdn.example.com

# Stripe
STRIPE_SECRET_KEY=sk_live_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx

# App
NEXT_PUBLIC_APP_URL=https://linxy.app
PLATFORM_ADMIN_IDS=123456789,987654321
```

---

## Часть 15. Дополнительные рекомендации

### 15.1 Rate Limiting
```
Добавь rate limiting middleware:

1. Для API: 100 запросов/минуту на IP
2. Для ботов: согласно лимитам Telegram
3. Для рассылок: 30 сообщений/секунду
4. Для загрузки файлов: 10 файлов/минуту

Используй Redis + sliding window алгоритм.
```

### 15.2 Мониторинг
```
Настрой observability:

1. Sentry для ошибок (frontend + backend)
2. OpenTelemetry для трейсинга
3. Prometheus метрики:
   - HTTP requests (latency, status)
   - Bot messages (sent, failed)
   - Queue jobs (pending, completed, failed)
   - DB connections
4. Grafana дашборды
5. PagerDuty/Telegram алерты
```

### 15.3 Бэкапы
```
Настрой бэкапы:

1. Postgres:
   - pg_dump каждые 6 часов
   - Point-in-time recovery
   - Хранить 30 дней

2. S3:
   - Versioning включён
   - Lifecycle policy: удалять старые версии через 90 дней

3. Redis:
   - RDB snapshots
   - AOF persistence
```

### 15.4 Security checklist
```
Проверь перед продакшеном:

[ ] Bot tokens зашифрованы в БД
[ ] initData верифицируется на каждом запросе
[ ] Webhook secrets уникальны для каждого бота
[ ] Rate limiting настроен
[ ] HTTPS везде
[ ] CSP headers для WebApp
[ ] SQL injection защита (Prisma ORM)
[ ] XSS защита (React escaping)
[ ] Валидация всех inputs (zod)
[ ] Аудит лог для критичных действий
[ ] Secrets не в коде (env variables)
[ ] Зависимости обновлены (npm audit)
```

---

## Порядок выполнения промптов

1. Часть 1.1–1.4 — Инфраструктура (без неё ничего не работает)
2. Часть 2.1–2.5 — UI Kit (нужен для всех страниц)
3. Часть 3.1–3.8 — Онбординг (первый user flow)
4. Часть 6.1–6.4 — Боты (параллельно с онбордингом)
5. Часть 4.1–4.11 — Админка (после онбординга)
6. Часть 5.1–5.6 — Публичный лендинг (после админки)
7. Часть 7.1–7.3 — Платежи (можно делать параллельно с 4-5)
8. Часть 8.1–8.3 — Рефералы (после платежей)
9. Часть 9.1–9.3 — Медиа (нужно для редактора)
10. Часть 10.1–10.2 — Аналитика (после основного функционала)
11. Часть 11.1–11.4 — Админка платформы (можно отложить)
12. Часть 12.1–12.3 — Локализация (после основного UI)
13. Часть 13.1–13.3 — Тесты (параллельно с разработкой)
14. Часть 14.1–14.3 — Деплой (в конце)
15. Часть 15.1–15.4 — Hardening (перед продакшеном)

---

Этот документ содержит ~80 детальных промптов. Используй их последовательно, проверяя результат каждого перед следующим. При ошибках — уточняй контекст и повторяй промпт.
