import type { DiagramId } from '../../content/types'
import { DiagramFrame, Hot, type Notes } from './DiagramFrame'

/* Все диаграммы рисуются в одной системе координат и стилизуются классами из diagrams.css. */

const POD_NOTES: Notes = {
  node: { title: 'Worker Node', text: 'Физическая или виртуальная машина. На ней работают kubelet, container runtime (containerd) и CNI-плагин. Pod всегда целиком живёт на одной ноде.' },
  pod: { title: 'Pod', text: 'Обёртка над контейнерами: общий network namespace (один IP), общие volumes, общий жизненный цикл. Pod эфемерен — при пересоздании получает новый IP и UID.' },
  pause: { title: 'pause (sandbox)', text: 'Служебный контейнер, который держит network namespace Pod. Остальные контейнеры «подключаются» к его сети — поэтому у них общий localhost.' },
  init: { title: 'Init Container', text: 'Выполняется до основных контейнеров, последовательно, и должен завершиться успешно. Миграции, ожидание зависимостей, генерация конфигов.' },
  app: { title: 'Основной контейнер', text: 'Приложение. Для него настраиваются probes, requests/limits, env из ConfigMap/Secret и volumeMounts.' },
  sidecar: { title: 'Sidecar', text: 'Вспомогательный контейнер рядом с приложением: прокси service mesh, сборщик логов, агент секретов. С 1.29 — нативные sidecar через initContainers с restartPolicy: Always.' },
  net: { title: 'Сеть Pod', text: 'Один IP на Pod, выданный CNI. Контейнеры общаются через localhost и не могут занять один и тот же порт.' },
  vol: { title: 'Volumes', text: 'Объявляются на уровне Pod, монтируются в контейнеры через volumeMounts. emptyDir живёт столько же, сколько Pod; PVC — дольше.' },
}

function PodAnatomy({ caption }: { caption?: string }) {
  return (
    <DiagramFrame notes={POD_NOTES} initial="pod" viewBox="0 0 720 380" label="Устройство Pod" caption={caption}>
      <Hot id="node">
        <rect className="dg-box dg-node" x="10" y="10" width="700" height="360" rx="16" />
        <text className="dg-label" x="30" y="40">Worker Node · kubelet · containerd · CNI</text>
      </Hot>
      <Hot id="pod">
        <rect className="dg-box dg-pod" x="40" y="62" width="640" height="230" rx="14" />
        <text className="dg-label dg-strong" x="60" y="90">Pod  ·  IP 10.244.1.17</text>
      </Hot>
      <Hot id="pause">
        <rect className="dg-box dg-muted" x="60" y="110" width="120" height="70" rx="10" />
        <text className="dg-label" x="120" y="142" textAnchor="middle">pause</text>
        <text className="dg-sub" x="120" y="162" textAnchor="middle">network ns</text>
      </Hot>
      <Hot id="init">
        <rect className="dg-box dg-amber" x="200" y="110" width="140" height="70" rx="10" />
        <text className="dg-label" x="270" y="142" textAnchor="middle">init: migrate</text>
        <text className="dg-sub" x="270" y="162" textAnchor="middle">выполнен ✓</text>
      </Hot>
      <Hot id="app">
        <rect className="dg-box dg-blue" x="360" y="110" width="150" height="70" rx="10" />
        <text className="dg-label" x="435" y="142" textAnchor="middle">app :8000</text>
        <text className="dg-sub" x="435" y="162" textAnchor="middle">probes · limits</text>
      </Hot>
      <Hot id="sidecar">
        <rect className="dg-box dg-violet" x="530" y="110" width="130" height="70" rx="10" />
        <text className="dg-label" x="595" y="142" textAnchor="middle">sidecar</text>
        <text className="dg-sub" x="595" y="162" textAnchor="middle">логи / proxy</text>
      </Hot>
      <Hot id="net">
        <rect className="dg-box dg-teal" x="60" y="200" width="300" height="70" rx="10" />
        <text className="dg-label" x="210" y="232" textAnchor="middle">общий localhost</text>
        <text className="dg-sub" x="210" y="252" textAnchor="middle">eth0 ← veth ← CNI bridge</text>
      </Hot>
      <Hot id="vol">
        <rect className="dg-box dg-green" x="380" y="200" width="280" height="70" rx="10" />
        <text className="dg-label" x="520" y="232" textAnchor="middle">volumes</text>
        <text className="dg-sub" x="520" y="252" textAnchor="middle">emptyDir · configMap · PVC</text>
      </Hot>
      <path className="dg-arrow" d="M435 180 V200" />
      <path className="dg-arrow" d="M595 180 V200" />
      <text className="dg-sub" x="40" y="330">Контейнеры Pod делят сеть и тома, но у каждого свои cgroups-лимиты и файловая система образа.</text>
    </DiagramFrame>
  )
}

const SVC_NOTES: Notes = {
  client: { title: 'Клиент внутри кластера', text: 'Обращается к `api.prod.svc.cluster.local:80`. DNS (CoreDNS) возвращает ClusterIP Service.' },
  svc: { title: 'Service (ClusterIP)', text: 'Виртуальный IP без процесса за ним. Существует только как правила iptables/IPVS/eBPF на каждой ноде, которые программирует kube-proxy (или Cilium).' },
  eps: { title: 'EndpointSlice', text: 'Список IP:port готовых Pod, отобранных по selector. Pod попадает сюда только когда readinessProbe успешна.' },
  p1: { title: 'Pod Ready', text: 'Проходит readiness — получает трафик.' },
  p2: { title: 'Pod Not Ready', text: 'Readiness падает — EndpointSlice помечает endpoint как not ready, трафик на него не идёт. Контейнер при этом НЕ перезапускается (это делает только liveness).' },
  p3: { title: 'Pod Ready', text: 'Ещё одна реплика. Балансировка в режиме iptables — случайная, без учёта нагрузки.' },
}

function ServiceRouting({ caption }: { caption?: string }) {
  return (
    <DiagramFrame notes={SVC_NOTES} initial="svc" viewBox="0 0 720 300" label="Маршрутизация Service" caption={caption}>
      <Hot id="client">
        <rect className="dg-box dg-muted" x="20" y="115" width="130" height="70" rx="10" />
        <text className="dg-label" x="85" y="147" textAnchor="middle">client Pod</text>
        <text className="dg-sub" x="85" y="167" textAnchor="middle">curl api:80</text>
      </Hot>
      <path className="dg-arrow" d="M150 150 H215" />
      <Hot id="svc">
        <rect className="dg-box dg-blue" x="220" y="105" width="150" height="90" rx="12" />
        <text className="dg-label dg-strong" x="295" y="140" textAnchor="middle">Service api</text>
        <text className="dg-sub" x="295" y="160" textAnchor="middle">10.96.12.40:80</text>
        <text className="dg-sub" x="295" y="178" textAnchor="middle">selector app=api</text>
      </Hot>
      <Hot id="eps">
        <rect className="dg-box dg-teal" x="230" y="225" width="130" height="50" rx="10" />
        <text className="dg-label" x="295" y="255" textAnchor="middle">EndpointSlice</text>
      </Hot>
      <path className="dg-arrow dg-dashed" d="M295 195 V225" />
      <path className="dg-arrow" d="M370 130 C430 130 440 50 500 50" />
      <path className="dg-arrow dg-off" d="M370 150 H500" />
      <path className="dg-arrow" d="M370 170 C430 170 440 250 500 250" />
      <Hot id="p1">
        <rect className="dg-box dg-green" x="505" y="20" width="190" height="60" rx="10" />
        <text className="dg-label" x="600" y="47" textAnchor="middle">api-7c9 · Ready</text>
        <text className="dg-sub" x="600" y="66" textAnchor="middle">10.244.1.17:8000</text>
      </Hot>
      <Hot id="p2">
        <rect className="dg-box dg-red" x="505" y="120" width="190" height="60" rx="10" />
        <text className="dg-label" x="600" y="147" textAnchor="middle">api-k2p · Not Ready</text>
        <text className="dg-sub" x="600" y="166" textAnchor="middle">исключён из балансировки</text>
      </Hot>
      <Hot id="p3">
        <rect className="dg-box dg-green" x="505" y="220" width="190" height="60" rx="10" />
        <text className="dg-label" x="600" y="247" textAnchor="middle">api-x81 · Ready</text>
        <text className="dg-sub" x="600" y="266" textAnchor="middle">10.244.2.9:8000</text>
      </Hot>
    </DiagramFrame>
  )
}

const LOOP_NOTES: Notes = {
  desired: { title: 'Желаемое состояние (spec)', text: 'То, что вы описали в YAML: replicas: 3, image: api:1.4. Хранится в etcd.' },
  observe: { title: 'Observe (watch)', text: 'Контроллер подписан на изменения через watch и держит локальный кэш (informer), а не опрашивает API в цикле.' },
  diff: { title: 'Diff', text: 'Сравнивает spec и status: «нужно 3 Pod, есть 2».' },
  act: { title: 'Act', text: 'Создаёт/удаляет/обновляет объекты через API Server. Сам контроллер контейнеры не запускает — это делает kubelet.' },
  actual: { title: 'Фактическое состояние (status)', text: 'Отчёт kubelet и других контроллеров. Цикл повторяется бесконечно — поэтому Kubernetes «самоисцеляется».' },
}

function ControlLoop({ caption }: { caption?: string }) {
  return (
    <DiagramFrame notes={LOOP_NOTES} initial="diff" viewBox="0 0 720 280" label="Reconciliation loop" caption={caption}>
      <Hot id="desired">
        <rect className="dg-box dg-blue" x="20" y="105" width="150" height="70" rx="10" />
        <text className="dg-label" x="95" y="137" textAnchor="middle">spec</text>
        <text className="dg-sub" x="95" y="157" textAnchor="middle">replicas: 3</text>
      </Hot>
      <Hot id="observe">
        <rect className="dg-box dg-teal" x="260" y="20" width="200" height="60" rx="30" />
        <text className="dg-label" x="360" y="56" textAnchor="middle">1 · Observe</text>
      </Hot>
      <Hot id="diff">
        <rect className="dg-box dg-amber" x="500" y="110" width="200" height="60" rx="30" />
        <text className="dg-label" x="600" y="146" textAnchor="middle">2 · Diff (3 ≠ 2)</text>
      </Hot>
      <Hot id="act">
        <rect className="dg-box dg-violet" x="260" y="200" width="200" height="60" rx="30" />
        <text className="dg-label" x="360" y="236" textAnchor="middle">3 · Act: create Pod</text>
      </Hot>
      <Hot id="actual">
        <rect className="dg-box dg-green" x="20" y="200" width="150" height="60" rx="10" />
        <text className="dg-label" x="95" y="236" textAnchor="middle">status: 2→3</text>
      </Hot>
      <path className="dg-arrow" d="M460 50 C560 50 600 80 600 110" />
      <path className="dg-arrow" d="M600 170 C600 210 540 230 460 230" />
      <path className="dg-arrow" d="M260 230 H170" />
      <path className="dg-arrow dg-dashed" d="M95 200 V175" />
      <path className="dg-arrow" d="M170 120 C210 80 220 50 260 50" />
    </DiagramFrame>
  )
}

const LAYER_NOTES: Notes = {
  base: { title: 'Базовый образ', text: 'FROM python:3.12-slim — слои ОС и рантайма. Общие для многих образов, скачиваются один раз и кэшируются.' },
  deps: { title: 'Слой зависимостей', text: 'COPY requirements.txt + RUN pip install. Ставится ДО копирования кода: если зависимости не менялись, слой берётся из кэша.' },
  code: { title: 'Слой с кодом', text: 'COPY . . — меняется на каждом коммите. Всё, что ниже по Dockerfile, пересобирается.' },
  rw: { title: 'Writable layer контейнера', text: 'Тонкий слой copy-on-write, создаётся при запуске и исчезает при удалении контейнера. Данные нужно хранить в volume.' },
}

function DockerLayers({ caption }: { caption?: string }) {
  const rows = [
    { id: 'rw', y: 20, cls: 'dg-red', t: 'container layer (R/W)', s: 'исчезает с контейнером' },
    { id: 'code', y: 90, cls: 'dg-violet', t: 'COPY . /app', s: 'меняется часто → внизу Dockerfile' },
    { id: 'deps', y: 160, cls: 'dg-amber', t: 'RUN pip install -r requirements.txt', s: 'кэшируется, пока не изменился requirements.txt' },
    { id: 'base', y: 230, cls: 'dg-blue', t: 'FROM python:3.12-slim', s: 'read-only, общий для многих образов' },
  ]
  return (
    <DiagramFrame notes={LAYER_NOTES} initial="deps" viewBox="0 0 720 300" label="Слои образа" caption={caption}>
      {rows.map((r) => (
        <Hot id={r.id} key={r.id}>
          <rect className={`dg-box ${r.cls}`} x="40" y={r.y} width="640" height="56" rx="10" />
          <text className="dg-label" x="64" y={r.y + 25}>
            {r.t}
          </text>
          <text className="dg-sub" x="64" y={r.y + 44}>
            {r.s}
          </text>
        </Hot>
      ))}
    </DiagramFrame>
  )
}

const RU_NOTES: Notes = {
  old: { title: 'Старый ReplicaSet (v1)', text: 'Уменьшается по одному Pod, пока новый ReplicaSet набирает готовые реплики. Остаётся с replicas: 0 — для отката.' },
  new: { title: 'Новый ReplicaSet (v2)', text: 'Создаётся при изменении pod template (например, image). Растёт с учётом maxSurge.' },
  surge: { title: 'maxSurge: 1', text: 'Сколько Pod можно создать сверх replicas во время обновления.' },
  unavail: { title: 'maxUnavailable: 0', text: 'Сколько Pod может быть недоступно. 0 — никогда не опускаться ниже replicas готовых Pod (нужны свободные ресурсы под surge).' },
}

function RollingUpdate({ caption }: { caption?: string }) {
  return (
    <DiagramFrame notes={RU_NOTES} initial="new" viewBox="0 0 720 260" label="Rolling update" caption={caption}>
      <Hot id="old">
        <rect className="dg-box dg-muted" x="20" y="30" width="320" height="90" rx="12" />
        <text className="dg-label" x="40" y="56">ReplicaSet v1 · 3 → 2</text>
        {[0, 1].map((i) => (
          <rect key={i} className="dg-pill dg-blue" x={40 + i * 95} y="72" width="85" height="32" rx="8" />
        ))}
        <rect className="dg-pill dg-off" x="230" y="72" width="85" height="32" rx="8" />
        <text className="dg-sub" x="272" y="93" textAnchor="middle">Terminating</text>
      </Hot>
      <Hot id="new">
        <rect className="dg-box dg-green" x="380" y="30" width="320" height="90" rx="12" />
        <text className="dg-label" x="400" y="56">ReplicaSet v2 · 0 → 2</text>
        <rect className="dg-pill dg-green" x="400" y="72" width="85" height="32" rx="8" />
        <rect className="dg-pill dg-amber" x="495" y="72" width="85" height="32" rx="8" />
        <text className="dg-sub" x="537" y="93" textAnchor="middle">readiness…</text>
      </Hot>
      <Hot id="surge">
        <rect className="dg-box dg-amber" x="120" y="160" width="220" height="60" rx="30" />
        <text className="dg-label" x="230" y="196" textAnchor="middle">maxSurge: 1</text>
      </Hot>
      <Hot id="unavail">
        <rect className="dg-box dg-teal" x="380" y="160" width="220" height="60" rx="30" />
        <text className="dg-label" x="490" y="196" textAnchor="middle">maxUnavailable: 0</text>
      </Hot>
    </DiagramFrame>
  )
}

export function Diagram({ id, caption }: { id: DiagramId; caption?: string }) {
  switch (id) {
    case 'pod-anatomy':
      return <PodAnatomy caption={caption} />
    case 'service-routing':
      return <ServiceRouting caption={caption} />
    case 'control-loop':
      return <ControlLoop caption={caption} />
    case 'docker-layers':
      return <DockerLayers caption={caption} />
    case 'rolling-update':
      return <RollingUpdate caption={caption} />
  }
}
