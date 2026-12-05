# Инструкция для агентов — E-Poligon / E-TERGOV LAB

Сначала `Project_Rules.md` и `HANDOVER.md` — они главнее этого файла.

## Основные правила
- Текст интерфейса — узбекский (латиница); правовая база — действующие JPK/JK (lex.uz). Обучающийся — «talaba».
- Не удалять работающие этапы, учебные дела, доказательства и данные пользователей без согласия владельца.
- API-ключи только на сервере (`server/`), никогда в `src/` или git.
- Каждый AI-вызов обязан работать без ключа через локальный запасной вариант (`useFallback`).
- Новый API-маршрут добавляется в два места: `server.ts` и `netlify/functions/api.mts`.
- Не пушить в GitHub без прямой просьбы.

## Структура
- Маршрут: `src/components/route/` — `RouteView.tsx` (этапы через `lazy`), состояние `routeStore.ts` (`ROUTE_STAGES`, `READY_STAGES`).
- Бланки: `BlankField.tsx` (`BlankLine/BlankArea`), `blankCss.ts`. Общий движок документов `docEngine.ts` (`runDocChecks`, `initials`, `useA4Zoom`) и `DocFailures.tsx` — новые проверки и редакторы строить на них; этап 6 — спецификации документов `stage6Docs.ts` + `Stage6Sheet.tsx`.
- Запуск на Windows: `E-POLIGON.bat` (меню), скрипты в `scripts/win/`.
- Хранение прогресса: только через `src/storage/storage.ts` (ключи на пользователя `userKey(uid, name)`, конверт с версией). Напрямую `localStorage` для прогресса не трогать; новые данные — через `saveData/readEnvelope`.
- Голос: `server/voice.ts` (ElevenLabs) и `src/components/voice/`.

## Skills (`.claude/skills/`) — включать по задаче, по одному-два, не все сразу
| Задача | Skill |
|---|---|
| Новая фича / этап, неясные требования | `brainstorming` → `writing-plans` → `executing-plans` |
| Большой план из независимых частей | `subagent-driven-development`, `dispatching-parallel-agents` (только если владелец согласен на расход) |
| Баг, странное поведение | `systematic-debugging` |
| Перед «готово» | `verification-before-completion` (tsc + build + smoke + ручная проверка в браузере) |
| Код-ревью | `requesting-code-review` / `receiving-code-review` |
| Новый экран или переделка внешнего вида | `impeccable` (shape/craft/polish/audit) — основной дизайн-skill; `frontend-design` — только как короткая эстетическая опора |
| Палитра, шрифты, стиль, UX-правила, доступность | `ui-ux-pro-max` (офлайн-поиск: `python .claude/skills/ui-ux-pro-max/scripts/search.py "<запрос>" --domain <...>`) |
| Анимации, микровзаимодействия, «ощущение» компонента | `emil-design-eng`; жесты, пружины, iOS-поведение — `apple-design` |
| Производительность React, бандл, ре-рендеры | `vercel-react-best-practices` |
| Архитектура компонентов (props, композиция) | `vercel-composition-patterns` |
| Аудит UI на доступность и веб-правила | `web-design-guidelines` |
| Проверка в браузере через Playwright | `webapp-testing` (сервер: `npm run dev`, порт 3000) |

Порядок для UI-задачи: план (brainstorming, если задача большая) → `impeccable` + `ui-ux-pro-max` → `emil-design-eng` для движения → `vercel-react-best-practices` для кода → `verification-before-completion`.
Для мелкой правки skills не загружать.

## Дизайн-система
Токены в `src/index.css` (`bg-ds-*`, `text-ds-*`), светлая тема по умолчанию + тёмная, иконки только `lucide-react`, анимации — `motion`. Шрифт не мельче 12 px (`text-xs`), мелкие подписи — `text-[13px]`; исключение — счётчики внутри маленьких значков. Цвета — только токены (тёмные панели: `data-theme="dark"` + `bg-ds-bg`). Новые цвета/шрифты не вводить без согласия.

## Проверка
```bash
npm run check   # tsc + build + smoke-test
npm run dev     # http://localhost:3000
```
После изменений: типы, сборка, smoke-test и ручной проход затронутого этапа в браузере.
