import type { TopicBody } from '../../types'

const service: TopicBody = {
  flow: 'service-dns',
  useCases: ['Стабильный адрес и DNS-имя для взаимозаменяемых Pod: `http://orders.prod`.', 'Публикация наружу: LoadBalancer в облаке, NodePort в bare-metal.', 'Headless Service для StatefulSet и клиентской балансировки gRPC.'],
  sections: [
    { id: 'types', title: 'Типы Service', blocks: [
      { type: 'table', head: ['Тип', 'Доступ', 'Когда использовать'], rows: [
        ['`ClusterIP`', 'Только внутри кластера', 'По умолчанию для межсервисного взаимодействия'],
        ['`NodePort`', '`<NodeIP>:30000-32767`', 'Bare-metal, отладка, за внешним LB'],
        ['`LoadBalancer`', 'Внешний IP облачного LB', 'Ingress Controller, TCP/UDP-сервисы'],
        ['`ExternalName`', 'CNAME на внешний DNS', 'Алиас для внешней БД'],
        ['Headless (`clusterIP: None`)', 'DNS отдаёт IP Pod', 'StatefulSet, gRPC'],
      ] },
      { type: 'diagram', id: 'service-routing' },
    ] },
    { id: 'yaml', title: 'Манифест', blocks: [
      { type: 'code', lang: 'yaml', code: `apiVersion: v1
kind: Service
metadata:
  name: api
  namespace: prod
spec:
  type: ClusterIP
  selector:
    app: api
  ports:
    - name: http
      port: 80
      targetPort: http
      protocol: TCP
  sessionAffinity: None
  internalTrafficPolicy: Cluster`, explain: [
        { key: 'selector', text: 'По этим лейблам выбираются Pod. Опечатка в лейбле = Service без endpoints.' },
        { key: 'port: 80', text: 'Порт Service (на ClusterIP).' },
        { key: 'targetPort', text: 'Порт контейнера — число или **имя** порта из Pod (`name: http`), что удобнее при смене порта.' },
        { key: 'internalTrafficPolicy', text: '`Local` — слать только на Pod той же ноды (для DaemonSet-агентов).' },
      ] },
      { type: 'callout', tone: 'info', text: 'Режимы kube-proxy: **iptables** (по умолчанию, O(n) правил), **IPVS** (хеш-таблицы, больше алгоритмов балансировки), **nftables** (новый, с 1.31 GA). Cilium может полностью заменить kube-proxy на eBPF.' },
    ] },
  ],
  commands: [{ title: 'Проверка Service', commands: [
    { cmd: 'kubectl get svc,endpointslices -n prod -l app=api', desc: 'Service и его endpoints.' },
    { cmd: 'kubectl get endpointslices -l kubernetes.io/service-name=api -o wide', desc: 'Если ENDPOINTS пусто — selector не совпадает или Pod не Ready.' },
    { cmd: 'kubectl run tmp --rm -it --image=nicolaka/netshoot -- curl -sv http://api.prod/health', desc: 'Проверка изнутри кластера временным Pod.' },
    { cmd: 'kubectl port-forward svc/api 8080:80 -n prod', desc: 'Доступ к Service с локальной машины.' },
  ] }],
  pitfalls: [
    { title: 'Service без endpoints', severity: 'critical', symptom: 'connection refused / 503, `kubectl get endpointslices` пусто.', diagnose: ['kubectl get svc api -o jsonpath={.spec.selector}', 'kubectl get pods -l app=api --show-labels'], fix: 'Selector не совпадает с лейблами Pod, Pod не Ready или targetPort не тот.' },
    { title: 'Нагрузка на одну реплику', severity: 'warn', symptom: 'Одна реплика перегружена, остальные простаивают (gRPC, HTTP/2).', diagnose: ['kubectl top pods -l app=api'], fix: 'Service балансирует соединения, не запросы. Используйте headless + клиентскую балансировку или service mesh.' },
  ],
  checklist: [
    'Что такое Service и зачем он нужен, если у Pod есть IP?',
    'Какие типы Service вы знаете? Чем ClusterIP отличается от NodePort и LoadBalancer?',
    'Как Service понимает, на какие Pod отправлять трафик?',
    'Чем отличаются port, targetPort и nodePort?',
    'Что делает kube-proxy?',
    'Service есть, но не отвечает — что проверить?',
  ],
  docs: [{ title: 'Service', url: 'https://kubernetes.io/docs/concepts/services-networking/service/' }, { title: 'EndpointSlices', url: 'https://kubernetes.io/docs/concepts/services-networking/endpoint-slices/' }],
  related: ['ingress', 'dns', 'probes', 'network-policy'],
}

const ingress: TopicBody = {
  flow: 'http-request',
  useCases: ['Один внешний IP на десятки сервисов: маршрутизация по host и path.', 'TLS-терминация и автоматические сертификаты через cert-manager + Let’s Encrypt.', 'Rate limit, редиректы, авторизация, canary по заголовку на уровне контроллера.'],
  sections: [
    { id: 'how', title: 'Ingress и Ingress Controller', blocks: [
      { type: 'p', text: 'Объект **Ingress** — только правила. Работает их **Ingress Controller** (ingress-nginx, Traefik, HAProxy, облачные). Без контроллера Ingress ничего не делает.' },
      { type: 'code', lang: 'yaml', code: `apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: shop
  namespace: prod
  annotations:
    cert-manager.io/cluster-issuer: letsencrypt-prod
    nginx.ingress.kubernetes.io/proxy-body-size: "10m"
spec:
  ingressClassName: nginx
  tls:
    - hosts: [shop.example.com]
      secretName: shop-tls
  rules:
    - host: shop.example.com
      http:
        paths:
          - path: /api
            pathType: Prefix
            backend:
              service:
                name: api
                port: { number: 80 }
          - path: /
            pathType: Prefix
            backend:
              service:
                name: frontend
                port: { number: 80 }`, explain: [
        { key: 'ingressClassName', text: 'Какой контроллер обслуживает этот Ingress — важно, если их несколько.' },
        { key: 'cluster-issuer', text: 'cert-manager увидит аннотацию и выпустит сертификат в Secret `shop-tls`.' },
        { key: 'pathType', text: '`Prefix` — по префиксу сегментов пути, `Exact` — точное совпадение.' },
        { key: 'secretName', text: 'Secret типа `kubernetes.io/tls` с `tls.crt` и `tls.key`.' },
      ] },
    ] },
    { id: 'gateway', title: 'Gateway API — следующее поколение', blocks: [
      { type: 'p', text: 'Gateway API разделяет ответственность: **GatewayClass** (провайдер) → **Gateway** (слушатели, TLS — зона платформенной команды) → **HTTPRoute** (маршруты — зона команды приложения). Поддерживает веса для canary, заголовки, gRPC и TCP без аннотаций.' },
      { type: 'code', lang: 'yaml', code: `apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: api
spec:
  parentRefs:
    - name: public-gw
      namespace: infra
  hostnames: ["shop.example.com"]
  rules:
    - matches:
        - path: { type: PathPrefix, value: /api }
      backendRefs:
        - { name: api, port: 80, weight: 90 }
        - { name: api-canary, port: 80, weight: 10 }` },
      { type: 'callout', tone: 'warn', text: 'Проект ingress-nginx объявил о завершении поддержки (retirement) в 2026 году — для новых установок рассматривайте Gateway API-реализации (Envoy Gateway, Cilium, Istio, NGINX Gateway Fabric) или Traefik.' },
    ] },
  ],
  commands: [{ title: 'Диагностика', commands: [
    { cmd: 'kubectl get ingress -A && kubectl describe ingress shop -n prod', desc: 'Правила, адрес, события контроллера.' },
    { cmd: 'kubectl logs -n ingress-nginx deploy/ingress-nginx-controller --tail=100', desc: 'Access log и ошибки конфигурации.' },
    { cmd: 'curl -v --resolve shop.example.com:443:203.0.113.10 https://shop.example.com/api/health', desc: 'Проверка конкретного хоста без изменения DNS.' },
    { cmd: 'kubectl get certificate,certificaterequest -n prod', desc: 'Статус сертификатов cert-manager.' },
  ] }],
  pitfalls: [
    { title: '404 от контроллера', severity: 'warn', symptom: 'default backend - 404.', diagnose: ['kubectl get ingress -A', 'kubectl describe ingress shop'], fix: 'Не совпал host/path, не указан или не тот ingressClassName, Ingress в другом namespace, чем Service.' },
    { title: '503 / 502 / 504', severity: 'critical', symptom: 'Ошибки от контроллера.', diagnose: ['kubectl get endpointslices -l kubernetes.io/service-name=api', 'kubectl logs -n ingress-nginx deploy/ingress-nginx-controller | grep -E " (502|503|504) "'], fix: '503 — нет готовых endpoints; 502 — Pod закрыл соединение/упал; 504 — таймаут upstream (`proxy-read-timeout`).' },
  ],
  checklist: [
    'Что такое Ingress и чем он отличается от Service?',
    'Чем Ingress отличается от Ingress Controller?',
    'Как сделать приложение в Kubernetes доступным извне? Какие способы знаете?',
    'Как настроить HTTPS для Ingress?',
    'Чем выступает nginx, если развернуть его в Kubernetes как Ingress Controller?',
    'Что такое Gateway API?',
  ],
  docs: [{ title: 'Ingress', url: 'https://kubernetes.io/docs/concepts/services-networking/ingress/' }, { title: 'Gateway API', url: 'https://gateway-api.sigs.k8s.io/' }],
  related: ['service', 'dns', 'configmap-secret'],
}

const dns: TopicBody = {
  flow: 'service-dns',
  useCases: ['Обнаружение сервисов по имени вместо IP.', 'Стабильные имена реплик StatefulSet.', 'Частая причина «случайных» таймаутов и задержек в production.'],
  sections: [{ id: 'records', title: 'Имена и записи', blocks: [
    { type: 'table', head: ['Запрос', 'Ответ'], rows: [
      ['`api.prod.svc.cluster.local`', 'A: ClusterIP Service'],
      ['`db.prod.svc.cluster.local` (headless)', 'A: IP всех Ready-Pod'],
      ['`db-0.db.prod.svc.cluster.local`', 'A: IP конкретной реплики StatefulSet'],
      ['`_http._tcp.api.prod.svc.cluster.local`', 'SRV: порт и имя'],
    ] },
    { type: 'p', text: 'Внутри того же namespace достаточно `api`, из другого — `api.prod`. Из-за `ndots:5` внешнее имя `api.github.com` сначала перебирает 3 search-домена — до 8 лишних запросов (A и AAAA).' },
    { type: 'code', lang: 'yaml', title: 'Тюнинг DNS для Pod', code: `spec:
  dnsConfig:
    options:
      - name: ndots
        value: "2"
      - name: single-request-reopen`, explain: [{ key: 'ndots', text: 'Снижение ndots уменьшает число лишних запросов для внешних имён. Альтернатива — FQDN с точкой: `api.github.com.`' }] },
    { type: 'callout', tone: 'tip', text: '**NodeLocal DNSCache** — DaemonSet с DNS-кэшем на каждой ноде: снижает latency и проблемы conntrack с UDP.' },
  ] }],
  commands: [{ title: 'Диагностика DNS', commands: [
    { cmd: 'kubectl run dns --rm -it --image=nicolaka/netshoot -- dig api.prod.svc.cluster.local', desc: 'Проверка резолва из кластера.' },
    { cmd: 'kubectl -n kube-system logs -l k8s-app=kube-dns --tail=50', desc: 'Логи CoreDNS (включите плагин `log` для отладки).' },
    { cmd: 'kubectl -n kube-system get cm coredns -o yaml', desc: 'Corefile: forward, cache, stub-домены.' },
    { cmd: 'kubectl exec -it api -- cat /etc/resolv.conf', desc: 'Что видит Pod.' },
  ] }],
  pitfalls: [{ title: 'Периодические задержки 5 секунд', severity: 'warn', symptom: 'Случайные запросы «висят» ровно 5 с.', diagnose: ['kubectl exec -it api -- time nslookup google.com', 'conntrack -S | grep insert_failed'], fix: 'Гонка conntrack для параллельных A/AAAA UDP-запросов. Решения: NodeLocal DNSCache, `single-request-reopen`, снижение ndots.' }],
  checklist: [
    'Как Pod находит другой сервис по имени?',
    'Как выглядит полное DNS-имя Service?',
    'Что такое CoreDNS?',
    'Как проверить DNS изнутри кластера?',
  ],
  docs: [{ title: 'DNS for Services and Pods', url: 'https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/' }],
  related: ['service', 'statefulset', 'linux-network'],
}

const networkPolicy: TopicBody = {
  useCases: ['Изоляция namespace и сервисов: БД доступна только из backend.', 'Требования безопасности и compliance (PCI DSS): default-deny.', 'Ограничение egress: Pod может ходить только во внутренние сервисы и DNS.'],
  sections: [
    { id: 'model', title: 'Сетевая модель и CNI', blocks: [
      { type: 'list', items: ['Каждый Pod получает свой IP.', 'Любой Pod может связаться с любым Pod без NAT.', 'Агенты на ноде могут связаться со всеми Pod ноды.'] },
      { type: 'p', text: 'Эти правила реализует **CNI-плагин**. Популярные: **Calico** (BGP или VXLAN, мощные политики), **Cilium** (eBPF, замена kube-proxy, L7-политики, Hubble), **Flannel** (простой, без NetworkPolicy).' },
      { type: 'callout', tone: 'danger', text: 'Если CNI не поддерживает NetworkPolicy (Flannel), объекты создаются без ошибок, но **ничего не блокируют**.' },
    ] },
    { id: 'policy', title: 'NetworkPolicy', blocks: [
      { type: 'p', text: 'Политики **разрешающие** и аддитивные. Как только Pod выбран хотя бы одной политикой для направления (ingress/egress), всё не разрешённое явно — запрещено.' },
      { type: 'code', lang: 'yaml', code: `# 1. Запретить всё входящее в namespace
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny-ingress
  namespace: prod
spec:
  podSelector: {}
  policyTypes: [Ingress]
---
# 2. Разрешить в postgres только от api на 5432
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: db-from-api
  namespace: prod
spec:
  podSelector:
    matchLabels: { app: postgres }
  policyTypes: [Ingress]
  ingress:
    - from:
        - podSelector:
            matchLabels: { app: api }
        - namespaceSelector:
            matchLabels:
              kubernetes.io/metadata.name: monitoring
      ports:
        - { protocol: TCP, port: 5432 }`, explain: [
        { key: 'podSelector: {}', text: 'Пустой селектор = все Pod namespace.' },
        { key: 'policyTypes', text: 'Для каких направлений политика действует. Указывайте явно.' },
        { key: '- podSelector', text: 'Элементы списка `from` объединяются по ИЛИ: от Pod api ИЛИ из namespace monitoring.' },
        { key: 'namespaceSelector', text: 'Если podSelector и namespaceSelector в **одном** элементе — это И. Частая ошибка — лишний/недостающий дефис.' },
      ] },
      { type: 'callout', tone: 'warn', text: 'При default-deny egress не забудьте разрешить DNS: UDP/TCP 53 к Pod `k8s-app: kube-dns` в `kube-system`, иначе сломается всё.' },
    ] },
  ],
  commands: [{ title: 'Команды', commands: [
    { cmd: 'kubectl get networkpolicy -A', desc: 'Все политики.' },
    { cmd: 'kubectl describe networkpolicy db-from-api -n prod', desc: 'Человекочитаемое описание правил.' },
    { cmd: 'kubectl run t --rm -it --image=busybox:1.36 -l app=api -n prod -- nc -zv -w 3 postgres 5432', desc: 'Проверка доступа от имени Pod с нужными лейблами.' },
    { cmd: 'hubble observe --namespace prod --verdict DROPPED', desc: 'Cilium: какие пакеты отброшены политиками.' },
  ] }],
  pitfalls: [{ title: 'После default-deny всё сломалось', severity: 'critical', symptom: 'Таймауты во всех сервисах, включая DNS.', diagnose: ['kubectl get netpol -n prod', 'kubectl exec -it api -- nslookup kubernetes.default'], fix: 'Разрешить DNS-egress, доступ Ingress Controller и Prometheus. Вводите политики постепенно, начиная с audit-режима (Cilium/Calico).' }],
  checklist: [
    'Что такое CNI? Какие CNI-плагины вы знаете и чем они отличаются?',
    'Могут ли по умолчанию все Pod общаться друг с другом?',
    'Что такое NetworkPolicy и как запретить лишний трафик?',
    'Почему после включения egress-политики перестал работать DNS?',
  ],
  docs: [{ title: 'Network Policies', url: 'https://kubernetes.io/docs/concepts/services-networking/network-policies/' }, { title: 'Cluster Networking', url: 'https://kubernetes.io/docs/concepts/cluster-administration/networking/' }],
  related: ['service', 'pod-security', 'linux-network'],
}

export const networking = { service, ingress, dns, 'network-policy': networkPolicy }
