import { describe, expect, it } from 'vitest'
import { invariant } from '../src/domain/invariant'
import { assertQuestionInvariant } from '../src/engine/utils'
import { generateMentalQuestion } from '../src/engine/mentalMath'
import { generateFractionsQuestion } from '../src/engine/fractions'
import { generateSequenceQuestion } from '../src/engine/sequences'
import { generateSquaresQuestion } from '../src/engine/squares'
import { MentalType, ProblemType, SquaresMode } from '../src/types'

describe('runtime invariants', () => {
  it('invariant helper throws on false conditions', () => {
    expect(() => invariant(false, 'boom')).toThrow('boom')
  })

  it('question invariant enforces exactly four options', () => {
    expect(() => assertQuestionInvariant({
      questionText: 'Q',
      correctAnswer: '1',
      options: ['1', '2', '3'],
      explanation: '',
      quizMode: 'x',
    }, 'ctx')).toThrow(/exactly 4 options/)
  })

  it('question invariant enforces option uniqueness', () => {
    expect(() => assertQuestionInvariant({
      questionText: 'Q',
      correctAnswer: '1',
      options: ['1', '1', '2', '3'],
      explanation: '',
      quizMode: 'x',
    }, 'ctx')).toThrow(/unique/)
  })

  it('question invariant enforces inclusion of correct answer', () => {
    expect(() => assertQuestionInvariant({
      questionText: 'Q',
      correctAnswer: '9',
      options: ['1', '2', '3', '4'],
      explanation: '',
      quizMode: 'x',
    }, 'ctx')).toThrow(/correct answer/)
  })

  it('mental generator validates difficulty keys', () => {
    expect(() => generateMentalQuestion('invalid' as never, MentalType.Add, 1)).toThrow(/difficulty/i)
  })

  it('fractions generator validates difficulty keys', () => {
    expect(() =>
      generateFractionsQuestion(ProblemType.Fraction_Add, 1, undefined, 'invalid' as never)
    ).toThrow(/difficulty/i)
  })

  it('sequence generator validates type and ask mode', () => {
    expect(() => generateSequenceQuestion('unknown', 'medium', 'both', 1)).toThrow(/typeKey/i)
    expect(() => generateSequenceQuestion('arithmetic', 'medium', 'bad' as never, 1)).toThrow(/askMode/i)
  })

  it('squares generator validates base ranges', () => {
    expect(() => generateSquaresQuestion({
      mode: SquaresMode.Mix,
      minBase: 10,
      maxBase: 2,
      seed: 1,
    })).toThrow(/invalid base range/)
  })
})
