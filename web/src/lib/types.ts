export type AssistOperation =
  | 'understand_page'
  | 'explain_element'
  | 'guide_task'
  | 'ask_follow_up'
  | 'simplify_text'

export interface InteractiveElementInfo {
  id: string
  tag: string
  role: string
  label: string
  type?: string
  href?: string
  required?: boolean
}

export interface PageSnapshot {
  title: string
  url: string
  headings: string[]
  textExcerpt: string
  elements: InteractiveElementInfo[]
}

export interface ElementSnapshot {
  tag: string
  role: string
  label: string
  type?: string
  placeholder?: string
  required?: boolean
  disabled?: boolean
  href?: string
  sectionContext?: string
}

export interface TaskStep {
  stepNumber: number
  instruction: string
  explanation: string
  elementId: string | null
}

export interface TaskGuideResult {
  summary: string
  steps: TaskStep[]
}

export type AssistRequest =
  | { operation: 'understand_page'; snapshot: PageSnapshot }
  | { operation: 'explain_element'; element: ElementSnapshot }
  | { operation: 'guide_task'; goal: string; snapshot: PageSnapshot }
  | { operation: 'ask_follow_up'; question: string; context: string }
  | { operation: 'simplify_text'; text: string; level?: 3 | 5 | 8 }

export type AssistResponse<T = unknown> =
  | { ok: true; data: T }
  | { ok: false; error: string }
