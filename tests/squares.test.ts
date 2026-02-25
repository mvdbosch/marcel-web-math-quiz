import { describe, it, expect } from 'vitest'
import { generateSquaresQuestion } from '../src/engine/squares'
import { SquaresMode } from '../src/types'

describe('squares engine', () => {
  it('produces 4 options for Roots mode', () => {
    const q = generateSquaresQuestion({ mode: SquaresMode.Roots, minBase: 1, maxBase: 30, seed: 1 })
    expect(q.options).toHaveLength(4)
  })

  it('produces 4 options for Squares mode', () => {
    const q = generateSquaresQuestion({ mode: SquaresMode.Squares, minBase: 1, maxBase: 30, seed: 2 })
    expect(q.options).toHaveLength(4)
  })

  it('produces 4 options for Mix mode', () => {
    const q = generateSquaresQuestion({ mode: SquaresMode.Mix, minBase: 1, maxBase: 30, seed: 3 })
    expect(q.options).toHaveLength(4)
  })

  it('correct answer is always in options', () => {
    for (const mode of [SquaresMode.Roots, SquaresMode.Squares, SquaresMode.Mix]) {
      for (let seed = 0; seed < 20; seed++) {
        const q = generateSquaresQuestion({ mode, minBase: 1, maxBase: 30, seed })
        expect(q.options).toContain(q.correctAnswer)
      }
    }
  })

  it('is deterministic for same options', () => {
    const opts = { mode: SquaresMode.Squares, minBase: 5, maxBase: 20, seed: 55 }
    const a = generateSquaresQuestion(opts)
    const b = generateSquaresQuestion(opts)
    expect(a.questionText).toBe(b.questionText)
    expect(a.correctAnswer).toBe(b.correctAnswer)
    expect(a.options).toEqual(b.options)
  })

  it('Roots question contains √', () => {
    const q = generateSquaresQuestion({ mode: SquaresMode.Roots, minBase: 2, maxBase: 15, seed: 7 })
    expect(q.questionText).toContain('√')
  })

  it('Squares question contains ²', () => {
    const q = generateSquaresQuestion({ mode: SquaresMode.Squares, minBase: 2, maxBase: 15, seed: 7 })
    expect(q.questionText).toContain('²')
  })

  it('all 4 options are unique', () => {
    for (const mode of [SquaresMode.Roots, SquaresMode.Squares, SquaresMode.Mix]) {
      for (let seed = 0; seed < 10; seed++) {
        const q = generateSquaresQuestion({ mode, minBase: 1, maxBase: 30, seed })
        expect(new Set(q.options).size).toBe(4)
      }
    }
  })

  it('respects minBase/maxBase range in Squares mode', () => {
    const opts = { mode: SquaresMode.Squares, minBase: 10, maxBase: 12, seed: 0 }
    for (let seed = 0; seed < 20; seed++) {
      const q = generateSquaresQuestion({ ...opts, seed })
      // The question should involve n in [10,12]
      expect(q.questionText).toMatch(/1[012]/)
    }
  })
})
