# AGENTS.md

Сервис «Запись на звонок»: владелец публикует типы встреч, гость бронирует свободный слот. Сценарий и ограничения описаны в `README.md`.

## Устройство

- `api/` — контракт API в TypeSpec (`main.tsp`) и сгенерированная из него OpenAPI (`openapi/`).
- `backend/` — API на Fastify и TypeScript. Приложение собирается в `src/app.ts`, правила времени и занятости в `src/domain/`, хранилище в памяти в `src/store.ts`, запуск сервера в `src/server.ts`, тесты в `test/`. Собранный сервер отдаёт и `frontend/dist`.
- `frontend/` — интерфейс на React, Vite и Mantine. Страницы в `src/pages/`, тесты лежат рядом с кодом (`*.test.tsx`). Запросы на `/api` в режиме разработки проксируются на бекенд.
- `frontend/src/api/generated/` — клиентский SDK, сгенерированный из OpenAPI.
- `e2e/` — браузерный сценарий Playwright. Он сам собирает приложение и запускает настоящий сервер, ответы API не подменяются. Нужен установленный Google Chrome.
- `Dockerfile` — один образ: сборка бекенда и фронтенда, запуск одним контейнером на порту из `PORT`.
- `render.yaml` и `.mcp.json` — деплой на Render и подключение его MCP-сервера. Ключ берётся из переменной окружения `RENDER_API_KEY`, в репозиторий секреты не попадают.
- Корень — npm workspaces, версии инструментов и задачи в `mise.toml`.
- `.github/workflows/claude.yml` — агент Claude Code в GitHub Actions, отвечает на команды `/oc` и `/claude`. `.github/workflows/claude-triage.yml` — автотриаж новых обращений. `.github/workflows/claude-review.yml` — независимое авторевью PR по критериям из `REVIEW.md`. `.github/workflows/pr-browser-check.yml` — браузерная проверка версии PR. `.github/workflows/claude-audit.yml` — аудит опубликованного приложения по расписанию, сводку отчёта готовит `scripts/audit-summary.mjs`. Описание в разделе «Агенты в GitHub» файла `README.md`.

## Команды

- `mise run install` — установить зависимости.
- `mise run dev:backend` — бекенд на http://localhost:3000.
- `mise run dev:frontend` — фронтенд на http://localhost:5173.
- `mise run generate` — сгенерировать OpenAPI из TypeSpec и клиентский SDK из OpenAPI.
- `mise run lint` — линтер.
- `mise run typecheck` — проверка типов.
- `mise run test` — модульные, API- и компонентные тесты.
- `mise run test:e2e` — браузерный сценарий с настоящим сервером.
- `mise run check` — все проверки разом: генерация без расхождений, линтер, типы, тесты, браузерный сценарий. Эту же команду запускает GitHub Actions.

Без mise те же задачи доступны как `npm run <имя>` из корня.

## Правила

- Перед коммитом `mise run check` должен проходить.
- Сообщения коммитов по Conventional Commits: `feat:`, `fix:`, `docs:`, `chore:`, `test:`, `refactor:`, `ci:`.
- Коммит реализации ссылается на тикет, который он закрывает: `feat: запись на свободный слот (#15)`.
- Pull request заполняет все разделы `.github/pull_request_template.md`: связанные задачи, проверки, риск, откат. Критерии ревью лежат в `REVIEW.md`.
- Версию в `package.json`, `.release-please-manifest.json` и `CHANGELOG.md` ведёт release-please по Conventional Commits. Руками их не править.
- Design First: сначала правка `api/main.tsp`, затем `mise run generate`, затем код сервера и интерфейса.
- `api/openapi/` и `frontend/src/api/generated/` генерируются. Руками их не править.
- Интерфейс обращается к API только через сгенерированный SDK, без своих вызовов `fetch`.
- Сервер пишется по контракту вручную. API-тесты сверяют ответы со схемами OpenAPI через `backend/test/contract.ts`.
- Не менять `.github/workflows/hexlet-check.yml`: это проверка Хекслета. Остальные воркфлоу меняет человек, агент в Actions их не правит.
- Все пути API начинаются с `/api`.
- Правила записи проверяет сервер. Интерфейс только показывает результат.
- Текущее время в сервер приходит параметром `now`, тесты не зависят от системных часов.
- Термины в коде, тестах и интерфейсе берутся из `GLOSSARY.md`. Принятые решения лежат в `docs/adr/`.

## Agent skills

Скиллы набора mattpocock/skills лежат в `.claude/skills/`. Агент в GitHub Actions берёт их оттуда же.

### Issue tracker

Задачи, спецификации и тикеты ведутся в GitHub Issues этого репозитория через `gh`. См. `docs/agents/issue-tracker.md`.

### Triage labels

Пять стандартных меток: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. См. `docs/agents/triage-labels.md`.

### Domain docs

Один контекст: словарь в `GLOSSARY.md`, решения в `docs/adr/`. См. `docs/agents/domain.md`.
