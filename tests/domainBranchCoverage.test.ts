import { describe, expect, it } from 'vitest'
import {
  answerCurrentQuestion,
  finishFromTimer,
  startQuiz,
  type QuizState,
} from '../src/domain/quizMachine'
import { generateQuestionForSession, getModeOffset } from '../src/domain/questionFactory'
import { isValidSession } from '../src/domain/session'
import { MentalType, ProblemType, SquaresMode } from '../src/types'
import type { GeneratedQuestion, QuizSession } from '../src/types'

interface ScriptedRng {
  nextInt: (lo: number, hi: number) => number
  next: () => number
}

function scriptedRng(sequence: number[]): ScriptedRng {
  let i = 0
  return {
    nextInt(lo: number, hi: number): number {
      const raw = sequence[i] ?? lo
      i++
      if (raw < lo) return lo
      if (raw > hi) return hi
      return raw
    },
    next(): number {
      return 0.5
    },
  }
}

function baseSession(mode: QuizSession['mode']): QuizSession {
  return {
    mode,
    totalQuestions: 10,
    timerEnabled: false,
    timerMinutes: 10,
    feedbackMode: 'wrong-only',
    seed: 123,
    language: 'nl',
    difficulty: 'medium',
  }
}

function q(text: string, correctAnswer: string): GeneratedQuestion {
  return {
    questionText: text,
    correctAnswer,
    options: [correctAnswer, '1', '2', '3'],
    explanation: '',
    quizMode: 'test',
  }
}

describe('domain branch coverage guards', () => {
  it('finishFromTimer returns idle and finished states unchanged', () => {
    const idle: QuizState = { status: 'idle' }
    expect(finishFromTimer(idle)).toEqual(idle)

    const finished: QuizState = { status: 'finished', score: 3, totalMs: 500, answeredCount: 4 }
    expect(finishFromTimer(finished)).toEqual(finished)
  })

  it('finishFromTimer throws on unknown status (never guard)', () => {
    expect(() => finishFromTimer({ status: 'unknown' } as never)).toThrow(/unexpected state/i)
  })

  it('mixed mode uses default groups when mixedGroups is absent', () => {
    const session: QuizSession = {
      ...baseSession('mixed'),
      mixedGroups: undefined,
      seqDifficulty: 'medium',
      seqAskMode: 'both',
    }

    const q = generateQuestionForSession(session, scriptedRng([1, 0])) // default groups[1] => advanced
    expect(['Power', 'Root']).toContain(q.quizMode)
  })

  it('questionFactory never guards throw for invalid discriminants', () => {
    const invalidModeSession = { ...baseSession('basic'), mode: 'invalid' as never }
    expect(() => generateQuestionForSession(invalidModeSession, scriptedRng([0]))).toThrow(
      /generateQuestionForSession/i
    )

    const invalidMixedGroup = {
      ...baseSession('mixed'),
      mixedGroups: ['bad-group' as never],
      seqDifficulty: 'medium' as const,
      seqAskMode: 'both' as const,
    }
    expect(() => generateQuestionForSession(invalidMixedGroup, scriptedRng([0]))).toThrow(
      /generateMixedQuestion/i
    )

    expect(() => getModeOffset('invalid' as never)).toThrow(/getModeOffset/i)
  })

  it('questionFactory covers advanced and default list fallbacks', () => {
    const basicDefaultTypes: QuizSession = {
      ...baseSession('basic'),
      mentalDifficulty: 'medium',
      mentalTypes: undefined,
    }
    const basicQ = generateQuestionForSession(basicDefaultTypes, scriptedRng([0]))
    expect(basicQ.quizMode).toBe(MentalType.Add)

    const advancedConfigured: QuizSession = {
      ...baseSession('advanced'),
      mentalDifficulty: 'medium',
      mentalTypes: [MentalType.Power],
    }
    const configuredQ = generateQuestionForSession(advancedConfigured, scriptedRng([0]))
    expect(configuredQ.quizMode).toBe(MentalType.Power)

    const advancedFallback: QuizSession = {
      ...baseSession('advanced'),
      mentalDifficulty: 'medium',
      mentalTypes: [],
      squaresMode: undefined,
    }
    const fallbackQ = generateQuestionForSession(advancedFallback, scriptedRng([0]))
    expect([MentalType.Power, MentalType.Root]).toContain(fallbackQ.quizMode as MentalType)

    const fractionsDefaultTypes: QuizSession = {
      ...baseSession('fractions'),
      mathTypes: undefined,
    }
    const fractionsQ = generateQuestionForSession(fractionsDefaultTypes, scriptedRng([0]))
    expect(fractionsQ.quizMode).toBe(ProblemType.PercentageOfNumber)

    const sequenceDefaultTypes: QuizSession = {
      ...baseSession('sequence'),
      seqTypes: undefined,
      seqDifficulty: 'medium',
      seqAskMode: 'both',
    }
    const sequenceQ = generateQuestionForSession(sequenceDefaultTypes, scriptedRng([0, 0]))
    expect(sequenceQ.quizMode).toBe('arithmetic')
  })

  it('mixed question factory covers every mixed group branch', () => {
    const basicMixed: QuizSession = {
      ...baseSession('mixed'),
      mixedGroups: ['basic'],
      seqDifficulty: 'medium',
      seqAskMode: 'both',
    }
    const basicQ = generateQuestionForSession(basicMixed, scriptedRng([0, 0]))
    expect(['Add', 'Subtract', 'Multiply', 'Divide']).toContain(basicQ.quizMode)

    const squaresMixedWithDefaults: QuizSession = {
      ...baseSession('mixed'),
      mixedGroups: ['squares'],
      seqDifficulty: 'medium',
      seqAskMode: 'both',
      squaresMode: undefined,
      squaresMinBase: undefined,
      squaresMaxBase: undefined,
    }
    const squaresQ = generateQuestionForSession(squaresMixedWithDefaults, scriptedRng([0, 0, 0, 0]))
    expect(['roots', 'squares']).toContain(squaresQ.quizMode)

    const sequenceMixedDefaultSeqTypes: QuizSession = {
      ...baseSession('mixed'),
      mixedGroups: ['sequence'],
      seqDifficulty: 'medium',
      seqAskMode: undefined,
      seqTypes: undefined,
    }
    const sequenceQ = generateQuestionForSession(sequenceMixedDefaultSeqTypes, scriptedRng([0, 0, 0]))
    expect(sequenceQ.quizMode).toBe('arithmetic')
  })

  it('questionFactory fallback chains cover sequence and mixed difficulty defaults', () => {
    const basicDifficultyDefault: QuizSession = {
      ...baseSession('basic'),
      difficulty: undefined,
      mentalDifficulty: undefined,
      mentalTypes: [MentalType.Add],
    }
    const bq = generateQuestionForSession(basicDifficultyDefault, scriptedRng([0]))
    expect(bq.quizMode).toBe(MentalType.Add)

    const advancedDifficultyDefault: QuizSession = {
      ...baseSession('advanced'),
      difficulty: undefined,
      mentalDifficulty: undefined,
      mentalTypes: [MentalType.Power],
      squaresMode: undefined,
    }
    const aq = generateQuestionForSession(advancedDifficultyDefault, scriptedRng([0]))
    expect(aq.quizMode).toBe(MentalType.Power)

    const advancedSquaresDefaultFields: QuizSession = {
      ...baseSession('advanced'),
      difficulty: undefined,
      mentalDifficulty: undefined,
      mentalTypes: [],
      squaresMode: SquaresMode.Roots,
      squaresMinBase: undefined,
      squaresMaxBase: undefined,
    }
    const asq = generateQuestionForSession(advancedSquaresDefaultFields, scriptedRng([0, 0]))
    expect(asq.quizMode).toBe('roots')

    const fractionsDifficultyDefault: QuizSession = {
      ...baseSession('fractions'),
      difficulty: undefined,
      mathTypes: [ProblemType.Fraction_Add],
    }
    const fq = generateQuestionForSession(fractionsDifficultyDefault, scriptedRng([0]))
    expect(fq.quizMode).toBe(ProblemType.Fraction_Add)

    const sequenceAllDefaults: QuizSession = {
      ...baseSession('sequence'),
      difficulty: undefined,
      seqTypes: ['arithmetic'],
      seqDifficulty: undefined,
      seqAskMode: undefined,
    }
    const q1 = generateQuestionForSession(sequenceAllDefaults, scriptedRng([0, 0]))
    expect(q1.quizMode).toBe('arithmetic')

    const sequenceMixedConfiguredType: QuizSession = {
      ...baseSession('mixed'),
      mixedGroups: ['sequence'],
      difficulty: undefined,
      seqTypes: ['arithmetic'],
      seqDifficulty: undefined,
      seqAskMode: undefined,
    }
    const q2 = generateQuestionForSession(sequenceMixedConfiguredType, scriptedRng([0, 0, 0]))
    expect(q2.quizMode).toBe('arithmetic')

    const mixedDifficultyFromMental: QuizSession = {
      ...baseSession('mixed'),
      mixedGroups: ['basic'],
      difficulty: undefined,
      mentalDifficulty: 'hard',
      seqDifficulty: undefined,
    }
    const q3 = generateQuestionForSession(mixedDifficultyFromMental, scriptedRng([0, 0]))
    expect(['Add', 'Subtract', 'Multiply', 'Divide']).toContain(q3.quizMode)

    const mixedDifficultyFromSeq: QuizSession = {
      ...baseSession('mixed'),
      mixedGroups: ['basic'],
      difficulty: undefined,
      mentalDifficulty: undefined,
      seqDifficulty: 'hard',
    }
    const q4 = generateQuestionForSession(mixedDifficultyFromSeq, scriptedRng([0, 0]))
    expect(['Add', 'Subtract', 'Multiply', 'Divide']).toContain(q4.quizMode)

    const mixedDifficultyDefaultMedium: QuizSession = {
      ...baseSession('mixed'),
      mixedGroups: ['basic'],
      difficulty: undefined,
      mentalDifficulty: undefined,
      seqDifficulty: undefined,
    }
    const q5 = generateQuestionForSession(mixedDifficultyDefaultMedium, scriptedRng([0, 0]))
    expect(['Add', 'Subtract', 'Multiply', 'Divide']).toContain(q5.quizMode)
  })

  it('wrong answer branch does not increment score', () => {
    const state = startQuiz(q('Q1', '10'))
    const next = answerCurrentQuestion(state, { selectedIdx: 1, elapsedMs: 5 })
    expect(next.score).toBe(0)
  })

  it('session validator handles remaining mode branches and fallback groups', () => {
    const invalidTimerNonInteger: QuizSession = {
      ...baseSession('basic'),
      timerMinutes: 1.5,
      mentalTypes: [MentalType.Add],
      mentalDifficulty: 'medium',
    }
    expect(isValidSession(invalidTimerNonInteger)).toBe(false)

    const fractionsValid: QuizSession = {
      ...baseSession('fractions'),
      mathTypes: [ProblemType.Fraction_Add],
    }
    expect(isValidSession(fractionsValid)).toBe(true)

    const sequenceValid: QuizSession = {
      ...baseSession('sequence'),
      seqTypes: ['arithmetic'],
      seqDifficulty: 'medium',
      seqAskMode: 'both',
    }
    expect(isValidSession(sequenceValid)).toBe(true)

    const sequenceInvalid: QuizSession = {
      ...baseSession('sequence'),
      seqTypes: [],
      seqDifficulty: 'medium',
      seqAskMode: 'both',
    }
    expect(isValidSession(sequenceInvalid)).toBe(false)

    const advancedMentalOnly: QuizSession = {
      ...baseSession('advanced'),
      mentalTypes: [MentalType.Power],
      mentalDifficulty: 'medium',
    }
    expect(isValidSession(advancedMentalOnly)).toBe(true)

    const advancedNoMentalNoSquares: QuizSession = {
      ...baseSession('advanced'),
      mentalTypes: [],
      squaresMode: undefined,
      mentalDifficulty: 'medium',
    }
    expect(isValidSession(advancedNoMentalNoSquares)).toBe(false)

    const advancedNoDifficulty: QuizSession = {
      ...baseSession('advanced'),
      mentalTypes: [MentalType.Power],
      difficulty: undefined,
      mentalDifficulty: undefined,
    }
    expect(isValidSession(advancedNoDifficulty)).toBe(false)

    const basicNoDifficulty: QuizSession = {
      ...baseSession('basic'),
      mentalTypes: [MentalType.Add],
      difficulty: undefined,
      mentalDifficulty: undefined,
    }
    expect(isValidSession(basicNoDifficulty)).toBe(false)

    const sequenceMissingAskMode: QuizSession = {
      ...baseSession('sequence'),
      seqTypes: ['arithmetic'],
      seqDifficulty: 'medium',
      seqAskMode: undefined,
    }
    expect(isValidSession(sequenceMissingAskMode)).toBe(false)

    const sequenceMissingDifficulty: QuizSession = {
      ...baseSession('sequence'),
      seqTypes: ['arithmetic'],
      difficulty: undefined,
      seqDifficulty: undefined,
      seqAskMode: 'both',
    }
    expect(isValidSession(sequenceMissingDifficulty)).toBe(false)

    const mixedDefaultGroupsValid: QuizSession = {
      ...baseSession('mixed'),
      mixedGroups: undefined,
      seqDifficulty: 'medium',
      squaresMinBase: 1,
      squaresMaxBase: 30,
    }
    expect(isValidSession(mixedDefaultGroupsValid)).toBe(true)

    const mixedSquaresInvalidRange: QuizSession = {
      ...baseSession('mixed'),
      mixedGroups: ['squares'],
      seqDifficulty: 'medium',
      squaresMinBase: 10,
      squaresMaxBase: 2,
    }
    expect(isValidSession(mixedSquaresInvalidRange)).toBe(false)

    const mixedSquaresMissingRange: QuizSession = {
      ...baseSession('mixed'),
      mixedGroups: ['squares'],
      seqDifficulty: 'medium',
      squaresMinBase: undefined,
      squaresMaxBase: undefined,
    }
    expect(isValidSession(mixedSquaresMissingRange)).toBe(false)

    const mixedSquaresMissingMax: QuizSession = {
      ...baseSession('mixed'),
      mixedGroups: ['squares'],
      seqDifficulty: 'medium',
      squaresMinBase: 1,
      squaresMaxBase: undefined,
    }
    expect(isValidSession(mixedSquaresMissingMax)).toBe(false)

    const mixedSquaresMinTooSmall: QuizSession = {
      ...baseSession('mixed'),
      mixedGroups: ['squares'],
      seqDifficulty: 'medium',
      squaresMinBase: 0,
      squaresMaxBase: 5,
    }
    expect(isValidSession(mixedSquaresMinTooSmall)).toBe(false)

    const mixedNoDifficulty: QuizSession = {
      ...baseSession('mixed'),
      mixedGroups: ['basic'],
      difficulty: undefined,
      mentalDifficulty: undefined,
      seqDifficulty: undefined,
    }
    expect(isValidSession(mixedNoDifficulty)).toBe(false)

    const unknownMode = { ...baseSession('basic'), mode: 'unknown' as never }
    expect(isValidSession(unknownMode)).toBe(false)
  })
})
