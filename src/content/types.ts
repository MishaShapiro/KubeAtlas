/**
 * Схема контента. Все тексты сайта описываются этими типами — компоненты только рендерят данные.
 * Чтобы добавить тему: meta.ts → topics/<section>.ts → (опц.) cluster-map.ts, roadmap.ts.
 */

export type SectionId =
  | 'k8s-architecture'
  | 'k8s-workloads'
  | 'k8s-networking'
  | 'k8s-storage'
  | 'k8s-config'
  | 'k8s-scheduling'
  | 'k8s-security'
  | 'k8s-scaling'
  | 'k8s-observability'
  | 'k8s-delivery'
  | 'k8s-troubleshooting'
  | 'docker'
  | 'linux'
  | 'networks'
  | 'cloud'
  | 'iac'
  | 'git'
  | 'cicd'
  | 'devsecops'
  | 'observability'

/** Три части DevOps (инфраструктура, процессы, мониторинг) + Kubernetes как ядро атласа. */
export type SectionGroup = 'kubernetes' | 'infra' | 'process' | 'monitoring'

export type Section = {
  id: SectionId
  group: SectionGroup
  title: string
  short: string
  description: string
  /** CSS-переменная цвета раздела, напр. `--sec-workloads` */
  color: string
  /** Код-файл с телами тем (для динамического импорта) */
  bundle: TopicBundleId
}

export type TopicBundleId = 'k8s-core' | 'k8s-platform' | 'containers' | 'foundation' | 'infra' | 'process' | 'observability'

export type Level = 'basic' | 'middle' | 'advanced'

export type TopicMeta = {
  id: string
  title: string
  section: SectionId
  level: Level
  summary: string
  tags: string[]
}

/* ---------- Блоки контента ---------- */

export type CodeLang = 'yaml' | 'bash' | 'dockerfile' | 'json' | 'text' | 'hcl' | 'promql'

export type CodeExplain = {
  /** Подстрока/ключ, к которому относится пояснение (напр. `readinessProbe`) */
  key: string
  text: string
}

export type Block =
  | { type: 'p'; text: string }
  | { type: 'list'; items: string[]; ordered?: boolean }
  | { type: 'callout'; tone: 'info' | 'warn' | 'tip' | 'danger'; title?: string; text: string }
  | { type: 'code'; lang: CodeLang; title?: string; code: string; explain?: CodeExplain[] }
  | { type: 'table'; head: string[]; rows: string[][] }
  | { type: 'steps'; items: { title: string; text: string }[] }
  | { type: 'diagram'; id: DiagramId; caption?: string }
  | { type: 'compare'; items: { title: string; subtitle?: string; points: string[] }[] }

export type DiagramId = 'pod-anatomy' | 'service-routing' | 'control-loop' | 'docker-layers' | 'rolling-update'

export type TopicSection = { id: string; title: string; blocks: Block[] }

export type Command = { cmd: string; desc: string }
export type CommandGroup = { title: string; commands: Command[] }

export type Pitfall = {
  title: string
  severity: 'critical' | 'warn'
  symptom: string
  diagnose: string[]
  fix: string
}

export type DocLink = { title: string; url: string }

export type TopicBody = {
  /** Где применяется в реальной инфраструктуре */
  useCases: string[]
  sections: TopicSection[]
  commands: CommandGroup[]
  pitfalls: Pitfall[]
  checklist: string[]
  lab?: { goal: string; steps: string[] }
  docs: DocLink[]
  related: string[]
  /** id сценария симулятора, иллюстрирующего тему */
  flow?: string
}

/* ---------- Симулятор ---------- */

export type ActorKind = 'client' | 'control' | 'store' | 'node' | 'runtime' | 'net' | 'external' | 'tool'

export type Actor = {
  id: string
  label: string
  sub?: string
  kind: ActorKind
  /** Координаты центра на сцене 1000×560 */
  x: number
  y: number
  topic?: string
}

export type StepKind = 'request' | 'response' | 'watch' | 'internal' | 'error'

export type FlowStep = {
  from: string
  to: string
  kind: StepKind
  /** Короткая подпись на стрелке */
  label: string
  title: string
  text: string
  payload?: { lang: CodeLang; code: string }
  fields?: { name: string; value: string; note?: string }[]
}

export type Flow = {
  id: string
  title: string
  summary: string
  section: SectionId
  level: Level
  actors: Actor[]
  steps: FlowStep[]
  takeaways: string[]
}

/* ---------- Roadmap ---------- */

export type RoadmapItem = { title: string; topic?: string; flow?: string; note?: string }

export type RoadmapStage = {
  id: string
  title: string
  goal: string
  duration: string
  items: RoadmapItem[]
  practice: string[]
}

/* ---------- Карта кластера ---------- */

export type MapZone =
  | 'external'
  | 'control-plane'
  | 'node'
  | 'workloads'
  | 'networking'
  | 'storage'
  | 'config'
  | 'security'
  | 'scheduling'
  | 'scaling'
  | 'observability'
  | 'delivery'

export type MapItem = {
  id: string
  label: string
  sub: string
  zone: MapZone
  /** Для элементов внутри worker-ноды — номер ноды */
  node?: 1 | 2
  section: SectionId
  topic?: string
  description: string
  links: string[]
}

/* ---------- Тренажёр собеседований ---------- */

export type InterviewLevel = 'junior' | 'middle' | 'senior'

export type InterviewCategory =
  | 'general'
  | 'linux'
  | 'network'
  | 'containers'
  | 'k8s'
  | 'cloud'
  | 'iac'
  | 'cicd'
  | 'git'
  | 'monitoring'
  | 'security'
  | 'databases'
  | 'dev'
  | 'practice'
  | 'soft'

export type InterviewQuestion = {
  /** Стабильный id (ключ прогресса): `j-12`, `m-40`, `s-7` */
  id: string
  cat: InterviewCategory
  q: string
  /**
   * Ответ: массив абзацев. Элемент, начинающийся с `- `, — пункт списка (подряд идущие собираются в один список).
   * Inline-разметка — как в `Rich`: обратные кавычки для кода и **жирный**.
   */
  a: string[]
  code?: { lang: CodeLang; code: string }
  /** Тема атласа для углубления */
  topic?: string
}
