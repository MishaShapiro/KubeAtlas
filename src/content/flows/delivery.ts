import type { Flow } from '../types'

export const gitopsDelivery: Flow = {
  id: 'gitops-delivery',
  title: 'git push → production (GitOps)',
  summary: 'Полный путь изменения: CI собирает, тестирует и подписывает образ, обновляет репозиторий манифестов, Argo CD синхронизирует кластер.',
  section: 'k8s-delivery',
  level: 'middle',
  actors: [
    { id: 'dev', label: 'Разработчик', sub: 'merge request', kind: 'client', x: 110, y: 100 },
    { id: 'app', label: 'Git: app', sub: 'исходный код', kind: 'external', x: 380, y: 100, topic: 'ci-pipeline' },
    { id: 'ci', label: 'CI runner', sub: 'GitLab CI / GH Actions', kind: 'tool', x: 650, y: 100, topic: 'ci-pipeline' },
    { id: 'reg', label: 'Registry', sub: 'Harbor', kind: 'external', x: 890, y: 100, topic: 'docker-basics' },
    { id: 'ops', label: 'Git: manifests', sub: 'Helm values', kind: 'external', x: 650, y: 310, topic: 'gitops' },
    { id: 'argo', label: 'Argo CD', sub: 'application-controller', kind: 'control', x: 330, y: 310, topic: 'gitops' },
    { id: 'api', label: 'kube-apiserver', sub: 'prod-кластер', kind: 'control', x: 330, y: 480, topic: 'api-server' },
    { id: 'deploy', label: 'Deployment api', sub: 'rolling update', kind: 'node', x: 720, y: 480, topic: 'deployment' },
  ],
  steps: [
    {
      from: 'dev', to: 'app', kind: 'request', label: 'merge в main',
      title: 'Изменение попадает в main',
      text: 'Код проходит review в merge request. Защищённая ветка main, обязательные проверки пайплайна и approvals — первая линия качества.',
    },
    {
      from: 'app', to: 'ci', kind: 'request', label: 'webhook → pipeline',
      title: 'Запуск пайплайна',
      text: 'Git-сервер отправляет webhook, CI запускает пайплайн по `.gitlab-ci.yml` или `.github/workflows/*.yml`.',
    },
    {
      from: 'ci', to: 'ci', kind: 'internal', label: 'lint · test · build',
      title: 'Тесты и сборка образа',
      text: 'Линтеры и unit-тесты, затем сборка образа (BuildKit, кэш слоёв в registry). Тег — **commit SHA**, а не `latest`: так каждая версия однозначно связана с кодом и откат воспроизводим.',
      payload: { lang: 'bash', code: 'docker buildx build \\\n  --cache-from type=registry,ref=harbor.local/shop/api:cache \\\n  --cache-to type=registry,ref=harbor.local/shop/api:cache,mode=max \\\n  -t harbor.local/shop/api:3f2a91c \\\n  --push .' },
    },
    {
      from: 'ci', to: 'ci', kind: 'internal', label: 'trivy · SBOM · cosign',
      title: 'Безопасность цепочки поставки',
      text: 'Сканирование уязвимостей (Trivy/Grype) с падением пайплайна на CRITICAL, генерация SBOM, подпись образа cosign. В кластере политика (Kyverno) может пускать только подписанные образы.',
      payload: { lang: 'bash', code: 'trivy image --exit-code 1 --severity CRITICAL harbor.local/shop/api:3f2a91c\ncosign sign --key cosign.key harbor.local/shop/api@sha256:9b1e…' },
    },
    {
      from: 'ci', to: 'reg', kind: 'request', label: 'push api:3f2a91c',
      title: 'Публикация образа',
      text: 'Образ попадает в registry. Его неизменяемый идентификатор — digest `sha256:…`. Для production надёжнее деплоить по digest: тег можно перезаписать.',
    },
    {
      from: 'ci', to: 'ops', kind: 'request', label: 'commit: image.tag=3f2a91c',
      title: 'Обновление репозитория манифестов',
      text: 'CI не ходит в кластер (нет `kubectl` и кредов prod в пайплайне — это и есть суть GitOps). Он только коммитит новый тег в репозиторий окружения. Альтернатива — Argo CD Image Updater.',
      payload: { lang: 'yaml', code: '# envs/prod/values.yaml\nimage:\n  repository: harbor.local/shop/api\n  tag: 3f2a91c   # было: 1c7d0e4\nreplicaCount: 3' },
    },
    {
      from: 'argo', to: 'ops', kind: 'request', label: 'git fetch + helm template',
      title: 'Argo CD забирает изменения',
      text: 'Argo CD опрашивает репозиторий (по умолчанию раз в 3 минуты) или получает webhook. repo-server рендерит манифесты: Helm, Kustomize или plain YAML.',
    },
    {
      from: 'argo', to: 'argo', kind: 'internal', label: 'diff: OutOfSync',
      title: 'Сравнение желаемого и реального',
      text: 'Argo CD сравнивает отрендеренные манифесты с live-объектами в кластере. Разница → статус **OutOfSync**. Ручные изменения в кластере (`kubectl edit`) тоже видны как drift.',
      fields: [
        { name: 'sync status', value: 'OutOfSync' },
        { name: 'diff', value: 'Deployment/api: image 1c7d0e4 → 3f2a91c' },
      ],
    },
    {
      from: 'argo', to: 'api', kind: 'request', label: 'sync: apply',
      title: 'Синхронизация',
      text: 'При `automated` sync Argo CD применяет изменения. Порядок регулируют sync waves и hooks: например, `PreSync`-Job с миграцией БД до обновления Deployment. `selfHeal` откатывает ручные правки, `prune` удаляет объекты, исчезнувшие из Git.',
      payload: { lang: 'yaml', code: 'apiVersion: argoproj.io/v1alpha1\nkind: Application\nmetadata:\n  name: shop-api-prod\n  namespace: argocd\nspec:\n  project: shop\n  source:\n    repoURL: https://git.local/shop/manifests.git\n    path: charts/api\n    targetRevision: main\n    helm:\n      valueFiles: [../../envs/prod/values.yaml]\n  destination:\n    server: https://kubernetes.default.svc\n    namespace: prod\n  syncPolicy:\n    automated: { prune: true, selfHeal: true }\n    syncOptions: [ServerSideApply=true]' },
    },
    {
      from: 'api', to: 'deploy', kind: 'watch', label: 'rolling update',
      title: 'Запускается rolling update',
      text: 'Дальше работает обычный механизм Deployment — смотрите сценарий «Rolling update». Для прогрессивной доставки (canary, blue-green) используют Argo Rollouts.',
    },
    {
      from: 'deploy', to: 'reg', kind: 'request', label: 'kubelet: pull image',
      title: 'Ноды скачивают новый образ',
      text: 'kubelet на нодах скачивает образ. Если registry требует авторизации — нужен `imagePullSecret` в namespace или на ServiceAccount.',
    },
    {
      from: 'argo', to: 'argo', kind: 'internal', label: 'Healthy · Synced',
      title: 'Проверка здоровья',
      text: 'Argo CD оценивает health ресурсов (Deployment доступен, все реплики обновлены) и показывает **Synced + Healthy**. Argo CD Notifications отправит сообщение в Slack/Telegram.',
    },
    {
      from: 'dev', to: 'ops', kind: 'request', label: 'git revert',
      title: 'Откат через Git',
      text: 'Если что-то пошло не так — `git revert` коммита с тегом. Argo CD синхронизирует предыдущую версию. Откат через `kubectl rollout undo` при включённом selfHeal будет перезаписан тем, что в Git.',
    },
  ],
  takeaways: [
    'Git — единственный источник правды; у CI нет доступа к prod-кластеру.',
    'Тегируйте образы commit SHA, деплойте по digest в критичных окружениях.',
    'Сканирование и подпись образов — часть пайплайна, а не опция.',
    'Argo CD показывает drift и умеет self-heal; откат — через git revert.',
    'Миграции БД — PreSync-хуки и обратно совместимые изменения схемы.',
  ],
}
