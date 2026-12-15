# Nuxt Finance

Полнофункциональное full-stack веб-приложение для учёта личных финансов, контроля доходов и расходов, управления счетами и визуального анализа трат по категориям.

## Возможности

* **Авторизация и безопасность:** регистрация, вход и выход из системы с защитой роутов через middleware и серверные сессии.
* **Управление счетами:** создание нескольких счетов (карты, наличные) с автоматическим пересчётом баланса при добавлении или удалении операций.
* **Категории с цветовой кодировкой:** создание пользовательских категорий для доходов и расходов с выбором цвета.
* **Учёт транзакций:** быстрое добавление доходов и расходов с валидацией данных на клиенте и сервере (Zod) и историей операций.
* **Финансовый дашборд:** сводные KPI-карточки (общий баланс, доходы, расходы и чистый остаток за текущий месяц) и разбивка расходов по категориям.

## Технологический стек

* **Frontend & Full-stack Framework:** Nuxt 3, Vue 3 (Composition API), TypeScript
* **State Management:** Pinia
* **Styling:** Tailwind CSS
* **Backend & API:** Nitro Server Routes (`server/api`), Zod (валидация запросов)
* **Database & ORM:** PostgreSQL, Prisma ORM

## Структура проекта

```text
├── prisma/
│   └── schema.prisma       # Схема БД (User, Account, Category, Transaction)
├── server/
│   ├── api/                # REST API эндпоинты (auth, accounts, categories, transactions)
│   └── utils/              # Инициализация Prisma Client и серверные хелперы
├── stores/                 # Pinia store для управления состоянием дашборда
├── middleware/             # Защита приватных страниц (auth)
└── pages/                  # Страницы приложения (index, login, register)
```

## Локальный запуск

1. **Клонируйте репозиторий и установите зависимости:**
   ```bash
   git clone <url-вашего-репозитория>
   cd nuxt-finance
   npm install
   ```

2. **Настройте переменные окружения:**
   Создайте файл `.env` в корне проекта по примеру `.env.example`:
   ```env
   DATABASE_URL="postgresql://user:password@localhost:5432/nuxt_finance"
   NUXT_SESSION_PASSWORD="your-super-secret-session-password-min-32-chars"
   ```

3. **Примените миграции и сгенерируйте Prisma Client:**
   ```bash
   npx prisma generate
   npx prisma migrate dev
   ```

4. **Запустите сервер разработки:**
   ```bash
   npm run dev
   ```
   Приложение будет доступно по адресу `http://localhost:3000`.
