import { describe, expect, it } from 'vitest'
import { makeRng } from '../src/engine/rng'
import { generateMentalQuestion } from '../src/engine/mentalMath'
import { generateFractionsQuestion } from '../src/engine/fractions'
import { generateSequenceQuestion } from '../src/engine/sequences'
import { generateSquaresQuestion } from '../src/engine/squares'
import { generateQuestionForSession, getModeOffset } from '../src/domain/questionFactory'
import { MentalType, ProblemType, SquaresMode } from '../src/types'
import type { QuizSession } from '../src/types'
import { FRACTIONS_PERCENTAGE_TYPES } from '../src/engine/questionPools'

describe('domain question factory parity', () => {
  it('basic mode parity with mental generator', () => {
    const seed = 7
    const session: QuizSession = {
      mode: 'basic',
      totalQuestions: 10,
      timerEnabled: false,
      timerMinutes: 10,
      feedbackMode: 'wrong-only',
      seed,
      language: 'nl',
      difficulty: 'medium',
      mentalDifficulty: 'medium',
      mentalTypes: [MentalType.Add],
    }

    const aRng = makeRng(seed, getModeOffset('basic'))
    const bRng = makeRng(seed, getModeOffset('basic'))
    const fromDomain = generateQuestionForSession(session, aRng)
    bRng.nextInt(0, 0) // pickRandom over one configured type
    const direct = generateMentalQuestion('medium', MentalType.Add, seed, bRng)
    expect(fromDomain).toEqual(direct)
  })

  it('fractions mode parity with fractions generator', () => {
    const seed = 11
    const session: QuizSession = {
      mode: 'fractions',
      totalQuestions: 10,
      timerEnabled: false,
      timerMinutes: 10,
      feedbackMode: 'wrong-only',
      seed,
      language: 'nl',
      difficulty: 'medium',
      mathTypes: [ProblemType.Fraction_Add],
    }

    const aRng = makeRng(seed, getModeOffset('fractions'))
    const bRng = makeRng(seed, getModeOffset('fractions'))
    const fromDomain = generateQuestionForSession(session, aRng)
    bRng.nextInt(0, 0) // pickRandom over one configured type
    const direct = generateFractionsQuestion(ProblemType.Fraction_Add, seed, bRng, 'medium')
    expect(fromDomain).toEqual(direct)
  })

  it('sequence mode parity with sequence generator', () => {
    const seed = 13
    const session: QuizSession = {
      mode: 'sequence',
      totalQuestions: 10,
      timerEnabled: false,
      timerMinutes: 10,
      feedbackMode: 'wrong-only',
      seed,
      language: 'nl',
      difficulty: 'medium',
      seqDifficulty: 'medium',
      seqAskMode: 'next',
      seqTypes: ['arithmetic'],
    }

    const aRng = makeRng(seed, getModeOffset('sequence'))
    const bRng = makeRng(seed, getModeOffset('sequence'))
    const fromDomain = generateQuestionForSession(session, aRng)
    bRng.nextInt(0, 0) // pickRandom over one configured type
    const direct = generateSequenceQuestion('arithmetic', 'medium', 'next', seed, bRng)
    expect(fromDomain).toEqual(direct)
  })

  it('advanced squares-only parity with squares generator', () => {
    const seed = 17
    const session: QuizSession = {
      mode: 'advanced',
      totalQuestions: 10,
      timerEnabled: false,
      timerMinutes: 10,
      feedbackMode: 'wrong-only',
      seed,
      language: 'nl',
      difficulty: 'medium',
      mentalDifficulty: 'medium',
      mentalTypes: [],
      squaresMode: SquaresMode.Mix,
      squaresMinBase: 1,
      squaresMaxBase: 30,
    }

    const aRng = makeRng(seed, getModeOffset('advanced'))
    const bRng = makeRng(seed, getModeOffset('advanced'))
    const fromDomain = generateQuestionForSession(session, aRng)
    bRng.nextInt(0, 0) // pickRandom over one configured branch
    const direct = generateSquaresQuestion({
      mode: SquaresMode.Mix,
      minBase: 1,
      maxBase: 30,
      difficulty: 'medium',
      seed,
      rng: bRng,
    })
    expect(fromDomain).toEqual(direct)
  })

  it('mixed mode parity when constrained to a single group', () => {
    const seed = 19
    const session: QuizSession = {
      mode: 'mixed',
      totalQuestions: 10,
      timerEnabled: false,
      timerMinutes: 10,
      feedbackMode: 'wrong-only',
      seed,
      language: 'nl',
      difficulty: 'medium',
      mentalDifficulty: 'medium',
      seqDifficulty: 'medium',
      seqAskMode: 'both',
      squaresMode: SquaresMode.Mix,
      squaresMinBase: 1,
      squaresMaxBase: 30,
      mixedGroups: ['fractions'],
    }

    const aRng = makeRng(seed, getModeOffset('mixed'))
    const bRng = makeRng(seed, getModeOffset('mixed'))
    const fromDomain = generateQuestionForSession(session, aRng)

    // first RNG draw in mixed chooses branch index (single group => 0)
    bRng.nextInt(0, 0)
    const type = FRACTIONS_PERCENTAGE_TYPES[bRng.nextInt(0, FRACTIONS_PERCENTAGE_TYPES.length - 1)]
    const direct = generateFractionsQuestion(type, seed, bRng, 'medium')

    expect(fromDomain).toEqual(direct)
  })
})
