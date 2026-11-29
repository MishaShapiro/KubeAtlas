import type { CodeLang } from '../../content/types'

/** Лёгкая подсветка без зависимостей. Правила проверяются по порядку (sticky-регэкспы, js-hoist-regexp). */

export type Token = { t: string; c?: string }
type Rule = [RegExp, string]

const STRING: Rule = [/"(?:[^"\\]|\\.)*"|'[^']*'/y, 'str']

const RULES: Record<CodeLang, Rule[]> = {
  yaml: [
    [/#.*/y, 'com'],
    STRING,
    [/[\w.\/-]+(?=:(?:\s|$))/y, 'key'],
    [/\b(?:true|false|null|yes|no)\b/y, 'kw'],
    [/\b\d+(?:\.\d+)?(?:m|Mi|Gi|Ki|Ti|s|ms|h|%)?\b/y, 'num'],
    [/\{\{.*?\}\}/y, 'var'],
    [/[|>:{}[\],]|-(?=\s)/y, 'punct'],
  ],
  bash: [
    [/(?:^|(?<=\s))#.*/y, 'com'],
    STRING,
    [/\$\{?[\w]+\}?|\$\(/y, 'var'],
    [/(?<=\s)--?[A-Za-z][\w.-]*/y, 'flag'],
    [
      /\b(?:kubectl|docker|helm|argocd|kubeadm|etcdctl|crictl|curl|nslookup|dig|ip|ss|tcpdump|iptables|journalctl|systemctl|git|watch|kustomize|velero|trivy|cosign|unshare|nsenter|lsns|cat|echo|grep|sudo|base64|openssl|jq|nc|ping|sh|ctr|nerdctl|kind|minikube|stress)\b/y,
      'kw',
    ],
    [/[|&;\\><]+/y, 'punct'],
  ],
  dockerfile: [
    [/#.*/y, 'com'],
    STRING,
    [/^\s*(?:FROM|RUN|CMD|ENTRYPOINT|COPY|ADD|WORKDIR|ENV|ARG|EXPOSE|USER|LABEL|HEALTHCHECK|VOLUME|SHELL|ONBUILD|STOPSIGNAL)\b/y, 'kw'],
    [/\bAS\b/y, 'kw'],
    [/\$\{?[\w]+\}?/y, 'var'],
    [/(?<=\s)--[\w-]+(?:=\S*)?/y, 'flag'],
    [/[\\&|]+/y, 'punct'],
  ],
  json: [[/"(?:[^"\\]|\\.)*"(?=\s*:)/y, 'key'], STRING, [/\b(?:true|false|null)\b/y, 'kw'], [/-?\b\d+(?:\.\d+)?\b/y, 'num'], [/[{}[\],:]/y, 'punct']],
  hcl: [[/#.*|\/\/.*/y, 'com'], STRING, [/\b(?:resource|variable|output|module|provider|data|locals)\b/y, 'kw'], [/[\w-]+(?=\s*=)/y, 'key'], [/\b\d+\b/y, 'num']],
  promql: [
    [/#.*/y, 'com'],
    STRING,
    [/\b(?:sum|rate|irate|increase|avg|max|min|count|by|without|histogram_quantile|topk|on|ignoring|group_left|absent|offset)\b/y, 'kw'],
    [/\[\d+[smhd]\]/y, 'num'],
    [/\b\d+(?:\.\d+)?\b/y, 'num'],
    [/[{}()=~!><,]+/y, 'punct'],
  ],
  text: [],
}

export function tokenizeLine(line: string, lang: CodeLang): Token[] {
  const rules = RULES[lang]
  if (rules.length === 0) return [{ t: line }]
  const out: Token[] = []
  let plain = ''
  let i = 0
  outer: while (i < line.length) {
    for (const [re, c] of rules) {
      re.lastIndex = i
      const m = re.exec(line)
      if (m && m[0].length > 0) {
        if (plain) {
          out.push({ t: plain })
          plain = ''
        }
        out.push({ t: m[0], c })
        i += m[0].length
        continue outer
      }
    }
    plain += line[i]
    i++
  }
  if (plain) out.push({ t: plain })
  return out
}
