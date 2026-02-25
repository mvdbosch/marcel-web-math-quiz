import { describe, expect, it } from 'vitest'
import type { QuizSession } from '../src/types'
import { SquaresMode } from '../src/types'
import { isValidSession } from '../src/domain/session'
import { BASIC_MENTAL_TYPES, FRACTIONS_PERCENTAGE_TYPES } from '../src/engine/questionPools'

function base(mode: QuizSession['mode']): QuizSession {
  return {
    mode,
    totalQuestions: 10,
    timerEnabled: false,
    timerMinutes: 10,
    feedbackMode: 'wrong-only',
    seed: 1,
    language: 'nl',
  }
}

describe('session validation', () => {
  it('accepts valid basic session', () => {
    const session: QuizSession = {
      ...base('basic'),
      mentalTypes: BASIC_MENTAL_TYPES,
      mentalDifficulty: 'medium',
    }
    expect(isValidSession(session)).toBe(true)
  })

  it('rejects invalid timer and question count', () => {
    const session: QuizSession = {
      ...base('fractions'),
      totalQuestions: 0,
      timerMinutes: 0,
      mathTypes: FRACTIONS_PERCENTAGE_TYPES,
    }
    expect(isValidSession(session)).toBe(false)
  })

  it('rejects invalid advanced square ranges', () => {
    const session: QuizSession = {
      ...base('advanced'),
      mentalDifficulty: 'medium',
      squaresMode: SquaresMode.Mix,
      squaresMinBase: 10,
      squaresMaxBase: 2,
    }
    expect(isValidSession(session)).toBe(false)
  })
})
