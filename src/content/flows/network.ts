import type { Flow } from '../types'

export const httpRequest: Flow = {
  id: 'http-request',
  title: 'HTTP-запрос до Pod',
  summary: 'Путь запроса пользователя: DNS, облачный балансировщик, Ingress Controller с TLS, выбор endpoint и ответ.',
  section: 'k8s-networking',
  level: 'middle',
  actors: [
    { id: 'browser', label: 'Браузер', sub: 'shop.example.com', kind: 'client', x: 110, y: 100 },
    { id: 'dns', label: 'Публичный DNS', sub: 'Route 53 / Cloudflare', kind: 'external', x: 110, y: 330 },
    { id: 'lb', label: 'Cloud LB', sub: '203.0.113.10', kind: 'external', x: 390, y: 100, topic: 'service' },
    { id: 'ing', label: 'ingress-nginx', sub: 'Pod на worker-1', kind: 'net', x: 660, y: 100, topic: 'ingress' },
    { id: 'eps', label: 'EndpointSlice', sub: 'Service api', kind: 'net', x: 660, y: 330, topic: 'service' },
    { id: 'api', label: 'kube-apiserver', kind: 'control', x: 390, y: 330, topic: 'api-server' },
    { id: 'pod', label: 'Pod api', sub: '10.244.2.9:8000', kind: 'node', x: 890, y: 330, topic: 'pod' },
  ],
  steps: [
    {
      from: 'browser', to: 'dns', kind: 'request', label: 'A? shop.example.com',
      title: 'DNS-запрос',
      text: 'Браузер разрешает имя. Запись указывает на внешний адрес балансировщика. В Kubernetes её часто создаёт **external-dns** по аннотациям Ingress/Service.',
      payload: { lang: 'bash', code: 'dig +short shop.example.com\n203.0.113.10' },
    },
    {
      from: 'dns', to: 'browser', kind: 'response', label: '203.0.113.10',
      title: 'Ответ: IP балансировщика',
      text: 'Адрес принадлежит облачному L4-балансировщику, созданному для Service `ingress-nginx-controller` типа `LoadBalancer`.',
    },
    {
      from: 'browser', to: 'lb', kind: 'request', label: 'TCP :443 · TLS ClientHello',
      title: 'Соединение с балансировщиком',
      text: 'Устанавливается TCP-соединение на 443 и начинается TLS-рукопожатие. В ClientHello передаётся **SNI** `shop.example.com` — по нему Ingress Controller выберет сертификат. L4-балансировщик TLS не расшифровывает.',
    },
    {
      from: 'lb', to: 'ing', kind: 'request', label: 'forward → ingress Pod',
      title: 'Балансировщик передаёт трафик в кластер',
      text: 'LB шлёт трафик на NodePort нод или напрямую на Pod (в облаках с VPC-native сетью). С `externalTrafficPolicy: Local` сохраняется реальный IP клиента и нет лишнего хопа между нодами, но трафик идёт только на ноды, где есть Pod контроллера.',
      fields: [
        { name: 'Service type', value: 'LoadBalancer' },
        { name: 'externalTrafficPolicy', value: 'Local', note: 'сохраняет source IP' },
      ],
    },
    {
      from: 'ing', to: 'ing', kind: 'internal', label: 'TLS termination · route match',
      title: 'Ingress Controller: TLS и маршрутизация',
      text: 'nginx расшифровывает TLS, используя сертификат из Secret `shop-tls` (обычно выписан cert-manager). Затем ищет правило по **host** и **path** и находит backend — Service `api` порт 80.',
      payload: { lang: 'yaml', code: 'apiVersion: networking.k8s.io/v1\nkind: Ingress\nmetadata:\n  name: shop\n  annotations:\n    cert-manager.io/cluster-issuer: letsencrypt\nspec:\n  ingressClassName: nginx\n  tls:\n    - hosts: [shop.example.com]\n      secretName: shop-tls\n  rules:\n    - host: shop.example.com\n      http:\n        paths:\n          - path: /api\n            pathType: Prefix\n            backend:\n              service:\n                name: api\n                port:\n                  number: 80' },
    },
    {
      from: 'api', to: 'eps', kind: 'watch', label: 'ready endpoints',
      title: 'Контроллер знает адреса готовых Pod',
      text: 'Ingress Controller заранее подписан через API на Ingress, Service и EndpointSlice и держит в памяти список **готовых** endpoints. Ключевой нюанс: ingress-nginx по умолчанию проксирует **напрямую на IP Pod**, минуя ClusterIP и kube-proxy.',
    },
    {
      from: 'eps', to: 'ing', kind: 'watch', label: '10.244.2.9:8000, 10.244.1.17:8000',
      title: 'Выбор upstream',
      text: 'Из списка выбирается endpoint (round-robin или EWMA). Pod с проваленной readinessProbe в списке отсутствуют — поэтому неправильная readiness даёт 503, а её отсутствие — 502 при деплое.',
    },
    {
      from: 'ing', to: 'pod', kind: 'request', label: 'GET /api/cart HTTP/1.1',
      title: 'Запрос уходит в Pod',
      text: 'Внутри кластера запрос обычно идёт по HTTP (TLS терминирован на Ingress; mTLS между сервисами — задача service mesh). Контроллер добавляет заголовки с исходным клиентом и ID запроса.',
      payload: { lang: 'text', code: 'GET /api/cart HTTP/1.1\nHost: shop.example.com\nX-Forwarded-For: 198.51.100.23\nX-Forwarded-Proto: https\nX-Request-ID: 6f1c0e2a9b…' },
    },
    {
      from: 'pod', to: 'pod', kind: 'internal', label: 'обработка запроса',
      title: 'Приложение обрабатывает запрос',
      text: 'Приложение слушает `0.0.0.0:8000` (не `127.0.0.1`! — иначе трафик извне Pod не дойдёт). Логи пишет в stdout — их соберёт агент на ноде.',
    },
    {
      from: 'pod', to: 'ing', kind: 'response', label: '200 OK · 34 ms',
      title: 'Ответ возвращается контроллеру',
      text: 'Ingress Controller пишет access log с upstream-адресом и временем ответа — это главный источник метрик ошибок 5xx и latency на входе.',
      payload: { lang: 'text', code: '198.51.100.23 - "GET /api/cart HTTP/2.0" 200 512 0.034 [prod-api-80] 10.244.2.9:8000 0.031 200 6f1c0e2a9b' },
    },
    {
      from: 'ing', to: 'browser', kind: 'response', label: 'HTTPS 200 (через LB)',
      title: 'Ответ клиенту',
      text: 'Ответ шифруется и уходит обратно через балансировщик. Типичные коды на входе: **502** — upstream закрыл соединение / Pod умер, **503** — нет готовых endpoints, **504** — upstream не ответил за `proxy-read-timeout`.',
    },
  ],
  takeaways: [
    'Цепочка: DNS → LoadBalancer → Ingress Controller (TLS, host/path) → endpoint Pod.',
    'ingress-nginx ходит напрямую на IP Pod по EndpointSlice, минуя ClusterIP.',
    'Только Ready-Pod получают трафик: 503 = нет готовых endpoints, 502 = обрыв, 504 = таймаут.',
    '`externalTrafficPolicy: Local` сохраняет IP клиента.',
    'Приложение должно слушать 0.0.0.0, а не localhost.',
  ],
}

export const serviceDns: Flow = {
  id: 'service-dns',
  title: 'Pod → Service по имени',
  summary: 'Как работает `curl http://orders:8080` внутри кластера: resolv.conf, CoreDNS, ClusterIP, правила kube-proxy и conntrack.',
  section: 'k8s-networking',
  level: 'middle',
  actors: [
    { id: 'pod', label: 'Pod api', sub: '10.244.2.9', kind: 'node', x: 120, y: 120, topic: 'pod' },
    { id: 'dns', label: 'CoreDNS', sub: 'kube-dns 10.96.0.10', kind: 'net', x: 470, y: 120, topic: 'dns' },
    { id: 'api', label: 'kube-apiserver', kind: 'control', x: 850, y: 120, topic: 'api-server' },
    { id: 'nat', label: 'iptables / eBPF', sub: 'netns ноды', kind: 'net', x: 470, y: 340, topic: 'service' },
    { id: 'kp', label: 'kube-proxy', sub: 'DaemonSet', kind: 'net', x: 850, y: 340, topic: 'service' },
    { id: 'orders', label: 'Pod orders', sub: '10.244.1.23:8080', kind: 'node', x: 120, y: 470, topic: 'pod' },
  ],
  steps: [
    {
      from: 'pod', to: 'pod', kind: 'internal', label: 'resolv.conf: ndots:5',
      title: 'Приложение резолвит короткое имя',
      text: 'kubelet прописывает в Pod `/etc/resolv.conf`: nameserver = ClusterIP CoreDNS и search-домены. С `ndots:5` имя `orders` (меньше 5 точек) сначала дополняется search-доменами: `orders.prod.svc.cluster.local`. Внешние имена вроде `api.github.com` тоже сначала перебирают search-домены — лишние DNS-запросы.',
      payload: { lang: 'bash', code: 'kubectl exec -it api-7c9-x81 -- cat /etc/resolv.conf\nsearch prod.svc.cluster.local svc.cluster.local cluster.local\nnameserver 10.96.0.10\noptions ndots:5' },
    },
    {
      from: 'api', to: 'dns', kind: 'watch', label: 'watch Services, EndpointSlices',
      title: 'CoreDNS заранее знает все Service',
      text: 'Плагин `kubernetes` в CoreDNS держит watch на Service и EndpointSlice, поэтому отвечает из памяти. Конфигурация — ConfigMap `coredns` в `kube-system` (Corefile).',
    },
    {
      from: 'pod', to: 'dns', kind: 'request', label: 'A? orders.prod.svc.cluster.local',
      title: 'DNS-запрос к CoreDNS',
      text: 'UDP-запрос на 10.96.0.10:53. Это тоже ClusterIP — запрос проходит через те же правила NAT до одного из Pod CoreDNS. При большом количестве запросов помогает NodeLocal DNSCache.',
    },
    {
      from: 'dns', to: 'pod', kind: 'response', label: 'A 10.96.45.12 TTL 5',
      title: 'Ответ: ClusterIP Service',
      text: 'Для обычного Service возвращается **один виртуальный ClusterIP**. Для headless Service (`clusterIP: None`) вернулись бы IP всех готовых Pod — так работают StatefulSet и клиентская балансировка (gRPC).',
      fields: [
        { name: 'orders.prod.svc.cluster.local', value: '10.96.45.12', note: 'ClusterIP' },
        { name: 'headless', value: 'A 10.244.1.23, 10.244.3.4…', note: 'если clusterIP: None' },
      ],
    },
    {
      from: 'api', to: 'kp', kind: 'watch', label: 'Service + EndpointSlice',
      title: 'kube-proxy следит за Service',
      text: 'kube-proxy на каждой ноде получает Service и EndpointSlice и программирует правила в ядре. ClusterIP не принадлежит ни одному интерфейсу — его «нет», есть только правила, которые его переписывают.',
    },
    {
      from: 'kp', to: 'nat', kind: 'request', label: 'iptables-restore',
      title: 'Программирование правил NAT',
      text: 'В режиме iptables создаются цепочки: `KUBE-SERVICES` → `KUBE-SVC-…` (выбор endpoint с вероятностью 1/N) → `KUBE-SEP-…` (DNAT на IP Pod). В режиме IPVS — виртуальный сервер; в Cilium — eBPF-программы вместо kube-proxy.',
      payload: { lang: 'bash', code: 'sudo iptables -t nat -L KUBE-SERVICES -n | grep orders\nKUBE-SVC-5Q7X…  tcp  --  0.0.0.0/0  10.96.45.12  /* prod/orders */ tcp dpt:8080\n\nsudo iptables -t nat -L KUBE-SVC-5Q7X… -n\nKUBE-SEP-AAA  statistic mode random probability 0.50000\nKUBE-SEP-BBB' },
    },
    {
      from: 'pod', to: 'nat', kind: 'request', label: 'SYN → 10.96.45.12:8080',
      title: 'Пакет уходит на ClusterIP',
      text: 'Пакет выходит из network namespace Pod через veth и попадает в netfilter ноды.',
    },
    {
      from: 'nat', to: 'nat', kind: 'internal', label: 'DNAT → 10.244.1.23:8080',
      title: 'DNAT и conntrack',
      text: 'Правило случайно выбирает endpoint и переписывает адрес назначения на IP Pod. Запись в **conntrack** гарантирует, что все пакеты этого соединения пойдут на тот же Pod, а ответ получит обратную трансляцию. Долгоживущие соединения (gRPC, keep-alive) поэтому «прилипают» к одному Pod.',
      payload: { lang: 'bash', code: 'sudo conntrack -L -d 10.96.45.12\ntcp 6 86397 ESTABLISHED src=10.244.2.9 dst=10.96.45.12 dport=8080 src=10.244.1.23 dst=10.244.2.9 sport=8080' },
    },
    {
      from: 'nat', to: 'orders', kind: 'request', label: 'пакет на Pod IP',
      title: 'Доставка через сеть CNI',
      text: 'Если Pod на другой ноде, пакет идёт по сети CNI: маршрутизация (Calico BGP), туннель (VXLAN/Geneve) или нативная сеть облака. NetworkPolicy применяется здесь — запрещённый пакет будет просто отброшен (таймаут, а не «connection refused»).',
    },
    {
      from: 'orders', to: 'pod', kind: 'response', label: 'SYN-ACK (reverse NAT)',
      title: 'Ответ',
      text: 'Ответ проходит обратную трансляцию: для клиента он приходит «от» 10.96.45.12. Соединение установлено.',
    },
  ],
  takeaways: [
    'Короткие имена дополняются search-доменами; `ndots:5` порождает лишние DNS-запросы для внешних имён — используйте FQDN с точкой на конце.',
    'ClusterIP — виртуальный: это правила iptables/IPVS/eBPF на каждой ноде.',
    'Балансировка Service — по соединениям, не по запросам: long-lived соединения прилипают к Pod.',
    'Headless Service отдаёт IP Pod напрямую — основа StatefulSet.',
    'Запрет NetworkPolicy выглядит как таймаут.',
  ],
}
