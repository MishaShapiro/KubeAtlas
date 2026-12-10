import type { TopicBody } from '../types'

const dockerBasics: TopicBody = {
  useCases: ['Единый артефакт поставки: один и тот же образ в dev, CI и production.', 'Изоляция зависимостей: разные версии Python/Node на одной машине.', 'Основа Kubernetes: kubelet запускает те же OCI-образы через containerd.'],
  sections: [
    { id: 'concepts', title: 'Образ, контейнер, registry', blocks: [
      { type: 'compare', items: [
        { title: 'Образ (image)', points: ['Неизменяемый набор слоёв + конфиг (CMD, ENV, USER)', 'Идентифицируется digest `sha256:…`', 'Тег — подвижная ссылка на digest'] },
        { title: 'Контейнер', points: ['Запущенный процесс из образа', 'Тонкий writable-слой поверх образа', 'Изолирован namespaces, ограничен cgroups'] },
      ] },
      { type: 'diagram', id: 'docker-layers', caption: 'Слои образа и writable-слой контейнера.' },
      { type: 'p', text: 'Образы соответствуют стандарту **OCI**, поэтому собранный Docker образ запускается в containerd, CRI-O, Podman и Kubernetes. Слои общие: 10 образов на одном базовом слое хранят его один раз.' },
      { type: 'callout', tone: 'warn', text: 'Тег `latest` — просто тег по умолчанию, а не «последняя версия». В production используйте неизменяемые теги (версия или commit SHA), а для максимальной надёжности — digest.' },
    ] },
  ],
  commands: [
    { title: 'Образы', commands: [
      { cmd: 'docker build -t shop/api:1.4.2 .', desc: 'Сборка образа из Dockerfile в текущем каталоге.' },
      { cmd: 'docker image history shop/api:1.4.2', desc: 'Слои и их размеры — чем образ «тяжёлый».' },
      { cmd: 'docker image inspect shop/api:1.4.2 --format "{{.Config.User}} {{.Config.Cmd}}"', desc: 'Пользователь и команда запуска.' },
      { cmd: 'docker tag shop/api:1.4.2 ghcr.io/shop/api:1.4.2 && docker push ghcr.io/shop/api:1.4.2', desc: 'Публикация в registry.' },
      { cmd: 'docker buildx imagetools inspect ghcr.io/shop/api:1.4.2', desc: 'Digest и платформы (multi-arch) образа в registry.' },
    ] },
    { title: 'Контейнеры', commands: [
      { cmd: 'docker run -d --name api -p 8000:8000 -e LOG_LEVEL=debug --memory 512m --cpus 1 shop/api:1.4.2', desc: 'Запуск в фоне с портом, env и лимитами.' },
      { cmd: 'docker ps -a && docker logs -f api', desc: 'Список контейнеров и логи.' },
      { cmd: 'docker exec -it api sh', desc: 'Shell внутри работающего контейнера.' },
      { cmd: 'docker stats --no-stream', desc: 'Потребление ресурсов.' },
      { cmd: 'docker system df && docker system prune -a', desc: 'Сколько места занято и очистка (осторожно: удалит все неиспользуемые образы).' },
    ] },
  ],
  pitfalls: [{ title: 'Контейнер сразу завершается', severity: 'warn', symptom: '`Exited (0)` или `Exited (1)` через секунду после старта.', diagnose: ['docker logs api', 'docker inspect api --format "{{.State.ExitCode}} {{.Config.Cmd}}"'], fix: 'Процесс PID 1 завершился: команда ушла в фон (демон), ошибка конфигурации, неверный CMD/ENTRYPOINT. Контейнер живёт, пока живёт его главный процесс.' }],
  checklist: [
    'Что такое Docker-образ и контейнер? Как они связаны?',
    'Чем контейнер отличается от виртуальной машины?',
    'Что такое слои образа и как работает кэш сборки?',
    'Чем тег отличается от digest? Почему latest — плохая идея?',
    'Как посмотреть логи контейнера и зайти в него?',
    'Как в Docker ограничить ресурсы контейнера?',
  ],
  docs: [{ title: 'Docker docs', url: 'https://docs.docker.com/get-started/docker-overview/' }, { title: 'OCI Image Spec', url: 'https://github.com/opencontainers/image-spec' }],
  related: ['dockerfile', 'docker-compose', 'linux-containers'],
}

const dockerfile: TopicBody = {
  useCases: ['Production-образы размером десятки МБ вместо гигабайта.', 'Быстрые сборки в CI за счёт кэша слоёв.', 'Безопасность: non-root, минимум пакетов — меньше CVE.'],
  sections: [
    { id: 'multistage', title: 'Multi-stage сборка', blocks: [
      { type: 'code', lang: 'dockerfile', title: 'Dockerfile для Go-сервиса', code: `# syntax=docker/dockerfile:1
FROM golang:1.23-alpine AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN --mount=type=cache,target=/go/pkg/mod go mod download
COPY . .
RUN --mount=type=cache,target=/root/.cache/go-build \\
    CGO_ENABLED=0 go build -ldflags="-s -w" -o /out/api ./cmd/api

FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=build /out/api /api
USER nonroot:nonroot
EXPOSE 8000
ENTRYPOINT ["/api"]`, explain: [
        { key: 'AS build', text: 'Стадия сборки с компилятором — в финальный образ не попадёт.' },
        { key: 'COPY go.mod go.sum', text: 'Сначала только файлы зависимостей: слой с download кэшируется, пока они не изменились.' },
        { key: '--mount=type=cache', text: 'BuildKit-кэш модулей и сборки между запусками.' },
        { key: 'distroless', text: 'Минимальный образ без shell и пакетного менеджера — почти нет CVE. Отладка через `kubectl debug`.' },
        { key: 'USER nonroot', text: 'Запуск не от root — совместимо с `runAsNonRoot` в Kubernetes.' },
        { key: 'ENTRYPOINT ["/api"]', text: 'exec-форма: процесс становится PID 1 и получает SIGTERM напрямую.' },
      ] },
      { type: 'code', lang: 'dockerfile', title: 'Python: порядок слоёв', code: `FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
RUN useradd -u 10001 app
USER 10001
CMD ["gunicorn", "-b", "0.0.0.0:8000", "app:app"]` },
    ] },
    { id: 'rules', title: 'Правила хорошего Dockerfile', blocks: [
      { type: 'list', items: ['Редко меняющееся — выше, часто меняющееся (код) — ниже.', '`.dockerignore`: `.git`, `node_modules`, `.env`, тесты — меньше контекст, нет утечек секретов.', 'Закреплять версии базовых образов; обновлять их регулярно (Renovate/Dependabot).', 'Объединять `apt-get update && apt-get install` в один RUN и чистить кэш.', 'Никаких секретов в `ARG`/`ENV`/слоях — использовать `RUN --mount=type=secret`.', 'exec-форма CMD/ENTRYPOINT; при необходимости init-процесс (`tini`) для сигналов и зомби.', 'Слушать `0.0.0.0`, логировать в stdout.'] },
      { type: 'callout', tone: 'danger', text: 'Удаление файла в следующем слое не удаляет его из образа: `COPY id_rsa` + `RUN rm id_rsa` — ключ остаётся в истории слоёв.' },
    ] },
  ],
  commands: [{ title: 'Сборка и проверка', commands: [
    { cmd: 'docker buildx build --platform linux/amd64,linux/arm64 -t ghcr.io/shop/api:1.5.0 --push .', desc: 'Multi-arch сборка и публикация.' },
    { cmd: 'docker build --secret id=npmrc,src=$HOME/.npmrc .', desc: 'Передать секрет в сборку без попадания в слой (`RUN --mount=type=secret,id=npmrc`).' },
    { cmd: 'trivy image --severity HIGH,CRITICAL ghcr.io/shop/api:1.5.0', desc: 'Сканирование уязвимостей.' },
    { cmd: 'dive ghcr.io/shop/api:1.5.0', desc: 'Интерактивный анализ слоёв и «мусора» в образе.' },
    { cmd: 'hadolint Dockerfile', desc: 'Линтер Dockerfile.' },
  ] }],
  pitfalls: [{ title: 'Каждая сборка без кэша', severity: 'warn', symptom: 'Зависимости ставятся заново при любом изменении кода.', diagnose: ['docker build --progress=plain . 2>&1 | grep CACHED'], fix: 'COPY всего проекта стоит до установки зависимостей. Сначала копировать manifest зависимостей, ставить их, потом код; в CI — `--cache-from` из registry.' }],
  checklist: [
    'Какие best practices написания Dockerfile вы знаете?',
    'Что такое multi-stage сборка и зачем она нужна?',
    'Как уменьшить размер образа?',
    'Чем CMD отличается от ENTRYPOINT? А COPY от ADD?',
    'Почему порядок инструкций в Dockerfile важен?',
    'Почему нельзя хранить секреты в образе?',
  ],
  docs: [{ title: 'Dockerfile best practices', url: 'https://docs.docker.com/build/building/best-practices/' }, { title: 'Multi-stage builds', url: 'https://docs.docker.com/build/building/multi-stage/' }],
  related: ['docker-basics', 'ci-pipeline', 'pod-security'],
}

const dockerCompose: TopicBody = {
  useCases: ['Локальное окружение разработчика: приложение + БД + кэш одной командой.', 'Интеграционные тесты в CI.', 'Небольшие сервисы на одном сервере.'],
  sections: [
    { id: 'net', title: 'Сети и тома', blocks: [
      { type: 'table', head: ['Сетевой драйвер', 'Поведение'], rows: [['bridge (user-defined)', 'Изолированная сеть, DNS по имени контейнера — используйте её'], ['bridge (default)', 'Без DNS по именам'], ['host', 'Контейнер в сети хоста, без изоляции портов'], ['none', 'Без сети']] },
      { type: 'compare', items: [{ title: 'Named volume', points: ['Управляется Docker', 'Для данных БД', 'Переживает контейнер'] }, { title: 'Bind mount', points: ['Каталог хоста', 'Для кода при разработке (hot reload)', 'Зависит от прав и путей хоста'] }] },
    ] },
    { id: 'compose', title: 'Docker Compose', blocks: [
      { type: 'code', lang: 'yaml', title: 'compose.yaml', code: `services:
  api:
    build: .
    ports: ["8000:8000"]
    environment:
      DATABASE_URL: postgres://app:app@db:5432/app
      REDIS_URL: redis://cache:6379
    depends_on:
      db:
        condition: service_healthy
    restart: unless-stopped

  db:
    image: postgres:16
    environment:
      POSTGRES_USER: app
      POSTGRES_PASSWORD: app
      POSTGRES_DB: app
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U app"]
      interval: 5s
      retries: 10

  cache:
    image: redis:7-alpine

volumes:
  pgdata:`, explain: [
        { key: 'db:5432', text: 'Сервисы находят друг друга по имени через встроенный DNS сети проекта.' },
        { key: 'condition: service_healthy', text: 'Ждать не просто запуска, а успешного healthcheck БД.' },
        { key: 'pgdata:', text: 'Named volume — данные сохранятся при `docker compose down` (без `-v`).' },
      ] },
      { type: 'callout', tone: 'info', text: 'Compose ≈ мини-Kubernetes на одной машине: services ≈ Deployment+Service, volumes ≈ PVC, healthcheck ≈ probes. Удобная ступень перед кластером.' },
    ] },
  ],
  commands: [{ title: 'Команды', commands: [
    { cmd: 'docker compose up -d --build', desc: 'Собрать и запустить всё в фоне.' },
    { cmd: 'docker compose ps && docker compose logs -f api', desc: 'Статус сервисов и логи.' },
    { cmd: 'docker compose exec db psql -U app', desc: 'Команда внутри сервиса.' },
    { cmd: 'docker compose down -v', desc: 'Остановить и удалить вместе с томами (данные пропадут!).' },
    { cmd: 'docker network inspect <project>_default', desc: 'Кто подключён к сети и с какими IP.' },
  ] }],
  pitfalls: [{ title: 'connection refused к localhost', severity: 'warn', symptom: 'Приложение в контейнере не может подключиться к `localhost:5432`.', diagnose: ['docker compose exec api getent hosts db'], fix: 'localhost внутри контейнера — это сам контейнер. Используйте имя сервиса (`db`).' }],
  checklist: [
    'Чем Docker отличается от docker-compose?',
    'Как пробросить порт 80 контейнера на порт 8081 хоста?',
    'Чем volume отличается от bind mount?',
    'Какие сетевые режимы Docker вы знаете?',
    'Как сделать, чтобы сервис дождался готовности базы в Compose?',
  ],
  docs: [{ title: 'Docker Compose', url: 'https://docs.docker.com/compose/' }, { title: 'Docker networking', url: 'https://docs.docker.com/engine/network/' }],
  related: ['docker-basics', 'dockerfile', 'service'],
}

const bundle: Record<string, TopicBody> = { 'docker-basics': dockerBasics, dockerfile, 'docker-compose': dockerCompose }
export default bundle
