/**
 * localStorage-backed quiz history.
 */
import type { QuizResult } from '../types'

const KEY = 'quiz_history'
const MAX_ENTRIES = 200

export function loadHistory(): QuizResult[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as QuizResult[]
  } catch { /* ignore */ }
  return []
}

export function saveResult(result: QuizResult): void {
  const history = loadHistory()
  history.unshift(result)
  if (history.length > MAX_ENTRIES) history.splice(MAX_ENTRIES)
  try { localStorage.setItem(KEY, JSON.stringify(history)) } catch { /* ignore */ }
}

export function clearHistory(): void {
  try { localStorage.removeItem(KEY) } catch { /* ignore */ }
}

export function getBestScore(mode: QuizResult['mode']): number {
  const history = loadHistory().filter(r => r.mode === mode)
  if (history.length === 0) return 0
  return Math.max(...history.map(r => r.score))
}
