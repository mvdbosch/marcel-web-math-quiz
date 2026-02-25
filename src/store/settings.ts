/**
 * localStorage-backed settings persistence per quiz mode.
 */
import type { QuizSession, FeedbackMode, DifficultyLevel } from '../types'

const KEY = 'quiz_settings'

interface StoredSettings {
  feedbackMode: FeedbackMode
  basic: Partial<QuizSession>
  advanced: Partial<QuizSession>
  fractions: Partial<QuizSession>
  sequence: Partial<QuizSession>
  mixed: Partial<QuizSession>
}

const DEFAULTS: StoredSettings = {
  feedbackMode: 'wrong-only',
  basic: {
    totalQuestions: null,
    timerEnabled: false,
    timerMinutes: 15,
    difficulty: 'medium',
    mentalDifficulty: 'medium',
  },
  advanced: {
    totalQuestions: null,
    timerEnabled: false,
    timerMinutes: 15,
    difficulty: 'medium',
    mentalDifficulty: 'medium',
    squaresMinBase: 1,
    squaresMaxBase: 30,
  },
  fractions: {
    totalQuestions: null,
    timerEnabled: false,
    timerMinutes: 15,
    difficulty: 'medium',
  },
  sequence: {
    totalQuestions: null,
    timerEnabled: false,
    timerMinutes: 15,
    difficulty: 'medium',
    seqDifficulty: 'medium',
    seqAskMode: 'both',
  },
  mixed: {
    totalQuestions: 50,
    timerEnabled: false,
    timerMinutes: 15,
    difficulty: 'medium',
    seqDifficulty: 'medium',
    seqAskMode: 'both',
    mentalDifficulty: 'medium',
    squaresMinBase: 1,
    squaresMaxBase: 30,
  },
}

function isDifficulty(value: unknown): value is DifficultyLevel {
  return value === 'easy' || value === 'medium' || value === 'hard' || value === 'ultra'
}

function resolveDifficulty(mode: Partial<QuizSession>): DifficultyLevel {
  if (isDifficulty(mode.difficulty)) return mode.difficulty
  if (isDifficulty(mode.mentalDifficulty)) return mode.mentalDifficulty
  if (isDifficulty(mode.seqDifficulty)) return mode.seqDifficulty
  return 'medium'
}

function normalizeModeSettings(
  defaults: Partial<QuizSession>,
  parsed: Partial<QuizSession> | undefined
): Partial<QuizSession> {
  const merged = { ...defaults, ...parsed }
  const difficulty = resolveDifficulty(merged)

  return {
    ...merged,
    difficulty,
    mentalDifficulty: merged.mentalDifficulty ?? difficulty,
    seqDifficulty: merged.seqDifficulty ?? difficulty,
  }
}

function load(): StoredSettings {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredSettings>
      return {
        ...DEFAULTS,
        ...parsed,
        basic: normalizeModeSettings(DEFAULTS.basic, parsed.basic),
        advanced: normalizeModeSettings(DEFAULTS.advanced, parsed.advanced),
        fractions: normalizeModeSettings(DEFAULTS.fractions, parsed.fractions),
        sequence: normalizeModeSettings(DEFAULTS.sequence, parsed.sequence),
        mixed: normalizeModeSettings(DEFAULTS.mixed, parsed.mixed),
      }
    }
  } catch { /* ignore */ }
  return { ...DEFAULTS }
}

function save(s: StoredSettings): void {
  try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* ignore */ }
}

export function getSettings(): StoredSettings { return load() }

export function saveSettings(
  mode: 'basic' | 'advanced' | 'fractions' | 'sequence' | 'mixed',
  partial: Partial<QuizSession>
): void {
  const s = load()
  s[mode] = { ...s[mode], ...partial }
  save(s)
}

export function saveFeedbackMode(fm: FeedbackMode): void {
  const s = load()
  s.feedbackMode = fm
  save(s)
}

export function getFeedbackMode(): FeedbackMode {
  return load().feedbackMode
}
