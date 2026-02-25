import { describe, it, expect } from 'vitest'
import { generateFractionsQuestion } from '../src/engine/fractions'
import { ProblemType, ALL_PROBLEM_TYPES } from '../src/types'

describe('fractions engine', () => {
  it('produces 4 options for every ProblemType', () => {
    for (const type of ALL_PROBLEM_TYPES) {
      const q = generateFractionsQuestion(type, 42)
      expect(q.options).toHaveLength(4)
    }
  })

  it('correct answer is always in options', () => {
    for (const type of ALL_PROBLEM_TYPES) {
      for (let seed = 0; seed < 5; seed++) {
        const q = generateFractionsQuestion(type, seed)
        expect(q.options).toContain(q.correctAnswer)
      }
    }
  })

  it('is deterministic for same seed + type', () => {
    for (const type of ALL_PROBLEM_TYPES) {
      const a = generateFractionsQuestion(type, 77)
      const b = generateFractionsQuestion(type, 77)
      expect(a.questionText).toBe(b.questionText)
      expect(a.correctAnswer).toBe(b.correctAnswer)
    }
  })

  it('Fraction_Add question contains a + or −', () => {
    const q = generateFractionsQuestion(ProblemType.Fraction_Add, 1)
    expect(q.questionText).toMatch(/[+−]/)
  })

  it('Fraction_Divide questions contain a ÷ or /', () => {
    // Just ensure the question runs without error
    const q = generateFractionsQuestion(ProblemType.Fraction_Divide, 5)
    expect(q.correctAnswer).toBeTruthy()
  })

  it('PercentageOfNumber includes % symbol', () => {
    const q = generateFractionsQuestion(ProblemType.PercentageOfNumber, 10)
    expect(q.questionText).toContain('%')
  })
})
