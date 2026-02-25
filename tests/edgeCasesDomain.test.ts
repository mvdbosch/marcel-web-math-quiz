import { describe, expect, it } from 'vitest'
import { generateSquaresQuestion } from '../src/engine/squares'
import { generateMentalQuestion } from '../src/engine/mentalMath'
import { generateFractionsQuestion } from '../src/engine/fractions'
import { generateSequenceQuestion } from '../src/engine/sequences'
import { MentalType, ProblemType, SEQ_TYPE_KEYS, SquaresMode } from '../src/types'

describe('domain edge cases', () => {
  it('squares works with minBase == maxBase', () => {
    const q = generateSquaresQuestion({
      mode: SquaresMode.Squares,
      minBase: 12,
      maxBase: 12,
      seed: 1,
      difficulty: 'medium',
    })
    expect(q.questionText).toContain('12²')
    expect(q.correctAnswer).toBe('144')
  })

  it('roots works with narrow min/max range', () => {
    const q = generateSquaresQuestion({
      mode: SquaresMode.Roots,
      minBase: 9,
      maxBase: 9,
      seed: 1,
      difficulty: 'medium',
    })
    expect(q.questionText).toContain('√81')
    expect(q.correctAnswer).toBe('9')
  })

  it('mental ultra add/sub use valid finite outputs', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const add = generateMentalQuestion('ultra', MentalType.Add, seed)
      const sub = generateMentalQuestion('ultra', MentalType.Subtract, seed)
      expect(Number.isFinite(Number(add.correctAnswer))).toBe(true)
      expect(Number.isFinite(Number(sub.correctAnswer))).toBe(true)
    }
  })

  it('fractions edge generators never output NaN', () => {
    const types = [
      ProblemType.Fraction_Divide,
      ProblemType.Fraction_Add,
      ProblemType.Percentage_FindBase,
      ProblemType.Percentage_FindPercent,
    ]
    for (const type of types) {
      for (let seed = 1; seed <= 120; seed++) {
        const q = generateFractionsQuestion(type, seed, undefined, 'ultra')
        expect(q.correctAnswer.toLowerCase().includes('nan')).toBe(false)
      }
    }
  })

  it('all sequence types are covered across easy/ultra difficulties', () => {
    for (const type of SEQ_TYPE_KEYS) {
      const easy = generateSequenceQuestion(type, 'easy', 'both', 12)
      const ultra = generateSequenceQuestion(type, 'ultra', 'both', 12)
      expect(easy.options).toHaveLength(4)
      expect(ultra.options).toHaveLength(4)
    }
  })
})
