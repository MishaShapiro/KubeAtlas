import type { TopicBody } from '../types'

const linuxContainers: TopicBody = {
  useCases: ['Понимание, что контейнер — обычный процесс Linux с изоляцией, а не виртуальная машина.', 'Отладка: зайти в namespace контейнера с ноды через nsenter.', 'Объяснение OOMKilled и CPU throttling через cgroups.'],
  sections: [
    { id: 'ns', title: 'Namespaces — изоляция', blocks: [
      { type: 'table', head: ['Namespace', 'Что изолирует'], rows: [['pid', 'Дерево процессов: внутри свой PID 1'], ['net', 'Интерфейсы, IP, маршруты, iptables'], ['mnt', 'Точки монтирования и файловая система'], ['uts', 'hostname'], ['ipc', 'Разделяемая память, очереди'], ['user', 'UID/GID (root внутри ≠ root снаружи)'], ['cgroup', 'Вид на иерархию cgroups']] },
      { type: 'code', lang: 'bash', title: 'Контейнер «руками»', code: `# новый PID + mount + net namespace с собственным /proc
sudo unshare --pid --mount --net --fork --mount-proc bash
ps aux        # виден только bash и ps
ip link       # только lo

# с ноды: зайти в network namespace контейнера
PID=$(sudo crictl inspect --output go-template --template '{{.info.pid}}' <container-id>)
sudo nsenter -t $PID -n ip addr
sudo lsns -p $PID` },
    ] },
    { id: 'cgroups', title: 'cgroups — ограничения', blocks: [
      { type: 'p', text: 'cgroups v2 ограничивают и учитывают ресурсы группы процессов. `resources` из PodSpec превращаются в файлы cgroup.' },
      { type: 'table', head: ['Kubernetes', 'cgroup v2'], rows: [['`requests.cpu: 250m`', '`cpu.weight` (доля при конкуренции)'], ['`limits.cpu: 1`', '`cpu.max = 100000 100000` (квота на период)'], ['`limits.memory: 512Mi`', '`memory.max` — превышение → OOM killer'], ['`requests.memory`', 'для планирования и eviction; `memory.min` только с MemoryQoS']] },
      { type: 'code', lang: 'bash', code: `cat /sys/fs/cgroup/kubepods.slice/kubepods-burstable.slice/*/cpu.max
cat /sys/fs/cgroup/.../memory.max
cat /sys/fs/cgroup/.../cpu.stat     # nr_throttled, throttled_usec` },
      { type: 'callout', tone: 'info', text: 'Контейнеры делят **одно ядро** хоста. Поэтому уязвимость ядра опасна для всех контейнеров ноды, а для сильной изоляции используют gVisor, Kata Containers или отдельные ноды.' },
    ] },
  ],
  commands: [{ title: 'Команды', commands: [
    { cmd: 'lsns -t net', desc: 'Все network namespaces на хосте.' },
    { cmd: 'systemd-cgls --no-pager | head -50', desc: 'Дерево cgroups.' },
    { cmd: 'stat -fc %T /sys/fs/cgroup', desc: '`cgroup2fs` = cgroups v2.' },
    { cmd: 'dmesg -T | grep -i "killed process"', desc: 'Следы OOM killer в журнале ядра.' },
  ] }],
  pitfalls: [{ title: 'Приложение видит всю память ноды', severity: 'warn', symptom: 'JVM/Node.js выделяет heap больше memory limit и получает OOMKilled.', diagnose: ['kubectl exec api -- cat /sys/fs/cgroup/memory.max'], fix: 'Старые рантаймы читают /proc/meminfo хоста. Обновить рантайм (container-aware) и явно задать heap процентом от лимита.' }],
  checklist: ['Перечислить namespaces и что они изолируют.', 'Объяснить, как limits становятся cgroups.', 'Зайти в namespace контейнера через nsenter.', 'Объяснить, почему контейнер ≠ VM.'],
  docs: [{ title: 'namespaces(7)', url: 'https://man7.org/linux/man-pages/man7/namespaces.7.html' }, { title: 'cgroups v2', url: 'https://docs.kernel.org/admin-guide/cgroup-v2.html' }],
  related: ['docker-basics', 'resources', 'kubelet', 'pod-security'],
}

const linuxNetwork: TopicBody = {
  useCases: ['Диагностика «не открывается сайт»: DNS, маршрут, порт, TLS — по слоям.', 'Разбор сетевых проблем в Kubernetes через kubectl debug с netshoot.', 'Понимание iptables-правил kube-proxy и NAT.'],
  sections: [{ id: 'tools', title: 'Инструменты по слоям', blocks: [
    { type: 'table', head: ['Слой', 'Вопрос', 'Инструмент'], rows: [
      ['L3', 'Есть адрес и маршрут?', '`ip addr`, `ip route`, `ping`, `traceroute`/`mtr`'],
      ['L4', 'Порт слушается и доступен?', '`ss -tulpn`, `nc -zv host 5432`'],
      ['DNS', 'Имя резолвится?', '`dig +short`, `dig @10.96.0.10 svc.ns.svc.cluster.local`'],
      ['L7', 'Что отвечает приложение?', '`curl -v`, `openssl s_client -connect host:443 -servername host`'],
      ['Пакеты', 'Что реально идёт по проводу?', '`tcpdump -i any -nn port 53`'],
      ['NAT/фильтры', 'Кто переписывает/дропает?', '`iptables -t nat -L -n -v`, `nft list ruleset`, `conntrack -L`'],
    ] },
    { type: 'code', lang: 'bash', title: 'Типовая сессия', code: `ss -tulpn | grep 8000                 # слушает ли процесс и на каком адресе
curl -sv http://10.244.2.9:8000/health  # напрямую в Pod
dig +short orders.prod.svc.cluster.local
nc -zv -w 3 postgres 5432
sudo tcpdump -i any -nn host 10.244.1.23 and port 8080 -c 20
openssl s_client -connect shop.example.com:443 -servername shop.example.com </dev/null | openssl x509 -noout -dates -subject` },
    { type: 'callout', tone: 'tip', text: '`connection refused` — хост доступен, но порт никто не слушает (или слушает 127.0.0.1). `timeout` — пакеты отбрасываются: firewall, NetworkPolicy, маршрутизация.' },
  ] }],
  commands: [{ title: 'Быстрый набор', commands: [
    { cmd: 'kubectl run netshoot --rm -it --image=nicolaka/netshoot -- bash', desc: 'Pod со всеми сетевыми утилитами.' },
    { cmd: 'ip -br addr && ip route', desc: 'Краткий вывод интерфейсов и маршрутов.' },
    { cmd: 'ss -s && ss -tan state established | wc -l', desc: 'Статистика сокетов, число установленных соединений.' },
    { cmd: 'mtr -rwc 20 example.com', desc: 'Потери и задержки по хопам.' },
  ] }],
  pitfalls: [{ title: 'MTU и «висящие» большие ответы', severity: 'warn', symptom: 'Маленькие запросы работают, большие ответы зависают (TLS-рукопожатие, большие JSON).', diagnose: ['ping -M do -s 1472 <ip>', 'ip link show eth0 | grep mtu'], fix: 'Overlay (VXLAN) уменьшает MTU. Согласовать MTU CNI с сетью (обычно 1450 для VXLAN), проверить MSS clamping.' }],
  checklist: ['Диагностировать сеть по слоям L3 → L7.', 'Отличать refused от timeout.', 'Использовать tcpdump и dig.', 'Читать правила iptables NAT.'],
  docs: [{ title: 'iproute2', url: 'https://wiki.linuxfoundation.org/networking/iproute2' }, { title: 'netshoot', url: 'https://github.com/nicolaka/netshoot' }],
  related: ['dns', 'service', 'network-policy'],
}

const ciPipeline: TopicBody = {
  flow: 'gitops-delivery',
  useCases: ['Автоматическая проверка каждого merge request: тесты, линтеры, сканеры.', 'Воспроизводимая сборка и публикация образов.', 'Доставка в окружения с ручным подтверждением production.'],
  sections: [
    { id: 'stages', title: 'Этапы пайплайна', blocks: [
      { type: 'steps', items: [
        { title: 'Lint & unit tests', text: 'Быстрая обратная связь, падение на ранних этапах.' },
        { title: 'Build', text: 'Образ с тегом commit SHA, кэш слоёв в registry.' },
        { title: 'Security', text: 'SAST, сканирование зависимостей и образа (Trivy), секретов (gitleaks).' },
        { title: 'Publish', text: 'Push в registry, подпись (cosign), SBOM.' },
        { title: 'Deploy dev/stage', text: 'Обновление тега в GitOps-репозитории или `helm upgrade`.' },
        { title: 'Integration / e2e', text: 'Проверка на stage.' },
        { title: 'Production', text: 'Ручное подтверждение, canary, наблюдение за метриками.' },
      ] },
    ] },
    { id: 'gitlab', title: 'Пример GitLab CI', blocks: [
      { type: 'code', lang: 'yaml', title: '.gitlab-ci.yml', code: `stages: [test, build, scan, deploy]

variables:
  IMAGE: $CI_REGISTRY_IMAGE:$CI_COMMIT_SHORT_SHA

test:
  stage: test
  image: python:3.12-slim
  script:
    - pip install -r requirements-dev.txt
    - ruff check . && pytest -q
  cache:
    key: pip
    paths: [.cache/pip]

build:
  stage: build
  image: docker:27
  services: [docker:27-dind]
  script:
    - docker login -u $CI_REGISTRY_USER -p $CI_REGISTRY_PASSWORD $CI_REGISTRY
    - docker build --cache-from $CI_REGISTRY_IMAGE:latest -t $IMAGE .
    - docker push $IMAGE

scan:
  stage: scan
  image: aquasec/trivy:latest
  script:
    - trivy image --exit-code 1 --severity CRITICAL $IMAGE

deploy-prod:
  stage: deploy
  image: alpine/git
  rules:
    - if: $CI_COMMIT_BRANCH == "main"
      when: manual
  script:
    - git clone https://ci:$GITOPS_TOKEN@git.local/shop/manifests.git
    - cd manifests && sed -i "s/tag: .*/tag: $CI_COMMIT_SHORT_SHA/" envs/prod/values.yaml
    - git commit -am "api: $CI_COMMIT_SHORT_SHA" && git push`, explain: [
        { key: 'CI_COMMIT_SHORT_SHA', text: 'Неизменяемый тег, связывающий образ с коммитом.' },
        { key: 'cache:', text: 'Кэш зависимостей между запусками ускоряет пайплайн.' },
        { key: '--exit-code 1', text: 'Пайплайн падает при критичных уязвимостях — security gate.' },
        { key: 'when: manual', text: 'Production — по кнопке после проверки stage.' },
        { key: 'GITOPS_TOKEN', text: 'Masked/protected переменная с правом push только в репозиторий манифестов. Доступа к кластеру у CI нет.' },
      ] },
      { type: 'callout', tone: 'tip', text: 'Вместо Docker-in-Docker в Kubernetes-раннерах используют BuildKit (rootless), Kaniko или buildah — без privileged-контейнеров.' },
    ] },
  ],
  commands: [{ title: 'Полезное в CI', commands: [
    { cmd: 'kubectl rollout status deploy/api -n stage --timeout=5m', desc: 'Дождаться деплоя при push-модели.' },
    { cmd: 'helm upgrade --install api ./chart -f values-stage.yaml --atomic --wait', desc: 'Деплой с автооткатом.' },
    { cmd: 'gitleaks detect --source . --no-banner', desc: 'Поиск секретов в репозитории.' },
    { cmd: 'cosign verify --key cosign.pub ghcr.io/shop/api:3f2a91c', desc: 'Проверка подписи образа.' },
  ] }],
  pitfalls: [{ title: 'Кредитсы prod в CI', severity: 'critical', symptom: 'kubeconfig с cluster-admin в переменных CI.', diagnose: ['# аудит переменных проекта и раннеров'], fix: 'GitOps pull-модель или ServiceAccount с минимальными правами на namespace, OIDC-федерация вместо долгоживущих ключей, protected-переменные только для защищённых веток.' }],
  checklist: ['Перечислить этапы пайплайна.', 'Тегировать образы commit SHA.', 'Встроить security gates.', 'Разделить CI и CD (GitOps).', 'Хранить секреты CI безопасно.'],
  docs: [{ title: 'GitLab CI/CD', url: 'https://docs.gitlab.com/ci/' }, { title: 'GitHub Actions', url: 'https://docs.github.com/actions' }],
  related: ['gitops', 'helm', 'dockerfile', 'rbac'],
}

const bundle: Record<string, TopicBody> = { 'linux-containers': linuxContainers, 'linux-network': linuxNetwork, 'ci-pipeline': ciPipeline }
export default bundle
