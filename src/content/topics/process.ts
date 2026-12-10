import type { TopicBody } from '../types'

/* ───────────────────────── Git ───────────────────────── */

const git: TopicBody = {
  useCases: [
    'Вся работа команды: код приложений, Helm-чарты, Terraform, манифесты GitOps.',
    'Merge request с review и обязательным зелёным пайплайном перед слиянием.',
    'Откат неудачного изменения через `git revert` — в GitOps это и есть откат production.',
  ],
  sections: [
    { id: 'model', title: 'Как устроен Git', blocks: [
      { type: 'list', items: [
        '**Коммит** — снимок всех файлов + автор, сообщение и ссылка на родителя. Идентифицируется SHA-хешем.',
        '**Ветка** — просто подвижный указатель на коммит. `HEAD` — где вы сейчас.',
        'Три зоны: рабочая директория → **staging** (`git add`) → репозиторий (`git commit`).',
        '**Remote** (`origin`) — удалённая копия. Git распределённый: у каждого полная история.',
      ] },
      { type: 'compare', items: [
        { title: 'git fetch', points: ['Скачивает новые коммиты в `origin/main`', 'Ваши ветки и файлы не трогает', 'Безопасно делать всегда'] },
        { title: 'git pull', points: ['`fetch` + `merge` (или `rebase` с `--rebase`)', 'Сразу меняет текущую ветку', 'Может привести к конфликту'] },
      ] },
    ] },
    { id: 'merge-rebase', title: 'Merge, rebase, cherry-pick', blocks: [
      { type: 'code', lang: 'text', title: 'Merge vs rebase', code: `исходно:        A───B───C  main
                     \\
                      D───E  feature

git merge feature   A───B───C───────M  main      ← merge-коммит, история как была
(на main)                \\         /
                          D───E───┘

git rebase main     A───B───C───D'───E'  feature ← коммиты пересозданы поверх main,
(на feature)                                       линейная история, новые SHA` },
      { type: 'list', items: [
        '**merge** сохраняет историю как есть и добавляет merge-коммит. Безопасен для общих веток.',
        '**rebase** переписывает коммиты поверх другой ветки — история линейная, но SHA меняются. **Не делать rebase опубликованных веток**, с которыми работают другие (или только с `push --force-with-lease`, договорившись).',
        '**squash merge** — вся ветка превращается в один коммит в main.',
        '**cherry-pick** — перенести конкретный коммит в другую ветку (хотфикс из main в release).',
        '**revert** — новый коммит, отменяющий старый; история не переписывается. **reset** — передвинуть ветку назад (переписывает историю).',
      ] },
    ] },
    { id: 'conflicts', title: 'Конфликты', blocks: [
      { type: 'p', text: 'Конфликт возникает, когда две ветки изменили одни и те же строки. Git останавливает merge/rebase и размечает файл:' },
      { type: 'code', lang: 'text', code: `<<<<<<< HEAD
replicas: 3
=======
replicas: 5
>>>>>>> feature/scale` },
      { type: 'steps', items: [
        { title: 'Найти', text: '`git status` покажет файлы с конфликтом.' },
        { title: 'Решить', text: 'Отредактировать файл (или IDE), оставить правильный вариант, убрать маркеры.' },
        { title: 'Отметить', text: '`git add <file>`.' },
        { title: 'Продолжить', text: '`git commit` (merge) или `git rebase --continue`. Передумали — `git merge --abort` / `git rebase --abort`.' },
      ] },
    ] },
    { id: 'flow', title: 'Стратегии ветвления и версии', blocks: [
      { type: 'compare', items: [
        { title: 'GitFlow', points: ['Ветки main, develop, feature/*, release/*, hotfix/*', 'Подходит для релизов по расписанию, коробочных продуктов', 'Тяжеловесен для непрерывной доставки'] },
        { title: 'GitHub Flow / Trunk-based', points: ['Короткие feature-ветки от main, быстрый merge', 'main всегда готова к деплою', 'Незаконченные фичи прячут за feature flags'] },
      ] },
      { type: 'p', text: '**SemVer** — `MAJOR.MINOR.PATCH`: MAJOR ломает совместимость, MINOR добавляет функциональность, PATCH исправляет ошибки (`2.4.1`). **CalVer** — версия по дате (`2026.12.0`, Ubuntu `24.04`). Версии фиксируют **тегами** (`git tag v2.4.1`).' },
    ] },
  ],
  commands: [{ title: 'Команды на каждый день', commands: [
    { cmd: 'git switch -c feature/hpa', desc: 'Создать ветку и перейти в неё.' },
    { cmd: 'git log --oneline --graph --all -20', desc: 'История веток в виде графа.' },
    { cmd: 'git fetch && git rebase origin/main', desc: 'Подтянуть свежий main под свою ветку.' },
    { cmd: 'git push --force-with-lease', desc: 'Безопасный force push после rebase: не затрёт чужие коммиты.' },
    { cmd: 'git cherry-pick 3f2a91c', desc: 'Перенести коммит в текущую ветку.' },
    { cmd: 'git revert 3f2a91c', desc: 'Отменить коммит новым коммитом.' },
    { cmd: 'git stash && git stash pop', desc: 'Временно убрать незакоммиченные изменения.' },
    { cmd: 'git reflog', desc: 'Журнал перемещений HEAD — спасает «потерянные» коммиты после reset.' },
  ] }],
  pitfalls: [
    { title: 'Секрет попал в коммит', severity: 'critical', symptom: 'Пароль или токен закоммичен и запушен.', diagnose: ['gitleaks detect --source . --log-opts="--all"'], fix: 'В первую очередь **отозвать и перевыпустить секрет** — удаление из истории его уже не спасёт. Потом при необходимости вычистить историю (`git filter-repo`) и включить pre-commit/CI-сканирование.' },
    { title: 'Force push в общую ветку', severity: 'warn', symptom: 'Коллеги потеряли коммиты, у них расходится история.', diagnose: ['git reflog', 'git log origin/main'], fix: 'Защитить main (protected branch: только merge request, без force push). Восстановить потерянное через reflog у того, у кого коммиты остались.' },
  ],
  checklist: [
    'Чем git merge отличается от git rebase? Когда что использовать?',
    'Как решить merge conflict?',
    'Чем git fetch отличается от git pull?',
    'Что такое cherry-pick? А чем revert отличается от reset?',
    'Что такое GitFlow? Какие ещё стратегии ветвления вы знаете?',
    'Чем отличаются SemVer и CalVer?',
    'Что делать, если в репозиторий закоммитили пароль?',
  ],
  docs: [
    { title: 'Pro Git (на русском)', url: 'https://git-scm.com/book/ru/v2' },
    { title: 'Semantic Versioning', url: 'https://semver.org/lang/ru/' },
  ],
  related: ['gitlab-ci', 'gitops', 'ci-pipeline'],
}

/* ───────────────────────── DevSecOps ───────────────────────── */

const trivy: TopicBody = {
  useCases: [
    'Не пускать в production образы с критичными уязвимостями (security gate в CI).',
    'Находить ошибки конфигурации в Dockerfile, Kubernetes-манифестах и Terraform до деплоя.',
    'Регулярно пересканировать уже работающие образы — новые CVE появляются каждый день.',
  ],
  sections: [
    { id: 'shift-left', title: 'Shift-left security', blocks: [
      { type: 'p', text: 'Идея DevSecOps — проверять безопасность **как можно раньше** и автоматически, прямо в пайплайне, а не отдельным аудитом перед релизом. Чем раньше найдена проблема, тем дешевле её исправить.' },
      { type: 'table', head: ['Тип проверки', 'Что ищет', 'Инструменты'], rows: [
        ['**SAST**', 'Уязвимости в исходном коде (SQL-инъекции, небезопасные функции)', 'Semgrep, SonarQube, CodeQL'],
        ['**SCA**', 'Уязвимые версии зависимостей (CVE в библиотеках)', 'Trivy, Dependabot, Renovate, Snyk'],
        ['**Сканирование образов**', 'CVE в пакетах ОС и приложения внутри образа', 'Trivy, Grype'],
        ['**IaC / misconfig**', 'Privileged-контейнеры, открытые security groups, root', 'Trivy, Checkov, kube-linter'],
        ['**Секреты**', 'Пароли и токены в коде и истории', 'gitleaks, Trivy'],
        ['**DAST**', 'Атакует работающее приложение снаружи', 'OWASP ZAP'],
      ] },
      { type: 'callout', tone: 'info', text: '**CVE** — идентификатор публично известной уязвимости (`CVE-2024-3094`). Её опасность оценивают по шкале **CVSS**: LOW, MEDIUM, HIGH, CRITICAL.' },
    ] },
    { id: 'trivy', title: 'Trivy', blocks: [
      { type: 'p', text: '**Trivy** (Aqua Security) — один бинарник, который сканирует образы, файловую систему, Git-репозитории, IaC и кластер Kubernetes. Базу уязвимостей скачивает сам.' },
      { type: 'code', lang: 'yaml', title: '.gitlab-ci.yml — security gate', code: `container_scan:
  stage: scan
  image:
    name: aquasec/trivy:latest
    entrypoint: [""]
  variables:
    TRIVY_CACHE_DIR: .trivycache/
  script:
    - trivy image --exit-code 0 --format template --template "@contrib/gitlab.tpl" -o gl-container-scanning-report.json $IMAGE
    - trivy image --exit-code 1 --severity CRITICAL --ignore-unfixed $IMAGE
  cache:
    paths: [.trivycache/]
  artifacts:
    reports:
      container_scanning: gl-container-scanning-report.json`, explain: [
        { key: 'entrypoint: [""]', text: 'У образа trivy свой entrypoint — сбрасываем, чтобы GitLab выполнил `script`.' },
        { key: '--exit-code 0', text: 'Первый прогон — только отчёт для вкладки Security в merge request.' },
        { key: '--exit-code 1 --severity CRITICAL', text: 'Второй прогон — gate: пайплайн падает, если есть критичные уязвимости.' },
        { key: '--ignore-unfixed', text: 'Не блокировать сборку уязвимостями, для которых ещё нет исправленной версии пакета.' },
        { key: '.trivycache/', text: 'Кэш базы уязвимостей между запусками — быстрее и меньше нагрузка на registry базы.' },
      ] },
      { type: 'list', items: [
        'Исключения с обоснованием — в `.trivyignore` (лучше с датой пересмотра).',
        'В кластере — **Trivy Operator**: сканирует работающие workloads и пишет отчёты как CRD.',
        'Уменьшить число уязвимостей проще всего маленьким базовым образом: `distroless`, `alpine`, `-slim`.',
      ] },
    ] },
    { id: 'supply-chain', title: 'Supply chain', blocks: [
      { type: 'list', items: [
        '**SBOM** — список всех компонентов образа (`trivy image --format cyclonedx`). Позволяет быстро ответить «где у нас уязвимая библиотека X?».',
        '**Подпись образов** — cosign: в кластер пускаются только подписанные вашим CI образы (проверка через Kyverno/Gatekeeper).',
        'Закреплять базовые образы и actions по digest, а не по плавающему тегу.',
        'Обновление зависимостей автоматизировать: Renovate/Dependabot создают merge request.',
      ] },
    ] },
  ],
  commands: [{ title: 'Trivy', commands: [
    { cmd: 'trivy image --severity HIGH,CRITICAL nginx:1.27', desc: 'Уязвимости образа выше среднего уровня.' },
    { cmd: 'trivy fs --scanners vuln,secret,misconfig .', desc: 'Сканировать репозиторий: зависимости, секреты, конфигурации.' },
    { cmd: 'trivy config ./k8s', desc: 'Ошибки безопасности в манифестах Kubernetes, Dockerfile, Terraform.' },
    { cmd: 'trivy k8s --report summary cluster', desc: 'Сводка по всему кластеру.' },
    { cmd: 'trivy image --format cyclonedx -o sbom.json ghcr.io/acme/api:1.4.0', desc: 'Сгенерировать SBOM.' },
  ] }],
  pitfalls: [
    { title: 'Gate, который все игнорируют', severity: 'warn', symptom: 'Сотни находок, пайплайн всегда красный или проверка отключена «временно».', diagnose: ['trivy image --severity CRITICAL --ignore-unfixed $IMAGE | tail'], fix: 'Начать с блокировки только CRITICAL с доступным фиксом, остальное — в отчёт. Обновить базовый образ, завести процесс разбора исключений.' },
  ],
  checklist: [
    'Что такое DevSecOps и shift-left?',
    'Что такое Trivy и что он умеет сканировать?',
    'Как встроить сканирование образов в CI-пайплайн?',
    'Чем SAST отличается от DAST?',
    'Что такое CVE и CVSS?',
    'Как уменьшить количество уязвимостей в образе?',
    'Что такое SBOM и подпись образов?',
  ],
  docs: [
    { title: 'Trivy docs', url: 'https://trivy.dev/latest/docs/' },
    { title: 'OWASP DevSecOps Guideline', url: 'https://owasp.org/www-project-devsecops-guideline/' },
  ],
  related: ['dockerfile', 'ci-pipeline', 'gitlab-ci', 'secrets-management', 'pod-security'],
}

const secrets: TopicBody = {
  useCases: [
    'Пароли к базам, токены API, ключи облаков для приложений и пайплайнов.',
    'Ротация утёкшего или устаревшего секрета без пересборки образов.',
    'GitOps: как хранить секреты рядом с манифестами и не выложить их в открытом виде.',
  ],
  sections: [
    { id: 'rules', title: 'Базовые правила', blocks: [
      { type: 'list', items: [
        'Секрет **никогда** не лежит в Git в открытом виде и не вшивается в образ (`ENV`, `COPY .env`).',
        'Каждому сервису — свой секрет с минимальными правами; никаких общих «админских» паролей.',
        'Короткоживущие креды лучше статичных: OIDC в CI, динамические пароли Vault, IAM-роли.',
        'Ротация: должно быть понятно, как поменять секрет и что для этого перезапустить.',
        'Доступ к секретам аудируется: кто и когда читал.',
      ] },
    ] },
    { id: 'tools', title: 'Инструменты', blocks: [
      { type: 'table', head: ['Инструмент', 'Как работает', 'Когда'], rows: [
        ['Переменные CI (masked, protected)', 'Хранятся в GitLab/GitHub, маскируются в логах', 'Секреты самого пайплайна'],
        ['**HashiCorp Vault** / OpenBao', 'Централизованное хранилище: KV, динамические креды к БД, PKI, политики доступа', 'Много команд и сервисов'],
        ['Облачные Secret Manager / Lockbox', 'Managed-хранилище провайдера с IAM', 'Живёте в одном облаке'],
        ['**SOPS** + age/KMS', 'Шифрует значения в YAML, файл можно коммитить', 'GitOps (Flux поддерживает нативно)'],
        ['Sealed Secrets', 'Шифрует Secret публичным ключом контроллера в кластере', 'Простой GitOps для Kubernetes'],
        ['**External Secrets Operator**', 'Синхронизирует секреты из Vault/облака в Kubernetes Secret', 'Kubernetes + внешнее хранилище'],
      ] },
      { type: 'code', lang: 'yaml', title: 'External Secrets: из Vault в Secret', code: `apiVersion: external-secrets.io/v1
kind: ExternalSecret
metadata:
  name: api-db
spec:
  refreshInterval: 1h
  secretStoreRef:
    kind: ClusterSecretStore
    name: vault
  target:
    name: api-db
  data:
    - secretKey: password
      remoteRef:
        key: prod/api/db
        property: password`, explain: [
        { key: 'refreshInterval', text: 'Как часто сверять значение с Vault — ротация подхватится автоматически.' },
        { key: 'secretStoreRef', text: 'Ссылка на настроенное подключение к хранилищу (адрес Vault и способ аутентификации).' },
        { key: 'target:', text: 'Какой Kubernetes Secret создать — приложение читает его как обычно.' },
        { key: 'remoteRef', text: 'Путь и поле секрета в Vault.' },
      ] },
    ] },
  ],
  commands: [{ title: 'Команды', commands: [
    { cmd: 'vault kv put secret/prod/api/db password=s3cr3t', desc: 'Записать секрет в Vault (KV).' },
    { cmd: 'vault kv get -field=password secret/prod/api/db', desc: 'Прочитать одно поле.' },
    { cmd: 'sops --encrypt --age age1… secrets.yaml > secrets.enc.yaml', desc: 'Зашифровать значения YAML-файла.' },
    { cmd: 'kubectl get externalsecret -A', desc: 'Статус синхронизации секретов из внешнего хранилища.' },
  ] }],
  pitfalls: [
    { title: 'Секрет в логах пайплайна', severity: 'critical', symptom: 'В job-логе виден токен (например, после `set -x` или `env`).', diagnose: ['# поиск по логам job: grep по префиксу токена'], fix: 'Включить masking переменных, не печатать окружение, отозвать засвеченный токен. protected-переменные — только для защищённых веток.' },
  ],
  checklist: [
    'Как безопасно передать секреты приложению?',
    'Где хранить секреты для CI/CD пайплайна?',
    'С какими системами управления секретами вы работали? Что такое Vault?',
    'Почему Kubernetes Secret в base64 — не шифрование?',
    'Как хранить секреты в GitOps-репозитории?',
    'Что делать, если секрет утёк?',
  ],
  docs: [
    { title: 'HashiCorp Vault', url: 'https://developer.hashicorp.com/vault/docs' },
    { title: 'External Secrets Operator', url: 'https://external-secrets.io/' },
    { title: 'SOPS', url: 'https://getsops.io/' },
  ],
  related: ['configmap-secret', 'gitops', 'trivy-devsecops', 'gitlab-ci'],
}

const bundle: Record<string, TopicBody> = {
  git,
  'trivy-devsecops': trivy,
  'secrets-management': secrets,
}
export default bundle
