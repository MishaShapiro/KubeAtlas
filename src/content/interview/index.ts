import type { InterviewCategory, InterviewLevel, InterviewQuestion } from '../types'
import { JUNIOR } from './junior'
import { MIDDLE } from './middle'
import { SENIOR } from './senior'

/**
 * Тренажёр собеседований: вопросы из реальных собеседований Junior / Middle / Senior DevOps
 * с краткими ответами. Модуль грузится только вместе со страницей /interview (и валидатором).
 */

export type InterviewEntry = InterviewQuestion & { level: InterviewLevel }

const withLevel = (level: InterviewLevel, list: InterviewQuestion[]): InterviewEntry[] =>
  list.map((q) => ({ ...q, level }))

export const INTERVIEW: InterviewEntry[] = [
  ...withLevel('junior', JUNIOR),
  ...withLevel('middle', MIDDLE),
  ...withLevel('senior', SENIOR),
]

export const INTERVIEW_LEVELS: { id: InterviewLevel; title: string; hint: string }[] = [
  { id: 'junior', title: 'Junior', hint: 'База: Linux, сети, Docker, Git, основы CI/CD' },
  { id: 'middle', title: 'Middle', hint: 'Kubernetes, IaC, мониторинг, безопасность, базы данных' },
  { id: 'senior', title: 'Senior', hint: 'Архитектура, масштаб, security, процессы — на вырост' },
]

export const INTERVIEW_CATEGORIES: Record<InterviewCategory, string> = {
  general: 'Общие',
  linux: 'Linux',
  network: 'Сети',
  containers: 'Контейнеры',
  k8s: 'Kubernetes',
  cloud: 'Облака',
  iac: 'IaC',
  cicd: 'CI/CD',
  git: 'Git',
  monitoring: 'Мониторинг',
  security: 'Безопасность',
  databases: 'Базы данных',
  dev: 'Разработка',
  practice: 'Практика',
  soft: 'Soft skills',
}

export function parseInterviewLevel(v: string | null): InterviewLevel | null {
  return v === 'junior' || v === 'middle' || v === 'senior' ? v : null
}

export function parseInterviewCategory(v: string | null): InterviewCategory | null {
  return v && v in INTERVIEW_CATEGORIES ? (v as InterviewCategory) : null
}
