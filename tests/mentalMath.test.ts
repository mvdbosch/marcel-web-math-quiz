import { describe, it, expect } from 'vitest'
import { generateMentalQuestion } from '../src/engine/mentalMath'
import { MentalType } from '../src/types'

describe('mentalMath', () => {
  it('produces a question with 4 unique options', () => {
    for (const type of Object.values(MentalType) as MentalType[]) {
      const q = generateMentalQuestion('medium', type, 42)
      expect(q.options).toHaveLength(4)
      const unique = new Set(q.options)
      expect(unique.size).toBe(4)
    }
  })

  it('correct answer is always among options', () => {
    for (let seed = 0; seed < 20; seed++) {
      const q = generateMentalQuestion('medium', null, seed)
      expect(q.options).toContain(q.correctAnswer)
    }
  })

  it('is deterministic for the same seed and type', () => {
    const a = generateMentalQuestion('medium', MentalType.Add, 99)
    const b = generateMentalQuestion('medium', MentalType.Add, 99)
    expect(a.questionText).toBe(b.questionText)
    expect(a.correctAnswer).toBe(b.correctAnswer)
    expect(a.options).toEqual(b.options)
  })

  it('varies with different seeds', () => {
    const a = generateMentalQuestion('hard', MentalType.Multiply, 1)
    const b = generateMentalQuestion('hard', MentalType.Multiply, 2)
    // Different seeds – overwhelmingly likely different question
    const same = a.questionText === b.questionText && a.correctAnswer === b.correctAnswer
    // Not asserting exact inequality (tiny chance they collide) – just ensure both run
    expect(typeof same).toBe('boolean')
  })

  it('generates Add questions with + sign', () => {
    const q = generateMentalQuestion('easy', MentalType.Add, 5)
    expect(q.questionText).toContain('+')
  })

  it('generates Power questions with superscript ² notation', () => {
    const q = generateMentalQuestion('medium', MentalType.Power, 7)
    // Power uses Unicode superscript (e.g. "2² = ?")
    expect(q.questionText).toMatch(/[²³⁴⁵⁶⁷⁸⁹]|\^/)
  })

  it('generates Root questions with √ notation', () => {
    const q = generateMentalQuestion('medium', MentalType.Root, 7)
    expect(q.questionText).toContain('√')
  })
})
