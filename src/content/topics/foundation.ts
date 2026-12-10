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
  checklist: [
    'Как устроен контейнер в Linux? Что такое namespaces и cgroups?',
    'Чем контейнеризация отличается от виртуализации?',
    'Контейнеры используют общее ядро хоста — чем это опасно?',
    'Как контейнеру ограничивают CPU и память?',
  ],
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
  checklist: [
    'Как проверить, открыт ли порт на удалённом хосте?',
    'Как посмотреть, какие порты слушаются на сервере?',
    'Между двумя серверами нет связи — как будете искать проблему?',
    'Для чего нужен iptables?',
    'Чем connection refused отличается от timeout?',
  ],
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
  checklist: [
    'Что такое CI/CD? Чем Continuous Delivery отличается от Continuous Deployment?',
    'Какие этапы должны быть в пайплайне?',
    'Какие виды тестов можно запускать в CI?',
    'Как тегировать образы и почему не latest?',
    'Где хранить секреты для пайплайна?',
  ],
  docs: [{ title: 'GitLab CI/CD', url: 'https://docs.gitlab.com/ci/' }, { title: 'GitHub Actions', url: 'https://docs.github.com/actions' }],
  related: ['gitops', 'helm', 'dockerfile', 'rbac'],
}

const linuxBasics: TopicBody = {
  useCases: [
    'Ежедневная работа на серверах: процессы, сервисы, логи, место на диске.',
    'Первые минуты инцидента: «сервер тормозит» — CPU, память, диск или сеть?',
    'Самые частые вопросы на собеседовании Junior/Middle DevOps.',
  ],
  sections: [
    { id: 'processes', title: 'Процессы и сигналы', blocks: [
      { type: 'list', items: [
        'Процесс создаётся через `fork()` (копия родителя) и `exec()` (замена программы). У каждого есть PID и родитель (PPID); PID 1 — init (systemd).',
        'Состояния: R (running), S (sleeping), D (uninterruptible sleep — обычно ждёт диск/NFS), T (stopped), Z (zombie).',
        '**Zombie** — процесс завершился, но родитель ещё не прочитал его код возврата (`wait()`). Ресурсов почти не занимает; убрать — исправить/перезапустить родителя. **Orphan** — родитель умер, процесс «усыновляет» PID 1.',
        '**Daemon** — фоновый процесс без терминала (sshd, nginx).',
      ] },
      { type: 'table', head: ['Сигнал', 'Номер', 'Смысл'], rows: [
        ['`SIGTERM`', '15', 'Вежливая просьба завершиться (по умолчанию у `kill`). Можно перехватить и корректно закрыться'],
        ['`SIGKILL`', '9', 'Немедленное убийство ядром, перехватить нельзя'],
        ['`SIGINT`', '2', 'Ctrl+C — прервать'],
        ['`SIGTSTP`', '20', 'Ctrl+Z — приостановить; вернуть: `fg` / `bg`'],
        ['`SIGHUP`', '1', 'Обрыв терминала; многие демоны по нему перечитывают конфиг'],
      ] },
      { type: 'p', text: '**Load average** — среднее число процессов, которые выполняются или ждут CPU (и в Linux — ещё в состоянии D, ждут диск) за 1, 5 и 15 минут. Сравнивать нужно с числом ядер: LA 8 на 8 ядрах — полная загрузка, на 2 ядрах — перегрузка. Берётся из `/proc/loadavg`.' },
    ] },
    { id: 'systemd', title: 'systemd и логи', blocks: [
      { type: 'code', lang: 'text', title: '/etc/systemd/system/api.service', code: `[Unit]
Description=API service
After=network-online.target

[Service]
User=api
ExecStart=/opt/api/bin/api --port 8080
Restart=on-failure
EnvironmentFile=/etc/api/env

[Install]
WantedBy=multi-user.target` },
      { type: 'p', text: '**systemd** — система инициализации (PID 1): запускает сервисы параллельно с учётом зависимостей, перезапускает упавшие, управляет логами через **journald**. Старый SysV init запускал shell-скрипты последовательно. **syslog/rsyslog** — классический текстовый журнал в `/var/log`, journald — бинарный журнал с индексами; часто работают вместе.' },
    ] },
    { id: 'files', title: 'Файлы, права, диски', blocks: [
      { type: 'list', items: [
        'Права `rwx` для владельца, группы и остальных. `755` = `rwxr-xr-x`, `644` = `rw-r--r--`. Для директории `x` означает право **войти** в неё и обращаться к файлам внутри, `r` — видеть список файлов.',
        '**inode** — структура с метаданными файла (права, владелец, размер, где лежат блоки). Имя файла хранится в директории и ссылается на inode.',
        '**Hard link** — ещё одно имя того же inode (только в пределах ФС, не для директорий). **Symlink** — отдельный файл с путём к цели; ломается, если цель удалили.',
        'Директории: `/etc` конфиги, `/var` логи и данные, `/proc` и `/sys` — виртуальные ФС ядра (процессы и устройства), `/dev` устройства, `/home`, `/tmp`, `/opt`.',
        'ext4 резервирует ~5% места для root, чтобы система могла работать и чиститься при заполненном диске.',
      ] },
      { type: 'callout', tone: 'warn', title: '«No space left on device», а df показывает свободное место', text: '1) Закончились **inode** (миллионы мелких файлов) — смотреть `df -i`. 2) Место держит **удалённый, но открытый файл** (процесс пишет в удалённый лог) — `lsof +L1`, перезапустить процесс или очистить через `/proc/<pid>/fd/<n>`. 3) Диск заполнен до зарезервированных 5% — обычный пользователь писать уже не может, а root ещё может.' },
    ] },
    { id: 'bash', title: 'Bash: что спрашивают', blocks: [
      { type: 'table', head: ['Конструкция', 'Значение'], rows: [
        ['`cmd > file` / `cmd >> file`', 'Перезаписать / дописать stdout в файл'],
        ['`cmd > out.log 2>&1` или `cmd &> out.log`', 'stdout и stderr в один файл'],
        ['`a && b`', 'b только если a успешна (exit code 0)'],
        ['`a || b`', 'b только если a упала'],
        ['`a & b`', 'a в фоне, b сразу'],
        ['`$?`', 'Код возврата последней команды'],
        ['`${VAR}` / `$(cmd)`', 'Значение переменной / подстановка вывода команды'],
      ] },
      { type: 'code', lang: 'bash', code: `#!/usr/bin/env bash
set -euo pipefail          # падать на ошибке, неизвестной переменной и ошибке в пайпе

grep -E "ERROR|WARN" app.log | awk '{print $2}' | sort | uniq -c | sort -rn | head
find /var/log -name "*.log" -mtime +7 -delete
find . -name "A*" -print0 | xargs -0 rm -f   # когда rm A* даёт "Argument list too long"` },
    ] },
  ],
  commands: [{ title: 'Диагностика сервера', commands: [
    { cmd: 'top / htop', desc: 'Процессы, CPU, память, load average в реальном времени.' },
    { cmd: 'ps aux --sort=-%mem | head', desc: 'Самые прожорливые по памяти процессы.' },
    { cmd: 'free -h', desc: 'Память и swap.' },
    { cmd: 'df -h && df -i', desc: 'Свободное место и свободные inode по файловым системам.' },
    { cmd: 'du -sh /var/* | sort -h', desc: 'Что занимает место в директории.' },
    { cmd: 'iostat -x 1 / iotop', desc: 'Нагрузка на диски и какие процессы её создают.' },
    { cmd: 'systemctl status nginx && journalctl -u nginx -n 100 --no-pager', desc: 'Статус сервиса и его последние логи.' },
    { cmd: 'lsof -p 1234 / lsof -i :8080', desc: 'Открытые процессом файлы / кто занял порт.' },
    { cmd: 'kill -15 1234; sleep 10; kill -9 1234', desc: 'Сначала попросить завершиться, и только потом убить.' },
  ] }],
  pitfalls: [
    { title: 'Диск забит логами', severity: 'critical', symptom: 'Сервисы падают с ошибками записи, `df -h` показывает 100%.', diagnose: ['df -h', 'du -xsh /var/log/* | sort -h | tail', 'journalctl --disk-usage'], fix: 'Освободить место (`journalctl --vacuum-size=500M`, удалить старые логи), настроить logrotate и лимиты journald, поставить алерт на заполнение диска.' },
  ],
  checklist: [
    'Как посмотреть все процессы? Как убить процесс и чем SIGTERM отличается от SIGKILL?',
    'Что такое zombie-процесс?',
    'Что такое load average и как его интерпретировать?',
    'Что означают права 755? Зачем директории право x?',
    'Чем hard link отличается от symlink? Что такое inode?',
    'df показывает свободное место, а файл создать нельзя. В чём может быть причина?',
    'Как найти, что занимает место на диске? Как посмотреть открытые порты?',
    'Чем отличаются > и >>, && и ||? Как перенаправить stderr в stdout?',
    'Что такое systemd? Как посмотреть логи сервиса?',
  ],
  docs: [
    { title: 'The Linux Command Line', url: 'https://linuxcommand.org/tlcl.php' },
    { title: 'systemd.service(5)', url: 'https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html' },
  ],
  related: ['linux-network', 'linux-containers', 'ansible'],
}

const gitlabCi: TopicBody = {
  useCases: [
    'Компания держит код у себя: self-hosted GitLab в своём контуре вместе с registry и CI.',
    'Раннеры в Kubernetes: каждая job — отдельный Pod, масштабирование под нагрузку.',
    'Единый пайплайн для десятков сервисов через общие шаблоны (`include`).',
  ],
  sections: [
    { id: 'arch', title: 'Self-hosted GitLab и раннеры', blocks: [
      { type: 'list', items: [
        '**GitLab** (сервер) хранит репозитории, merge requests, Container Registry, переменные CI и **планирует** пайплайны.',
        '**GitLab Runner** — отдельный агент, который забирает jobs и **выполняет** их. Регистрируется в GitLab токеном; бывает shared (на весь инстанс), group или project.',
        '**Executor** — как раннер запускает job: `shell` (прямо на хосте), `docker` (каждая job в контейнере), `kubernetes` (каждая job — Pod), `docker-autoscaler` (ВМ в облаке по требованию).',
        'Установка self-hosted: Omnibus-пакет на ВМ, Docker или Helm-чарт; обязательно — бэкапы (`gitlab-backup create`), обновления по поддерживаемому пути версий, мониторинг.',
      ] },
    ] },
    { id: 'yaml', title: '.gitlab-ci.yml: основные конструкции', blocks: [
      { type: 'code', lang: 'yaml', code: `include:
  - project: platform/ci-templates
    ref: v3
    file: /docker-build.yml

stages: [lint, test, build, deploy]

default:
  image: python:3.12-slim
  tags: [k8s]

variables:
  IMAGE: $CI_REGISTRY_IMAGE:$CI_COMMIT_SHORT_SHA

lint:
  stage: lint
  script: [pip install ruff, ruff check .]
  rules:
    - if: $CI_PIPELINE_SOURCE == "merge_request_event"

test:
  stage: test
  needs: []
  script:
    - pip install -r requirements.txt
    - pytest --junitxml=report.xml
  artifacts:
    reports:
      junit: report.xml
  cache:
    key:
      files: [requirements.txt]
    paths: [.cache/pip]

deploy-stage:
  stage: deploy
  environment:
    name: stage
    url: https://stage.example.com
  script: [./deploy.sh stage]
  rules:
    - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH

deploy-prod:
  stage: deploy
  environment: production
  script: [./deploy.sh prod]
  rules:
    - if: $CI_COMMIT_TAG
      when: manual`, explain: [
        { key: 'include:', text: 'Общие шаблоны из отдельного репозитория — один пайплайн на десятки сервисов, версия шаблона закреплена.' },
        { key: 'stages:', text: 'Порядок этапов. Jobs одного stage выполняются параллельно.' },
        { key: 'tags: [k8s]', text: 'По тегам выбирается раннер, который возьмёт job.' },
        { key: 'rules:', text: 'Когда job попадает в пайплайн: для MR, для main, для тега, вручную. Заменяет устаревшие `only/except`.' },
        { key: 'needs: []', text: 'DAG: job стартует сразу, не дожидаясь предыдущих stage.' },
        { key: 'artifacts:', text: '**Артефакты** — результаты job (бинарники, отчёты), передаются следующим jobs и доступны для скачивания.' },
        { key: 'cache:', text: '**Кэш** — ускоряет повторные запуски (зависимости). Ключ по `requirements.txt`: изменились зависимости — новый кэш.' },
        { key: 'environment:', text: 'Окружение в GitLab: история деплоев, ссылка на сервис, защита и откат.' },
        { key: 'when: manual', text: 'Production — по кнопке, только для тегов.' },
      ] },
      { type: 'callout', tone: 'tip', text: '**Артефакт vs кэш**: артефакт — результат, который нужен дальше (и он гарантированно передаётся), кэш — оптимизация, которой может и не быть. Docker-образ в registry — тоже артефакт сборки; его собирают один раз и продвигают по окружениям, а не пересобирают для каждого.' },
    ] },
    { id: 'vars', title: 'Переменные и безопасность', blocks: [
      { type: 'list', items: [
        'Встроенные переменные: `CI_COMMIT_SHA`, `CI_COMMIT_BRANCH`, `CI_REGISTRY_IMAGE`, `CI_PIPELINE_SOURCE`, `CI_JOB_TOKEN`.',
        'Свои — в Settings → CI/CD → Variables: **masked** (скрыта в логах), **protected** (только для защищённых веток/тегов), тип File.',
        'Для доступа в облака — OIDC (`id_tokens`) вместо статичных ключей.',
        'Не давать раннерам privileged-режим без необходимости; сборку образов делать через BuildKit/Kaniko/buildah.',
      ] },
    ] },
  ],
  commands: [{ title: 'Команды', commands: [
    { cmd: 'gitlab-runner register --url https://gitlab.example.com --token glrt-… --executor docker --docker-image alpine', desc: 'Зарегистрировать раннер (токен создаётся в UI).' },
    { cmd: 'gitlab-runner list && gitlab-runner verify', desc: 'Зарегистрированные раннеры и проверка связи с GitLab.' },
    { cmd: 'helm install gitlab-runner gitlab/gitlab-runner -n gitlab-runner -f values.yaml', desc: 'Раннер с Kubernetes executor.' },
    { cmd: 'sudo gitlab-backup create && sudo gitlab-ctl status', desc: 'Бэкап и статус компонентов Omnibus-инсталляции.' },
  ] }],
  pitfalls: [
    { title: 'Job висит в pending', severity: 'warn', symptom: '`This job is stuck because you don\'t have any active runners that can run this job`.', diagnose: ['gitlab-runner verify', '# сравнить tags job с tags раннеров'], fix: 'Нет онлайн-раннера с подходящими тегами, раннер не разрешён для проекта или у него закончились слоты `concurrent`.' },
    { title: 'Protected-переменная пустая', severity: 'warn', symptom: 'В feature-ветке деплой падает: переменная не определена.', diagnose: ['# Settings → CI/CD → Variables: флаг Protected'], fix: 'Protected-переменные доступны только защищённым веткам и тегам — это сделано специально. Деплой production — только из main/тегов.' },
  ],
  checklist: [
    'Опишите пример CI-процесса с момента, когда разработчик запушил изменения.',
    'Чем GitLab отличается от GitLab Runner? Какие бывают executors?',
    'Что такое stages, jobs, rules, needs?',
    'Что такое артефакт и чем он отличается от кэша? Где хранить артефакты сборки?',
    'Как хранить секреты в GitLab CI?',
    'Как переиспользовать пайплайн в нескольких проектах?',
    'Что нужно, чтобы поддерживать self-hosted GitLab?',
  ],
  docs: [
    { title: 'GitLab CI/CD YAML reference', url: 'https://docs.gitlab.com/ci/yaml/' },
    { title: 'GitLab Runner executors', url: 'https://docs.gitlab.com/runner/executors/' },
  ],
  related: ['ci-pipeline', 'git', 'trivy-devsecops', 'deploy-strategies'],
}

const deployStrategies: TopicBody = {
  useCases: [
    'Выкатить новую версию без простоя и с возможностью быстро откатиться.',
    'Проверить рискованное изменение на 5% трафика, прежде чем пускать всех.',
    'Обновить приложение, которое не может работать в двух версиях одновременно.',
  ],
  sections: [
    { id: 'compare', title: 'Стратегии', blocks: [
      { type: 'table', head: ['Стратегия', 'Как', 'Плюсы', 'Минусы'], rows: [
        ['**Recreate**', 'Остановить все старые, запустить новые', 'Просто, нет двух версий одновременно', 'Даунтайм'],
        ['**Rolling update**', 'Заменять экземпляры постепенно', 'Без даунтайма, по умолчанию в Kubernetes', 'Какое-то время работают обе версии, откат тоже постепенный'],
        ['**Blue-green**', 'Поднять новое окружение рядом и переключить трафик целиком', 'Мгновенное переключение и откат', 'Двойные ресурсы на время релиза'],
        ['**Canary**', 'Пустить на новую версию небольшой процент трафика и наблюдать метрики', 'Минимальный риск, проверка на реальных пользователях', 'Нужны метрики и управление трафиком (Ingress, mesh, Argo Rollouts, Flagger)'],
        ['**Feature flags**', 'Код уже выкачен, функция включается флагом', 'Отделяет деплой от релиза, мгновенно выключается', 'Технический долг из старых флагов'],
      ] },
      { type: 'callout', tone: 'warn', text: 'Любая стратегия, где две версии работают одновременно (rolling, canary, blue-green с общей БД), требует **обратно совместимых миграций БД**: сначала добавить колонку, потом начать её использовать, и только в следующем релизе удалить старую (expand → contract).' },
    ] },
    { id: 'zero', title: 'Деплой без даунтайма: чек-лист', blocks: [
      { type: 'list', ordered: true, items: [
        'Несколько экземпляров за балансировщиком.',
        'Health checks: новый экземпляр получает трафик только после готовности (readinessProbe).',
        'Graceful shutdown: приложение обрабатывает SIGTERM, дорабатывает текущие запросы; в Kubernetes — `preStop` и `terminationGracePeriodSeconds`.',
        'Совместимые миграции БД и API.',
        'Автоматический откат по метрикам или хотя бы быстрая ручная команда.',
      ] },
      { type: 'code', lang: 'yaml', title: 'Canary через ingress-nginx', code: `apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: api-canary
  annotations:
    nginx.ingress.kubernetes.io/canary: "true"
    nginx.ingress.kubernetes.io/canary-weight: "10"
spec:
  ingressClassName: nginx
  rules:
    - host: api.example.com
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service: { name: api-v2, port: { number: 80 } }`, explain: [
        { key: 'canary: "true"', text: 'Этот Ingress — дополнение к основному с тем же host.' },
        { key: 'canary-weight: "10"', text: '10% запросов уходит в `api-v2`, остальные — в основную версию. Увеличиваем по мере уверенности.' },
      ] },
    ] },
  ],
  commands: [{ title: 'Kubernetes', commands: [
    { cmd: 'kubectl rollout status deploy/api', desc: 'Дождаться окончания rolling update.' },
    { cmd: 'kubectl rollout undo deploy/api', desc: 'Откатиться на предыдущую ревизию.' },
    { cmd: 'kubectl argo rollouts get rollout api --watch', desc: 'Ход canary в Argo Rollouts.' },
  ] }],
  pitfalls: [
    { title: 'Ошибки 502 при каждом деплое', severity: 'critical', symptom: 'Короткий всплеск ошибок во время релиза.', diagnose: ['kubectl describe deploy api | grep -i -A3 readiness'], fix: 'Нет readinessProbe или graceful shutdown: трафик идёт в ещё не готовые или уже завершающиеся Pod. См. тему Deployment.' },
  ],
  checklist: [
    'Какие стратегии деплоя вы знаете и чем они отличаются?',
    'Как организовать деплой без даунтайма?',
    'Чем blue-green отличается от canary?',
    'Что такое feature flags и зачем они нужны?',
    'Как быть с миграциями БД при деплое без даунтайма?',
    'Как быстро откатить неудачный релиз?',
  ],
  docs: [
    { title: 'Kubernetes: Deployments', url: 'https://kubernetes.io/docs/concepts/workloads/controllers/deployment/' },
    { title: 'Argo Rollouts', url: 'https://argoproj.github.io/argo-rollouts/' },
  ],
  related: ['deployment', 'probes', 'gitops', 'gitlab-ci'],
}

const bundle: Record<string, TopicBody> = {
  'linux-basics': linuxBasics,
  'linux-containers': linuxContainers,
  'linux-network': linuxNetwork,
  'ci-pipeline': ciPipeline,
  'gitlab-ci': gitlabCi,
  'deploy-strategies': deployStrategies,
}
export default bundle
