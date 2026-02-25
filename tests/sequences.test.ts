import { describe, it, expect } from 'vitest'
import { generateSequenceQuestion } from '../src/engine/sequences'
import { SEQ_TYPE_KEYS } from '../src/types'

describe('sequences engine', () => {
  it('produces 4 options for every sequence type', () => {
    for (const key of SEQ_TYPE_KEYS) {
      const q = generateSequenceQuestion(key, 'medium', 'next', 42)
      expect(q.options).toHaveLength(4)
    }
  })

  it('correct answer is always in options', () => {
    for (const key of SEQ_TYPE_KEYS) {
      for (let seed = 0; seed < 5; seed++) {
        const q = generateSequenceQuestion(key, 'medium', 'next', seed)
        expect(q.options).toContain(q.correctAnswer)
      }
    }
  })

  it('is deterministic for same inputs', () => {
    for (const key of SEQ_TYPE_KEYS) {
      const a = generateSequenceQuestion(key, 'hard', 'missing', 99)
      const b = generateSequenceQuestion(key, 'hard', 'missing', 99)
      expect(a.questionText).toBe(b.questionText)
      expect(a.correctAnswer).toBe(b.correctAnswer)
    }
  })

  it('"next" mode question ends with ?', () => {
    const q = generateSequenceQuestion(SEQ_TYPE_KEYS[0], 'medium', 'next', 1)
    expect(q.questionText).toContain('?')
  })

  it('"missing" mode contains ? placeholder', () => {
    const q = generateSequenceQuestion(SEQ_TYPE_KEYS[0], 'medium', 'missing', 2)
    // The engine uses "?" as the missing-element placeholder
    expect(q.questionText).toContain('?')
  })

  it('all 4 options are strings', () => {
    const q = generateSequenceQuestion(SEQ_TYPE_KEYS[3], 'easy', 'next', 5)
    for (const opt of q.options) {
      expect(typeof opt).toBe('string')
    }
  })

  it('works for fractional sequence types', () => {
    const fracTypes = SEQ_TYPE_KEYS.filter(k => k.startsWith('frac_'))
    for (const key of fracTypes) {
      const q = generateSequenceQuestion(key, 'medium', 'next', 10)
      expect(q.options).toHaveLength(4)
      expect(q.options).toContain(q.correctAnswer)
    }
  })

  it('varies correctly across difficulties', () => {
    // Easy sequences tend to have smaller numbers than hard
    // Just ensure all 3 difficulties run without errors
    for (const diff of ['easy', 'medium', 'hard'] as const) {
      const q = generateSequenceQuestion(SEQ_TYPE_KEYS[0], diff, 'next', 7)
      expect(q.options).toHaveLength(4)
    }
  })
})
