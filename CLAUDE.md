# KubeAtlas — интерактивный тренажёр по Kubernetes и DevOps

Сайт для изучения Kubernetes и DevOps на уровне **Middle DevOps Engineer**. Пользователь кликает на модули
(компоненты кластера, Docker, CI/CD), получает теорию, YAML, команды с объяснениями, типичные ошибки,
проходит roadmap, смотрит пошаговые симуляции запросов (`kubectl apply`, путь HTTP-запроса, rolling update…)
и тренируется в **тренажёре собеседований** (`/interview`: вопрос → скрытый ответ → самооценка «Знаю/Повторить»).

Разделы сгруппированы по трём частям DevOps + Kubernetes: **Kubernetes**, **Инфраструктура** (Linux, сети, облака,
Docker, IaC), **Процессы** (Git, CI/CD, GitOps, DevSecOps), **Мониторинг** (Prometheus/Grafana, observability,
инциденты). Порядок групп — `GROUP_ORDER` в `sections.ts`.

Источник содержания — переписка с ChatGPT в `_source/Создать схему Kubernetes*.html` (4 файла, папка в .gitignore; формат подробного
разбора темы взят из разбора Pod в 4-м файле). Вопросы тренажёра — из `Вопросы_технического_собеседования.xlsx`
в корне (только вопросы; ответы написаны в атласе). Таблица в git не попадает (`*.xlsx` в .gitignore). Референс интерактива — https://protocol-explorer-alpha.vercel.app/
(сцена с узлами и «летящими» пакетами, Play/Pause/шаги/скорость, вид «схема / sequence», инспектор пакета).

## Команды

```bash
npm install        # зависимости
npm run dev        # dev-сервер Vite (http://localhost:5173)
npm run build      # tsc -b + vite build → dist/
npm run typecheck  # только проверка типов
npm run validate   # ссылочная целостность контента (id тем, связи карты, roadmap, акторы сценариев)
npm run check      # typecheck + validate — запускать перед каждым коммитом
npm run preview    # просмотр production-сборки
```

## Стек и принципы

- **React 19.3 + TypeScript + Vite**. Без UI-библиотек и CSS-фреймворков: свои компоненты, CSS-переменные.
- **Тёмная тема по умолчанию**, переключатель light/dark, выбор хранится в `localStorage`.
- **Никаких тяжёлых зависимостей**: подсветка кода — свой мини-токенайзер (`src/components/code/highlight.ts`),
  роутер — свой hash-роутер (`src/app/router.tsx`), иконки — inline SVG.
- **Контент = данные**. Компоненты не содержат текстов тем; всё лежит в `src/content/` в типизированном виде.
  Новый материал добавляется без правки компонентов.
- Язык интерфейса и контента — русский. Термины, команды, имена объектов — в оригинале (`translate="no"`).

## Структура

```
src/
  app/            App.tsx, router.tsx (hash-роутер + ViewTransition), theme.ts, progress.ts (localStorage-стор)
  components/     ui/ (Button, Badge, Tabs, Card…), code/ (CodeBlock, highlight), layout/ (Shell, Sidebar, Topbar),
                  palette/ (поиск Ctrl+K), blocks/ (рендер блоков контента)
  features/
    home/         главная
    cluster-map/  интерактивная карта кластера (фильтры, связи, панель деталей → переход к теме)
    topic/        страница темы (оглавление, YAML, команды, проблемы, чек-лист, лабораторная)
    simulator/    симулятор запросов (сцена, sequence-диаграмма, инспектор, контролы, хоткеи)
    roadmap/      roadmap с прогрессом
    interview/    тренажёр собеседований (список / карточки, фильтры в URL, хоткеи Space ←/→ 1/2)
    diagrams/     SVG-иллюстрации, на которые ссылаются блоки контента
  content/
    types.ts      схема контента (Topic, Block, Flow, RoadmapStage…)
    sections.ts   разделы (Kubernetes / Docker / Linux / CI-CD …)
    meta.ts       лёгкий индекс тем (id, title, section, summary, tags) — для поиска, карты, roadmap
    topics/*.ts   тела тем по разделам — грузятся динамически (code splitting)
    flows/*.ts    сценарии симулятора
    flowsMeta.ts  лёгкий индекс сценариев (для поиска и главной)
    roadmap.ts    этапы обучения
    interview/    вопросы тренажёра: junior.ts, middle.ts, senior.ts + index.ts (уровни, категории) — грузятся только со страницей
    clusterMap.ts элементы карты кластера и связи
    validate.ts   проверка ссылочной целостности контента
  styles/         tokens.css (цвета/отступы/тема), base.css, view-transitions.css, по файлу на фичу
```

## Модель контента (кратко)

- `TopicMeta` — индекс: `id`, `title`, `section`, `level`, `summary`, `tags`.
- `TopicBody` — `sections: { id, title, blocks: Block[] }[]`, `commands`, `pitfalls`, `checklist`, `lab`, `docs`, `related`.
- `Block` — размеченное объединение: `p | list | callout | code | table | steps | diagram | compare`.
  `code` может иметь `explain: { line|key, text }[]` — построчный разбор YAML/команд.
- `InterviewQuestion` — `id` (`j-12`/`m-40`/`s-7`, ключ прогресса — не менять), `cat`, `q`, `a: string[]` (абзацы; `- ` — пункт
  списка), опционально `code` и `topic` (ссылка на тему атласа, проверяется `validate`).
- `checklist` темы — это **вопросы с собеседования** (общие, «как реально спрашивают»), а не узкотехнические пункты.
- `Flow` — `actors` (узлы сцены с координатами) + `steps` (`from`, `to`, `kind`, `title`, `text`, `payload`, `fields`).

**Чтобы добавить тему:** запись в `meta.ts` → тело в `content/topics/...` (бандл раздела, см. `Section.bundle`) →
(опционально) `clusterMap.ts`, `roadmap.ts`, `related` у соседних тем. Затем `npm run validate` — он найдёт битые id
(та же проверка выводится в консоль браузера в dev-режиме).

**Чтобы добавить сценарий симулятора:** объект `Flow` в `content/flows/*.ts` → регистрация в `flows/index.ts` →
запись в `flowsMeta.ts`. Координаты акторов — сцена 1000×560, блок 176×70.

---

# Процесс разработки: 3 этапа

Каждая крупная фича (новый модуль, новый тип интерактива) проходит все три этапа. Скиллы лежат в
`.agents/skills/` — перед этапом прочитай нужный `SKILL.md` и релевантные файлы `rules/` / `references/`.

| Скилл | Где применяется |
|---|---|
| `vercel-composition-patterns` | Этап 1 (API компонентов), Этап 3 (ревью архитектуры) |
| `vercel-react-best-practices` | Этап 2 (код), Этап 3 (ревью производительности) |
| `vercel-react-view-transitions` | Этап 1 (карта навигации), Этап 2 (анимации переходов) |
| `web-design-guidelines` | Этап 2 (вёрстка), Этап 3 (UI/a11y-аудит) |
| `vercel-react-native-skills` | **Не используется** — проект веб-only |

## Этап 1. Проработка архитектуры

Цель — до кода зафиксировать данные, компоненты и навигацию.

1. **Модель данных.** Сначала `src/content/types.ts`: какие сущности, какие блоки, как связаны id.
   Контент должен описываться данными, а не JSX.
2. **API компонентов** (`vercel-composition-patterns`):
   - `architecture-avoid-boolean-props` — вместо `<Panel isCompact isDark withHeader>` делать явные варианты
     (`patterns-explicit-variants`) или композицию;
   - `architecture-compound-components` — сложные виджеты (симулятор, карта) собирать как
     `Simulator.Stage / Simulator.Controls / Simulator.Inspector` вокруг общего контекста;
   - `state-context-interface` + `state-decouple-implementation` — контекст отдаёт `{ state, actions, meta }`,
     только провайдер знает, как хранится состояние;
   - `state-lift-state` — состояние, нужное соседям (выбранный шаг, выбранный элемент карты), поднимать в провайдер;
   - `patterns-children-over-render-props`, `react19-no-forwardref` (React 19: `ref` — обычный проп, `use()` вместо `useContext`).
3. **Навигация и анимации** (`vercel-react-view-transitions`, `references/implementation.md`, шаг 1 «Audit»):
   составить карту переходов и выбрать паттерн для каждого:

   | Откуда | Куда | Тип | Паттерн |
   |---|---|---|---|
   | Главная / карта / roadmap | Тема | вглубь | `nav-forward` / `nav-back` слайд |
   | Тема | Соседняя тема (пред./след.) | упорядоченно | направленный слайд |
   | Раздел ↔ раздел, вкладки | — | латерально | кроссфейд / `default="none"` |
   | Шаг симулятора | шаг | состояние | `update`, без слайда |
   | Загрузка тела темы (Suspense) | — | reveal | `slide-up` |

   Постоянные элементы (сайдбар, топбар) изолировать через `viewTransitionName`.
4. **Производительность заранее** (`vercel-react-best-practices`): страницы и тела тем — динамический импорт
   (`bundle-dynamic-imports`, `bundle-conditional`), прямые импорты без barrel-файлов (`bundle-barrel-imports`),
   версионированная схема `localStorage` (`client-localstorage-schema`).
5. **Результат этапа:** обновлённые разделы «Структура» и «Модель контента» в этом файле + типы в `types.ts`.

## Этап 2. Написание кода

1. **Порядок:** типы → токены/базовые стили → layout (Shell, тема) → роутер → общие UI-компоненты →
   фичи (карта, тема, симулятор, roadmap) → контент.
2. **React** (`vercel-react-best-practices`):
   - `rerender-no-inline-components` — не объявлять компоненты внутри компонентов;
   - `rerender-derived-state-no-effect` — производное состояние считать в рендере, не в `useEffect`;
   - `rerender-functional-setstate`, `rerender-lazy-state-init`, `rerender-move-effect-to-event`;
   - `rendering-hoist-jsx` — статичный JSX/константы выносить из компонента;
   - `rendering-conditional-render` — тернарник вместо `&&` с числами;
   - `js-index-maps` / `js-set-map-lookups` — поиск тем по id через `Map`, а не `find` в циклах;
   - `client-event-listeners` — глобальные хоткеи (Ctrl+K, ←/→/Space в симуляторе) — один слушатель на фичу;
   - `rendering-animate-svg-wrapper` — анимировать `<g>`-обёртку, а не сам SVG-элемент.
3. **View Transitions** (`vercel-react-view-transitions`): React 19.3 `ViewTransition` + `addTransitionType`
   внутри `startTransition` в `navigate()`. Обязательно: `default="none"`, пары `enter`/`exit`,
   рецепты из `references/css-recipes.md`, блок `prefers-reduced-motion`.
4. **UI** (`web-design-guidelines`, `references/web-interface-guidelines.md`):
   - `<button>` для действий, `<a href>` для навигации, `aria-label` на иконках-кнопках;
   - видимый `:focus-visible`, никаких `outline: none` без замены;
   - анимации только `transform`/`opacity`, никакого `transition: all`, уважать `prefers-reduced-motion`,
     автопроигрывание симулятора — с паузой;
   - `color-scheme: dark`, `<meta name="theme-color">`, `…` вместо `...`, `tabular-nums` для счётчиков;
   - состояние в URL (тема, раздел, шаг симулятора), `aria-live` для «Скопировано».
5. **Контент** (уровень Middle): каждая тема Kubernetes содержит минимум — что это и зачем, как работает внутри,
   где используется, YAML с построчным разбором, команды с пояснениями, типичные проблемы
   (симптом → диагностика → решение), чек-лист. Факты сверять с kubernetes.io; версии API — актуальные (`apps/v1`,
   `autoscaling/v2`, `networking.k8s.io/v1`, `policy/v1`).
6. **Определение готовности:** `npm run build` без ошибок и предупреждений TypeScript, страница открывается,
   нет ошибок в консоли.

## Этап 3. Ревью

Проходить по чек-листу после каждой фичи; найденное — исправить, а не только записать.

1. **Сборка и типы:** `npm run typecheck`, `npm run build`. Проверить размер чанков (тела тем вынесены отдельно).
2. **UI/доступность** — скилл `web-design-guidelines`: прогнать файлы `src/**/*.tsx` и `src/styles/*.css`
   по правилам из `references/web-interface-guidelines.md`, вывод в формате `file:line — проблема`.
3. **Производительность React** — `vercel-react-best-practices`: лишние ре-рендеры (контекст симулятора
   не должен перерисовывать весь сайт на каждом тике), эффекты, которые можно заменить событиями, тяжёлые импорты.
4. **Архитектура компонентов** — `vercel-composition-patterns`: boolean-пропсы, протекающая реализация стейта,
   дублирование вместо композиции.
5. **Анимации** — `vercel-react-view-transitions` (`references/troubleshooting.md`): пройти каждую строку
   карты переходов из этапа 1 — анимация срабатывает, сайдбар не «уезжает», reduced-motion отключает движение.
6. **Контент:** технические факты, команды запускаются как написано, YAML валиден, нет устаревших API
   (`extensions/v1beta1`, `PodSecurityPolicy` как действующий механизм и т.п.).
7. Для изменений в git — встроенный `/code-review` по диффу.

---

## Соглашения

- Файлы компонентов — `PascalCase.tsx`, остальное — `camelCase.ts`. Один экспортируемый компонент на файл.
- Стили: CSS-переменные из `tokens.css`; классы с префиксом фичи (`sim-`, `map-`, `topic-`, `rm-`).
- Цвета разделов — токены `--sec-<section>`; использовать их, а не хардкод.
- Прогресс пользователя (изученные темы, чек-листы, roadmap) — только через `src/app/progress.ts`.
- Не удалять исходные `_source/Создать схему Kubernetes*.html` — это источник контента; в git они не попадают.
- Деплой — GitHub Pages через Actions (`.github/workflows/deploy.yml`), гайд в `DEPLOY.md`. Не менять `base: './'`
  и hash-роутинг без нужды: на них держится работа в подпапке `/<repo>/`.

## Выводы ревью (не повторять)

- **Ref родителя ещё `null` в layout-эффекте ребёнка.** Ребёнку, которому нужен DOM-контейнер, брать его через свой
  ref (`svgRef.current.parentElement`), а не через ref родителя (см. `MapLinks`).
- **Одноколоночные гриды — `minmax(0, 1fr)`, не `1fr`.** Иначе `<pre>` с длинной строкой растягивает трек и ломает
  мобильную вёрстку. Проверять на 390px с эмуляцией устройства (headless Chrome без неё не уже ~500px).
- **Глобальные keydown-обработчики:** `e.target` может быть `window`/`document` — проверять `instanceof Element`.
- **Шаги/счётчики — функциональный `setState`.** Несколько событий до перерендера иначе теряются.
- **Значения из URL валидировать** (`parseSectionId`), а не кастовать через `as`.
- Синхронизация состояния с URL — `replaceQuery` в эффекте/обработчике; навигация — только `navigate()` / `<Link>`,
  чтобы `<ViewTransition>` получил тип перехода.
