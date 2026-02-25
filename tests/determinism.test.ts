import { describe, it, expect } from 'vitest'
import { makeRng } from '../src/engine/rng'
import { ALL_MENTAL_TYPES, ALL_PROBLEM_TYPES, SEQ_TYPE_KEYS, SquaresMode } from '../src/types'
import { generateFractionsQuestion } from '../src/engine/fractions'
import { generateMentalQuestion } from '../src/engine/mentalMath'
import { generateSequenceQuestion } from '../src/engine/sequences'
import { generateSquaresQuestion } from '../src/engine/squares'

describe('deterministic RNG streams', () => {
  it('math sequence is reproducible with shared RNG', () => {
    const aRng = makeRng(123, 1337)
    const bRng = makeRng(123, 1337)

    const a: string[] = []
    const b: string[] = []
    for (let i = 0; i < 8; i++) {
      const typeA = ALL_PROBLEM_TYPES[aRng.nextInt(0, ALL_PROBLEM_TYPES.length - 1)]
      const typeB = ALL_PROBLEM_TYPES[bRng.nextInt(0, ALL_PROBLEM_TYPES.length - 1)]
      a.push(JSON.stringify(generateFractionsQuestion(typeA, 123, aRng)))
      b.push(JSON.stringify(generateFractionsQuestion(typeB, 123, bRng)))
    }

    expect(a).toEqual(b)
  })

  it('mental sequence is reproducible with shared RNG', () => {
    const aRng = makeRng(888, 777)
    const bRng = makeRng(888, 777)

    const a: string[] = []
    const b: string[] = []
    for (let i = 0; i < 8; i++) {
      const typeA = ALL_MENTAL_TYPES[aRng.nextInt(0, ALL_MENTAL_TYPES.length - 1)]
      const typeB = ALL_MENTAL_TYPES[bRng.nextInt(0, ALL_MENTAL_TYPES.length - 1)]
      a.push(JSON.stringify(generateMentalQuestion('medium', typeA, 888, aRng)))
      b.push(JSON.stringify(generateMentalQuestion('medium', typeB, 888, bRng)))
    }

    expect(a).toEqual(b)
  })

  it('sequence and squares streams evolve across consecutive questions', () => {
    const seqRng = makeRng(77, 4242)
    const firstSeq = generateSequenceQuestion('arithmetic', 'medium', 'next', 77, seqRng)
    const secondSeq = generateSequenceQuestion('arithmetic', 'medium', 'next', 77, seqRng)
    expect(firstSeq.questionText).not.toBe(secondSeq.questionText)

    const sqRng = makeRng(77, 9001)
    const firstSq = generateSquaresQuestion({ mode: SquaresMode.Mix, minBase: 1, maxBase: 30, seed: 77, rng: sqRng })
    const secondSq = generateSquaresQuestion({ mode: SquaresMode.Mix, minBase: 1, maxBase: 30, seed: 77, rng: sqRng })
    expect(firstSq.questionText).not.toBe(secondSq.questionText)
  })

  it('all sequence type keys are accepted by generator', () => {
    for (const key of SEQ_TYPE_KEYS) {
      const q = generateSequenceQuestion(key, 'medium', 'both', 42)
      expect(q.options).toHaveLength(4)
    }
  })
})
