import type { TopicBody } from '../types'

/* ───────────────────────── Сети ───────────────────────── */

const networkBasics: TopicBody = {
  useCases: [
    'Понять, почему «не работает» и на каком уровне: нет маршрута, закрыт порт или ошибка приложения.',
    'Нарезать VPC на подсети и не пересечься с сетью офиса, VPN и Pod CIDR кластера.',
    'Открыть ровно те порты, которые нужны, в security group / firewall.',
  ],
  sections: [
    { id: 'osi', title: 'Модель OSI и стек TCP/IP', blocks: [
      { type: 'p', text: 'Модель OSI делит сетевое взаимодействие на 7 уровней. На практике пользуются упрощённой моделью **TCP/IP** из 4 уровней, но номера уровней OSI остались в жаргоне: «балансировщик L4», «L7-прокси».' },
      { type: 'table', head: ['OSI', 'TCP/IP', 'Что там', 'Примеры'], rows: [
        ['7 Application', 'Application', 'Данные приложения', 'HTTP, DNS, SSH, SMTP'],
        ['6 Presentation', 'Application', 'Кодирование, шифрование', 'TLS (условно), JSON'],
        ['5 Session', 'Application', 'Сеансы', '—'],
        ['4 Transport', 'Transport', 'Порты, доставка', 'TCP, UDP'],
        ['3 Network', 'Internet', 'IP-адреса, маршрутизация', 'IP, ICMP'],
        ['2 Data Link', 'Link', 'MAC-адреса, кадры', 'Ethernet, ARP, VLAN'],
        ['1 Physical', 'Link', 'Сигнал в кабеле/эфире', 'Витая пара, Wi-Fi'],
      ] },
      { type: 'callout', tone: 'tip', title: 'Как отвечать на собеседовании', text: 'Не нужно заучивать все 7 уровней с подробностями. Достаточно объяснить идею (каждый уровень решает свою задачу и пользуется нижним) и привести примеры: HTTP — L7, TCP/UDP — L4, IP — L3, Ethernet и MAC — L2.' },
    ] },
    { id: 'tcp-udp', title: 'TCP и UDP', blocks: [
      { type: 'compare', items: [
        { title: 'TCP', subtitle: 'надёжный поток', points: ['Устанавливает соединение: 3-way handshake SYN → SYN-ACK → ACK', 'Гарантирует доставку и порядок, повторяет потерянное', 'Контроль потока и перегрузки', 'HTTP/1.1, HTTP/2, SSH, PostgreSQL'] },
        { title: 'UDP', subtitle: 'датаграммы без гарантий', points: ['Без соединения и подтверждений', 'Меньше задержка и накладные расходы', 'Потери и порядок — забота приложения', 'DNS, видео/голос, QUIC (HTTP/3), VPN WireGuard'] },
      ] },
      { type: 'p', text: '**Порт** — номер (0–65535), по которому ОС понимает, какому процессу отдать пакет. Пара «IP + порт» — это **сокет**. Хорошо знать порты: 22 SSH, 53 DNS, 80 HTTP, 443 HTTPS, 5432 PostgreSQL, 6443 Kubernetes API.' },
      { type: 'callout', tone: 'info', text: '`ping` использует **ICMP** — у него нет портов вообще. `traceroute` в Linux по умолчанию шлёт UDP на высокие порты (с флагом `-I` — ICMP), в Windows `tracert` — ICMP. Оба опираются на уменьшение TTL.' },
    ] },
    { id: 'ip', title: 'IP-адреса, маски и подсети', blocks: [
      { type: 'p', text: 'IPv4-адрес — 32 бита. **Маска** показывает, какая часть адреса — сеть, а какая — хост. Запись CIDR `/24` = маска `255.255.255.0`: первые 24 бита — сеть, остальные 8 — хосты (256 адресов, из них 254 для хостов).' },
      { type: 'table', head: ['CIDR', 'Адресов', 'Где встречается'], rows: [
        ['`/32`', '1', 'Один хост, правило firewall'],
        ['`/24`', '256', 'Типичная подсеть'],
        ['`/16`', '65 536', 'VPC целиком, Pod CIDR'],
        ['`/8`', '16,7 млн', '`10.0.0.0/8` — частная сеть'],
      ] },
      { type: 'list', items: [
        '**Частные (RFC 1918)**: `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16` — не маршрутизируются в интернете.',
        '**Публичные** — уникальны в интернете, выдаются провайдером/облаком.',
        '**Loopback** `127.0.0.0/8`, **link-local** `169.254.0.0/16` (через него облака отдают metadata).',
        'По способу доставки: unicast, broadcast (только IPv4), multicast, anycast.',
        'Адрес может быть **статическим** или выдаваться **DHCP**.',
      ] },
      { type: 'p', text: '**Шлюз по умолчанию (default gateway)** — куда отправлять пакеты для всех сетей, которых нет в таблице маршрутизации. Зачем IP, если есть MAC? MAC работает только внутри одного L2-сегмента и не иерархичен — маршрутизировать по нему интернет невозможно.' },
    ] },
    { id: 'nat', title: 'NAT, firewall и прокси', blocks: [
      { type: 'list', items: [
        '**NAT** подменяет адреса в пакетах. **SNAT/masquerade** — много хостов из частной сети выходят в интернет через один публичный IP (так работает домашний роутер и NAT Gateway в облаке). **DNAT / port forwarding** — входящий трафик на публичный IP:порт пробрасывается на внутренний хост.',
        '**Firewall** фильтрует трафик по правилам (адрес, порт, протокол). **Stateful** помнит соединения и автоматически пропускает ответы; **stateless** проверяет каждый пакет отдельно (так работают облачные NACL). В Linux — iptables/nftables, в облаке — security groups.',
        '**Прокси** — посредник между клиентом и сервером. **Forward proxy** стоит перед клиентами (корпоративный выход в интернет), **reverse proxy** — перед серверами (nginx, балансировщик): TLS, маршрутизация, кэш.',
      ] },
      { type: 'code', lang: 'bash', title: 'Проброс порта и NAT на Linux', code: `# разрешить маршрутизацию
sysctl -w net.ipv4.ip_forward=1

# выход внутренней сети в интернет через eth0
iptables -t nat -A POSTROUTING -s 10.0.0.0/24 -o eth0 -j MASQUERADE

# внешний :8080 → внутренний 10.0.0.5:80
iptables -t nat -A PREROUTING -i eth0 -p tcp --dport 8080 -j DNAT --to-destination 10.0.0.5:80`, explain: [
        { key: 'ip_forward', text: 'Без этого Linux не пересылает пакеты между интерфейсами.' },
        { key: 'POSTROUTING', text: 'SNAT делается на выходе — после выбора маршрута.' },
        { key: 'PREROUTING', text: 'DNAT делается на входе — до выбора маршрута, чтобы пакет ушёл на новый адрес.' },
      ] },
    ] },
  ],
  commands: [{ title: 'Базовая диагностика', commands: [
    { cmd: 'ip -br addr && ip route', desc: 'Адреса интерфейсов и таблица маршрутов (`default via …` — шлюз).' },
    { cmd: 'ss -tulpn', desc: 'Какие порты слушаются и каким процессом.' },
    { cmd: 'ping -c 3 10.0.1.10', desc: 'Доступен ли хост по ICMP (может быть запрещён firewall — это ещё не значит, что хост лежит).' },
    { cmd: 'nc -zv db.local 5432', desc: 'Открыт ли TCP-порт на удалённом хосте. Без nc: `timeout 2 bash -c "</dev/tcp/db.local/5432"`.' },
    { cmd: 'traceroute -n example.com', desc: 'Через какие маршрутизаторы идёт путь и где он обрывается.' },
    { cmd: 'ipcalc 10.20.0.0/22', desc: 'Посчитать диапазон, маску и broadcast подсети.' },
  ] }],
  pitfalls: [
    { title: 'Пересечение подсетей', severity: 'critical', symptom: 'После подключения VPN или peering часть сервисов стала недоступна.', diagnose: ['ip route', 'ip route get 10.96.0.10'], fix: 'Две сети с одинаковым диапазоном нельзя связать маршрутизацией. Планировать адресацию заранее: отдельные диапазоны под офис, VPC каждого окружения, Pod CIDR и Service CIDR Kubernetes.' },
    { title: 'Connection refused vs timeout', severity: 'warn', symptom: 'Не удаётся подключиться к сервису.', diagnose: ['nc -zv host 8080', 'ss -tlnp | grep 8080   # на сервере'], fix: '**Refused** — хост доступен, но порт никто не слушает (сервис упал или слушает 127.0.0.1). **Timeout** — пакеты теряются: firewall/security group, маршрут, хост выключен.' },
  ],
  checklist: [
    'Что такое модель OSI? Назовите уровни и приведите пример протокола на каждом из ключевых (L2, L3, L4, L7).',
    'Чем отличаются TCP и UDP? Когда что используют?',
    'Что такое маска подсети? Сколько адресов в сети /24?',
    'Какие диапазоны частных IP-адресов вы знаете?',
    'Что такое NAT и зачем он нужен?',
    'Что такое firewall? Чем stateful отличается от stateless?',
    'На каком порту и протоколе работает ping?',
    'Что такое прокси и reverse proxy?',
  ],
  docs: [
    { title: 'RFC 1918 — частные сети', url: 'https://datatracker.ietf.org/doc/html/rfc1918' },
    { title: 'Cloudflare Learning: OSI model', url: 'https://www.cloudflare.com/learning/ddos/glossary/open-systems-interconnection-model-osi/' },
  ],
  related: ['dns-http-tls', 'linux-network', 'cloud-basics', 'service'],
}

const dnsHttpTls: TopicBody = {
  useCases: [
    'Классический вопрос собеседования: «что происходит, когда вы вводите google.com в браузере?»',
    'Выпуск и продление TLS-сертификатов (Let’s Encrypt, cert-manager), разбор ошибок сертификатов.',
    'Миграция сайта на новый IP без простоя через управление TTL записей DNS.',
  ],
  sections: [
    { id: 'browser', title: 'Что происходит, когда вы вводите адрес в браузере', blocks: [
      { type: 'steps', items: [
        { title: 'DNS', text: 'Браузер ищет IP в своём кэше, затем ОС (`/etc/hosts`, кэш), затем рекурсивный резолвер (провайдера, 8.8.8.8). Резолвер идёт от корневых серверов → `.com` → авторитетный сервер `google.com` и возвращает A/AAAA-запись.' },
        { title: 'TCP', text: 'Браузер открывает TCP-соединение на IP:443 — тройное рукопожатие SYN, SYN-ACK, ACK. (В HTTP/3 вместо TCP — QUIC поверх UDP.)' },
        { title: 'TLS', text: 'Клиент и сервер договариваются о версии и шифрах, сервер присылает сертификат, клиент проверяет цепочку до доверенного CA и имя домена, стороны вырабатывают общий симметричный ключ.' },
        { title: 'HTTP', text: 'Браузер отправляет `GET /` с заголовками (Host, Cookie, User-Agent). На стороне сервиса запрос проходит балансировщик, reverse proxy, приложение.' },
        { title: 'Ответ и рендер', text: 'Сервер отвечает кодом (200, 301…) и HTML. Браузер парсит его, догружает CSS/JS/картинки (часто по тому же соединению), строит страницу.' },
      ] },
      { type: 'callout', tone: 'tip', text: 'На собеседовании хорошо начать с короткой схемы (DNS → TCP → TLS → HTTP → рендер), а потом углубиться туда, куда спросят. Это ценится больше, чем пересказ одного шага во всех деталях.' },
    ] },
    { id: 'dns', title: 'DNS', blocks: [
      { type: 'table', head: ['Запись', 'Назначение'], rows: [
        ['`A` / `AAAA`', 'Имя → IPv4 / IPv6'],
        ['`CNAME`', 'Псевдоним на другое имя'],
        ['`MX`', 'Почтовые серверы домена'],
        ['`TXT`', 'Произвольный текст: SPF, проверка владения доменом'],
        ['`NS`', 'Какие серверы авторитетны для зоны'],
        ['`PTR`', 'Обратная запись: IP → имя'],
      ] },
      { type: 'p', text: '**Рекурсивный** запрос: клиент просит резолвер «найди ответ полностью», и тот сам обходит иерархию. **Итеративный**: сервер отвечает «не знаю, спроси вот этот сервер». **TTL** — сколько секунд запись можно кэшировать. Перед миграцией IP TTL заранее снижают (например, до 60 с), чтобы переключение разошлось быстро.' },
    ] },
    { id: 'https', title: 'HTTP и HTTPS', blocks: [
      { type: 'table', head: ['Код', 'Смысл', 'Пример'], rows: [
        ['2xx', 'Успех', '200 OK, 201 Created, 204 No Content'],
        ['3xx', 'Перенаправление', '301 навсегда, 302 временно, 304 Not Modified'],
        ['4xx', 'Ошибка клиента', '400, 401 не аутентифицирован, 403 нет прав, 404, 429 rate limit'],
        ['5xx', 'Ошибка сервера', '500, 502 Bad Gateway, 503 недоступен, 504 Gateway Timeout'],
      ] },
      { type: 'p', text: '**HTTPS** = HTTP внутри TLS. Асимметричная криптография (ключевая пара сервера, сертификат) нужна, чтобы проверить подлинность сервера и безопасно договориться о ключе; сами данные шифруются быстрым симметричным шифром (AES, ChaCha20). **Сертификат** связывает домен с публичным ключом и подписан центром сертификации (CA), которому доверяет браузер.' },
      { type: 'callout', tone: 'info', text: '502 — прокси получил от бэкенда некорректный ответ или соединение сбросилось; 503 — бэкенда нет / перегружен; 504 — прокси не дождался ответа бэкенда. Эти три кода часто спрашивают в связке с nginx и Ingress.' },
    ] },
  ],
  commands: [{ title: 'DNS и HTTP из консоли', commands: [
    { cmd: 'dig +short example.com A', desc: 'IP-адреса домена.' },
    { cmd: 'dig +trace example.com', desc: 'Пройти резолвинг от корня — видно всю иерархию.' },
    { cmd: 'dig @8.8.8.8 example.com', desc: 'Спросить конкретный резолвер (сравнить с локальным).' },
    { cmd: 'curl -sv https://example.com -o /dev/null', desc: 'Подробности соединения: IP, TLS, заголовки запроса и ответа.' },
    { cmd: 'curl -w "dns:%{time_namelookup} tcp:%{time_connect} tls:%{time_appconnect} total:%{time_total}\\n" -so /dev/null https://example.com', desc: 'Где теряется время: DNS, TCP, TLS или сервер.' },
    { cmd: 'openssl s_client -connect example.com:443 -servername example.com </dev/null | openssl x509 -noout -dates -subject -issuer', desc: 'Срок действия, владелец и издатель сертификата.' },
  ] }],
  pitfalls: [
    { title: 'Истёк сертификат', severity: 'critical', symptom: 'Браузеры показывают ошибку, API-клиенты падают с `certificate has expired`.', diagnose: ['openssl s_client -connect api.example.com:443 </dev/null | openssl x509 -noout -enddate'], fix: 'Автоматизировать выпуск и продление (certbot, cert-manager), поставить алерт на срок < 14 дней (blackbox exporter `probe_ssl_earliest_cert_expiry`).' },
    { title: 'Неполная цепочка сертификатов', severity: 'warn', symptom: 'В браузере работает, а `curl` и мобильные клиенты ругаются на `unable to get local issuer certificate`.', diagnose: ['openssl s_client -connect api.example.com:443 -showcerts </dev/null'], fix: 'Сервер должен отдавать fullchain (сертификат + промежуточные CA), а не только свой сертификат.' },
  ],
  checklist: [
    'Что происходит, когда вы набираете google.com в браузере? Расскажите по шагам.',
    'Что такое DNS? Какие типы записей вы знаете?',
    'Чем рекурсивный DNS-запрос отличается от итеративного? Что такое TTL?',
    'Как работает HTTPS и зачем нужен сертификат?',
    'Чем отличаются коды 4xx и 5xx? Что означают 502, 503, 504?',
    'Как перенести сайт на новый IP, чтобы пользователи не заметили?',
  ],
  docs: [
    { title: 'MDN: An overview of HTTP', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview' },
    { title: 'Cloudflare: What happens in a TLS handshake', url: 'https://www.cloudflare.com/learning/ssl/what-happens-in-a-tls-handshake/' },
  ],
  related: ['network-basics', 'dns', 'ingress', 'linux-network'],
}

/* ───────────────────────── Облака ───────────────────────── */

const cloudBasics: TopicBody = {
  useCases: [
    'Развернуть окружение проекта в AWS, Yandex Cloud, GCP или Azure: сеть, виртуалки, базы, Kubernetes.',
    'Выбрать между своей инфраструктурой, managed-сервисом и SaaS.',
    'Выдать команде доступ к облаку без раздачи root-ключей.',
  ],
  sections: [
    { id: 'models', title: 'IaaS, PaaS, SaaS', blocks: [
      { type: 'table', head: ['Модель', 'Что даёт облако', 'Что остаётся вам', 'Примеры'], rows: [
        ['**IaaS**', 'Виртуальные машины, диски, сети', 'ОС, обновления, рантайм, приложение', 'EC2, Compute Cloud, GCE'],
        ['**PaaS**', 'Платформа для запуска кода/данных', 'Код и конфигурация', 'Managed PostgreSQL, Managed Kubernetes, Heroku'],
        ['**SaaS**', 'Готовое приложение', 'Только использование', 'GitLab.com, Gmail, Grafana Cloud'],
      ] },
      { type: 'p', text: 'Чем выше уровень, тем меньше рутины, но меньше и контроля. Модель **shared responsibility**: облако отвечает за безопасность «самого облака» (железо, гипервизор), вы — за то, что внутри (настройки доступа, данные, открытые порты).' },
    ] },
    { id: 'regions', title: 'Регионы, зоны и сеть (VPC)', blocks: [
      { type: 'list', items: [
        '**Регион** — географическая площадка (eu-central-1, ru-central1). **Зона доступности (AZ)** — отдельный ЦОД внутри региона. Для отказоустойчивости ресурсы разносят минимум по 2–3 зонам.',
        '**VPC** — ваша изолированная виртуальная сеть в облаке с собственным диапазоном адресов.',
        '**Подсети**: публичные (есть маршрут в Internet Gateway, там балансировщики и bastion) и приватные (базы, приложения; в интернет — через NAT Gateway).',
        '**Route tables**, **Security Groups** (stateful firewall на уровне инстанса), **NACL** (stateless на уровне подсети).',
        'Связь между сетями: peering, VPN, Transit Gateway / Cloud Interconnect.',
      ] },
      { type: 'code', lang: 'text', title: 'Типичная VPC', code: `VPC 10.10.0.0/16
├── public-a  10.10.0.0/24   ─ ALB, NAT GW, bastion   → Internet Gateway
├── public-b  10.10.1.0/24
├── private-a 10.10.10.0/24  ─ k8s-ноды, приложения   → NAT GW
├── private-b 10.10.11.0/24
├── db-a      10.10.20.0/24  ─ managed PostgreSQL     (без выхода в интернет)
└── db-b      10.10.21.0/24` },
    ] },
    { id: 'iam', title: 'IAM и доступ команды', blocks: [
      { type: 'p', text: '**IAM** определяет, кто (пользователь, группа, сервисный аккаунт/роль) что может делать с какими ресурсами. Правила хорошего тона:' },
      { type: 'list', items: [
        'Никто не работает под root-аккаунтом; на нём MFA и ключи не создаются.',
        'Люди входят через **SSO** (Google, Okta, Keycloak) и получают роли по группам.',
        'Сервисам и CI — роли с короткоживущими токенами (assume role, OIDC-федерация), а не статичные ключи.',
        'Принцип наименьших привилегий и отдельные аккаунты/папки под prod и dev.',
      ] },
    ] },
    { id: 'managed', title: 'Managed-сервисы и деньги', blocks: [
      { type: 'compare', items: [
        { title: 'Managed Kubernetes (EKS, GKE, Yandex MKS)', points: ['Control plane обслуживает провайдер: etcd, обновления, HA', 'Интеграция с балансировщиками, дисками, IAM', 'Вы платите и за ноды, и (часто) за control plane'] },
        { title: 'Self-hosted (kubeadm, k3s, RKE2)', points: ['Полный контроль и on-prem', 'Сами делаете бэкапы etcd, обновления, сертификаты', 'Нужна экспертиза и время команды'] },
      ] },
      { type: 'list', items: [
        'Экономия: правильный размер инстансов, автоскейлинг, **spot/preemptible** ВМ для stateless и CI, резервирование (reserved/savings plans) для постоянной нагрузки.',
        'Неочевидные расходы: исходящий трафик, NAT Gateway, забытые диски и снапшоты, логи.',
        'Теги/лейблы на всех ресурсах — чтобы понимать, какой проект сколько стоит.',
      ] },
    ] },
  ],
  commands: [{ title: 'CLI облаков', commands: [
    { cmd: 'aws sts get-caller-identity', desc: 'AWS: под кем я сейчас работаю.' },
    { cmd: 'aws ec2 describe-instances --filters Name=tag:env,Values=prod --query "Reservations[].Instances[].InstanceId"', desc: 'Найти инстансы по тегу.' },
    { cmd: 'yc compute instance list', desc: 'Yandex Cloud: список ВМ.' },
    { cmd: 'aws eks update-kubeconfig --name prod --region eu-central-1', desc: 'Получить kubeconfig managed-кластера.' },
  ] }],
  pitfalls: [
    { title: 'Ключи в публичном репозитории', severity: 'critical', symptom: 'Внезапный счёт за сотни майнинговых ВМ.', diagnose: ['gitleaks detect --source .', '# CloudTrail / Audit Trails: кто создал ресурсы'], fix: 'Немедленно отозвать ключи, удалить ресурсы, включить бюджеты и алерты биллинга. Дальше — только короткоживущие креды и сканирование секретов в CI.' },
    { title: 'База доступна из интернета', severity: 'critical', symptom: 'Security group пропускает 0.0.0.0/0 на 5432.', diagnose: ['aws ec2 describe-security-groups --query "SecurityGroups[?IpPermissions[?IpRanges[?CidrIp==\'0.0.0.0/0\']]].GroupId"'], fix: 'Базы — только в приватных подсетях, доступ по security group приложения; администраторам — через bastion или VPN.' },
  ],
  checklist: [
    'Чем отличаются IaaS, PaaS и SaaS? Приведите примеры.',
    'Что такое регион и зона доступности? Как сделать сервис отказоустойчивым в облаке?',
    'Что такое VPC и из каких компонентов она состоит?',
    'Чем публичная подсеть отличается от приватной? Как приватная выходит в интернет?',
    'Как организовать доступ команды к облаку? Что такое IAM и SSO?',
    'Чем managed Kubernetes отличается от self-hosted?',
    'Как сэкономить на облаке?',
  ],
  docs: [
    { title: 'AWS: What is Amazon VPC', url: 'https://docs.aws.amazon.com/vpc/latest/userguide/what-is-amazon-vpc.html' },
    { title: 'Yandex Cloud: документация', url: 'https://yandex.cloud/ru/docs' },
  ],
  related: ['terraform', 'network-basics', 'secrets-management', 'autoscaling'],
}

/* ───────────────────────── IaC ───────────────────────── */

const terraform: TopicBody = {
  useCases: [
    'Создание инфраструктуры кодом: VPC, ВМ, managed-базы, Kubernetes-кластеры, DNS-записи.',
    'Одинаковые dev / stage / prod из одних модулей с разными переменными.',
    'Review изменений инфраструктуры через merge request и `terraform plan` в CI.',
  ],
  sections: [
    { id: 'iac', title: 'Infrastructure as Code', blocks: [
      { type: 'p', text: '**IaC** — описание инфраструктуры в коде, который хранится в Git и применяется автоматически. Какие проблемы решает:' },
      { type: 'list', items: [
        '**Воспроизводимость**: окружение можно поднять заново за минуты, а не вспоминать, что кликали в консоли.',
        '**История и review**: каждое изменение — коммит, его можно обсудить и откатить.',
        '**Нет configuration drift**: реальность сверяется с кодом.',
        '**Масштаб**: десять одинаковых окружений из одного модуля.',
      ] },
      { type: 'compare', items: [
        { title: 'Terraform / OpenTofu', subtitle: 'provisioning', points: ['Создаёт ресурсы через API облаков', 'Декларативный: описываете результат', 'Хранит state'] },
        { title: 'Ansible', subtitle: 'configuration management', points: ['Настраивает уже созданные серверы', 'Процедурные шаги, но идемпотентные модули', 'Без state и агентов — по SSH'] },
      ] },
      { type: 'callout', tone: 'info', text: 'OpenTofu — open-source форк Terraform (после смены лицензии Terraform на BSL в 2023). Синтаксис и команды совместимы: `tofu plan` вместо `terraform plan`.' },
    ] },
    { id: 'code', title: 'Провайдеры, ресурсы, переменные', blocks: [
      { type: 'code', lang: 'hcl', title: 'main.tf', code: `terraform {
  required_version = ">= 1.10"
  required_providers {
    aws = { source = "hashicorp/aws", version = "~> 5.0" }
  }
  backend "s3" {
    bucket       = "acme-tf-state"
    key          = "prod/network.tfstate"
    region       = "eu-central-1"
    use_lockfile = true
  }
}

provider "aws" {
  region = var.region
}

variable "region" {
  type    = string
  default = "eu-central-1"
}

module "vpc" {
  source  = "terraform-aws-modules/vpc/aws"
  version = "5.8.1"
  name    = "prod"
  cidr    = "10.10.0.0/16"
  azs             = ["eu-central-1a", "eu-central-1b"]
  public_subnets  = ["10.10.0.0/24", "10.10.1.0/24"]
  private_subnets = ["10.10.10.0/24", "10.10.11.0/24"]
  enable_nat_gateway = true
}

resource "aws_security_group" "api" {
  name   = "api"
  vpc_id = module.vpc.vpc_id
}

output "vpc_id" {
  value = module.vpc.vpc_id
}`, explain: [
        { key: 'required_providers', text: '**Provider** — плагин, который умеет говорить с API конкретной платформы (AWS, Yandex Cloud, Kubernetes, GitLab). Версия зафиксирована.' },
        { key: 'backend "s3"', text: 'Remote backend: state лежит в общем бакете, а не на ноутбуке. Вся команда работает с одним state.' },
        { key: 'use_lockfile', text: 'Блокировка state: два `apply` одновременно не испортят его (раньше для этого использовали DynamoDB).' },
        { key: 'variable "region"', text: 'Входные переменные — значения задаются через `*.tfvars`, `-var` или `TF_VAR_region`.' },
        { key: 'module "vpc"', text: '**Модуль** — переиспользуемый набор ресурсов с входами и выходами. Версия модуля фиксируется так же, как версия провайдера.' },
        { key: 'module.vpc.vpc_id', text: 'Ссылка на выход модуля создаёт неявную зависимость — Terraform сам строит граф и порядок создания.' },
        { key: 'output', text: 'Выходные значения: их видно после apply и могут использовать другие конфигурации.' },
      ] },
    ] },
    { id: 'state', title: 'State и жизненный цикл', blocks: [
      { type: 'p', text: '**State** — файл, где Terraform запоминает соответствие «ресурс в коде ↔ реальный объект в облаке» и его атрибуты. Без state Terraform не знает, что уже создано, и попытается создать всё заново.' },
      { type: 'steps', items: [
        { title: 'terraform init', text: 'Скачать провайдеры и модули, подключить backend.' },
        { title: 'terraform plan', text: 'Сравнить код, state и реальность; показать, что будет создано (+), изменено (~), пересоздано (-/+) и удалено (-).' },
        { title: 'terraform apply', text: 'Применить план. В CI — `plan -out=tfplan`, review, затем `apply tfplan`.' },
        { title: 'terraform destroy', text: 'Удалить всё, что описано в конфигурации.' },
      ] },
      { type: 'list', items: [
        'State содержит **секреты** (пароли БД и т.п.) — хранить в зашифрованном бакете с ограниченным доступом, не коммитить в Git.',
        'Окружения разделяют **отдельными директориями/state** (`envs/dev`, `envs/prod`) или workspaces. Отдельные state = меньше радиус поражения.',
        'Большую инфраструктуру делят на несколько state: сеть, Kubernetes, базы — и связывают через outputs / `terraform_remote_state` или data sources.',
        'Ресурс, созданный руками, можно взять под управление через `import`.',
      ] },
    ] },
  ],
  commands: [{ title: 'Повседневные команды', commands: [
    { cmd: 'terraform fmt -recursive && terraform validate', desc: 'Форматирование и проверка синтаксиса (первый шаг в CI).' },
    { cmd: 'terraform plan -out=tfplan', desc: 'План, сохранённый в файл — применится ровно он.' },
    { cmd: 'terraform apply tfplan', desc: 'Применить сохранённый план.' },
    { cmd: 'terraform state list', desc: 'Какие ресурсы есть в state.' },
    { cmd: 'terraform import aws_s3_bucket.logs acme-logs', desc: 'Взять существующий ресурс под управление (или блок `import {}` в коде).' },
    { cmd: 'terraform plan -refresh-only', desc: 'Показать drift — что изменили в облаке руками.' },
  ] }],
  pitfalls: [
    { title: 'Неожиданное пересоздание ресурса', severity: 'critical', symptom: 'В plan стоит `-/+ must be replaced` у базы или диска.', diagnose: ['terraform plan | grep -B2 -A10 "must be replaced"'], fix: 'Внимательно читать plan перед apply. Изменение «неизменяемого» атрибута (имя, зона, тип диска) пересоздаёт ресурс. Для критичных ресурсов — `lifecycle { prevent_destroy = true }`; переименование в коде — через блок `moved {}`.' },
    { title: 'State lock завис', severity: 'warn', symptom: '`Error acquiring the state lock`.', diagnose: ['# убедиться, что никто не выполняет apply прямо сейчас'], fix: 'Если процесс точно умер — `terraform force-unlock <LOCK_ID>`. Никогда не снимать блокировку, если apply ещё идёт.' },
  ],
  checklist: [
    'Что такое Infrastructure as Code и какие проблемы он решает?',
    'Что такое Terraform? Чем он отличается от Ansible?',
    'Что такое provider, resource и module?',
    'Что такое state? Где его хранить и почему не в Git?',
    'Что делают terraform plan и apply?',
    'Как организовать несколько окружений (dev/stage/prod) в Terraform?',
    'Что будет, если кто-то изменит ресурс руками в консоли облака?',
  ],
  lab: { goal: 'описать инфраструктуру кодом и пережить drift.', steps: [
    'Через провайдер `kreuzwerker/docker` (без облака) создать сеть и контейнер nginx.',
    'Вынести порт и имя в переменные, вывести URL через output.',
    'Изменить контейнер вручную (`docker rm -f`) и посмотреть `terraform plan`.',
    'Перенести state в remote backend (S3-совместимый бакет, например MinIO).',
  ] },
  docs: [
    { title: 'Terraform docs', url: 'https://developer.hashicorp.com/terraform/docs' },
    { title: 'OpenTofu', url: 'https://opentofu.org/docs/' },
  ],
  related: ['ansible', 'cloud-basics', 'gitlab-ci', 'gitops'],
}

const ansible: TopicBody = {
  useCases: [
    'Подготовка серверов: пакеты, пользователи, SSH, sysctl, Docker, node-exporter.',
    'Одинаковая настройка десятков машин и раскатка конфигов nginx/приложений.',
    'Разовые операции по всему парку: «перезапусти сервис на всех нодах», «узнай версию ядра».',
  ],
  sections: [
    { id: 'how', title: 'Как работает Ansible', blocks: [
      { type: 'list', items: [
        '**Agentless**: на управляемых хостах нужен только SSH и Python. Control node подключается и выполняет модули.',
        '**Inventory** — список хостов и групп (статический файл или динамический из облака).',
        '**Playbook** — YAML со списком plays: на каких хостах какие **tasks** выполнить.',
        '**Модуль** — единица работы: `apt`, `copy`, `template`, `systemd`, `user`. Модули **идемпотентны**: повторный запуск ничего не меняет, если состояние уже нужное.',
        '**Роль** — переиспользуемый пакет задач, шаблонов, переменных и handlers (`roles/nginx/...`).',
        '**Handler** — задача, которая запускается только по уведомлению `notify` (например, reload nginx после изменения конфига).',
      ] },
    ] },
    { id: 'playbook', title: 'Пример playbook', blocks: [
      { type: 'code', lang: 'yaml', title: 'inventory.ini', code: `[web]
web-1 ansible_host=10.10.10.11
web-2 ansible_host=10.10.10.12

[web:vars]
ansible_user=deploy` },
      { type: 'code', lang: 'yaml', title: 'site.yml', code: `- name: Настроить веб-серверы
  hosts: web
  become: true
  vars:
    nginx_port: 80
  tasks:
    - name: Установить nginx
      ansible.builtin.apt:
        name: nginx
        state: present
        update_cache: true

    - name: Конфиг сайта
      ansible.builtin.template:
        src: site.conf.j2
        dest: /etc/nginx/conf.d/site.conf
      notify: reload nginx

    - name: nginx запущен и в автозагрузке
      ansible.builtin.systemd:
        name: nginx
        state: started
        enabled: true

  handlers:
    - name: reload nginx
      ansible.builtin.systemd:
        name: nginx
        state: reloaded`, explain: [
        { key: 'hosts: web', text: 'Play выполняется на группе `web` из inventory.' },
        { key: 'become: true', text: 'Выполнять задачи через sudo.' },
        { key: 'state: present', text: 'Декларация состояния: «пакет должен быть установлен». Если уже стоит — задача `ok`, а не `changed`.' },
        { key: 'template:', text: 'Jinja2-шаблон: переменные `{{ nginx_port }}` подставляются для каждого хоста.' },
        { key: 'notify: reload nginx', text: 'Handler сработает один раз в конце play, и только если конфиг реально изменился.' },
      ] },
      { type: 'callout', tone: 'tip', text: 'Секреты в Ansible шифруют через **ansible-vault** (`ansible-vault encrypt_string`) или берут из внешнего хранилища (HashiCorp Vault lookup).' },
    ] },
  ],
  commands: [{ title: 'Команды', commands: [
    { cmd: 'ansible all -i inventory.ini -m ping', desc: 'Проверить SSH-доступ и Python на всех хостах.' },
    { cmd: 'ansible web -i inventory.ini -a "uptime"', desc: 'Ad-hoc команда на группе хостов.' },
    { cmd: 'ansible-playbook -i inventory.ini site.yml --check --diff', desc: 'Dry-run: что изменится, с диффом файлов.' },
    { cmd: 'ansible-playbook -i inventory.ini site.yml --limit web-1 --tags nginx', desc: 'Запустить только на одном хосте и только задачи с тегом.' },
    { cmd: 'ansible web -i inventory.ini -m setup -a "filter=ansible_default_ipv4"', desc: 'Факты о хосте, например default gateway и IP.' },
    { cmd: 'ansible-galaxy role init roles/nginx', desc: 'Скелет роли.' },
  ] }],
  pitfalls: [
    { title: 'Неидемпотентные shell-задачи', severity: 'warn', symptom: 'Каждый запуск показывает `changed`, повторный запуск ломает конфиг (строка дописывается снова).', diagnose: ['ansible-playbook site.yml --check --diff'], fix: 'Использовать специализированные модули (`lineinfile`, `template`, `apt`) вместо `shell`; для команд — `creates:`/`changed_when:`.' },
  ],
  checklist: [
    'Что такое Ansible и как он работает? Нужен ли агент на сервере?',
    'Что такое inventory, playbook, task, role, handler?',
    'Что такое идемпотентность и почему это важно?',
    'Чем Ansible отличается от Terraform? Когда что использовать?',
    'Как хранить секреты в Ansible?',
    'Как проверить, что изменит playbook, не применяя его?',
  ],
  docs: [
    { title: 'Ansible docs', url: 'https://docs.ansible.com/' },
    { title: 'Ansible best practices', url: 'https://docs.ansible.com/ansible/latest/tips_tricks/ansible_tips_tricks.html' },
  ],
  related: ['terraform', 'linux-basics', 'secrets-management'],
}

const bundle: Record<string, TopicBody> = {
  'network-basics': networkBasics,
  'dns-http-tls': dnsHttpTls,
  'cloud-basics': cloudBasics,
  terraform,
  ansible,
}
export default bundle
