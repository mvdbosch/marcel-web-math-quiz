import { describe, expect, it } from 'vitest'
import { makeRng } from '../src/engine/rng'
import type { QuizSession } from '../src/types'
import { SquaresMode } from '../src/types'
import { generateQuestionForSession, getModeOffset } from '../src/domain/questionFactory'
import {
  BASIC_MENTAL_TYPES,
  ADVANCED_MENTAL_TYPES,
  FRACTIONS_PERCENTAGE_TYPES,
} from '../src/engine/questionPools'
import { SEQ_TYPE_KEYS, MIXED_GROUP_KEYS } from '../src/types'

function sessionFor(mode: QuizSession['mode'], seed: number): QuizSession {
  const base = {
    mode,
    totalQuestions: 10,
    timerEnabled: false,
    timerMinutes: 15,
    feedbackMode: 'wrong-only' as const,
    seed,
    language: 'nl' as const,
    difficulty: 'medium' as const,
  }

  switch (mode) {
    case 'basic':
      return { ...base, mentalTypes: BASIC_MENTAL_TYPES, mentalDifficulty: 'medium' }
    case 'advanced':
      return {
        ...base,
        mentalTypes: ADVANCED_MENTAL_TYPES,
        mentalDifficulty: 'medium',
        squaresMode: SquaresMode.Mix,
        squaresMinBase: 1,
        squaresMaxBase: 30,
      }
    case 'fractions':
      return { ...base, mathTypes: FRACTIONS_PERCENTAGE_TYPES }
    case 'sequence':
      return { ...base, seqTypes: [...SEQ_TYPE_KEYS], seqDifficulty: 'medium', seqAskMode: 'both' }
    case 'mixed':
      return {
        ...base,
        mentalDifficulty: 'medium',
        seqDifficulty: 'medium',
        seqAskMode: 'both',
        squaresMode: SquaresMode.Mix,
        squaresMinBase: 1,
        squaresMaxBase: 30,
        mixedGroups: [...MIXED_GROUP_KEYS],
      }
    default:
      throw new Error(`Unsupported mode ${String(mode)}`)
  }
}

function firstFive(mode: QuizSession['mode'], seed = 123): Array<{ q: string; a: string; opts: string[] }> {
  const session = sessionFor(mode, seed)
  const rng = makeRng(seed, getModeOffset(mode))

  const out: Array<{ q: string; a: string; opts: string[] }> = []
  for (let i = 0; i < 5; i++) {
    const q = generateQuestionForSession(session, rng)
    out.push({ q: q.questionText, a: q.correctAnswer, opts: q.options })
  }
  return out
}

describe('domain deterministic regression (first 5 questions)', () => {
  it('basic mode snapshot is stable', () => {
    expect(firstFive('basic')).toMatchInlineSnapshot(`
      [
        {
          "a": "12",
          "opts": [
            "13",
            "11",
            "7",
            "12",
          ],
          "q": "96 ÷ 8 = ?",
        },
        {
          "a": "180",
          "opts": [
            "171",
            "180",
            "168",
            "192",
          ],
          "q": "12 × 15 = ?",
        },
        {
          "a": "38",
          "opts": [
            "38",
            "42",
            "26",
            "41",
          ],
          "q": "75 − 37 = ?",
        },
        {
          "a": "132",
          "opts": [
            "132",
            "123",
            "131",
            "133",
          ],
          "q": "36 + 96 = ?",
        },
        {
          "a": "165",
          "opts": [
            "144",
            "150",
            "165",
            "180",
          ],
          "q": "15 × 11 = ?",
        },
      ]
    `)
  })

  it('advanced mode snapshot is stable', () => {
    expect(firstFive('advanced')).toMatchInlineSnapshot(`
      [
        {
          "a": "256",
          "opts": [
            "256",
            "289",
            "225",
            "253",
          ],
          "q": "16² = ?",
        },
        {
          "a": "19",
          "opts": [
            "38",
            "20",
            "19",
            "17",
          ],
          "q": "√361 = ?",
        },
        {
          "a": "361",
          "opts": [
            "324",
            "361",
            "357",
            "400",
          ],
          "q": "19² = ?",
        },
        {
          "a": "27",
          "opts": [
            "28",
            "54",
            "13",
            "27",
          ],
          "q": "√729 = ?",
        },
        {
          "a": "14",
          "opts": [
            "13",
            "14",
            "15",
            "7",
          ],
          "q": "√196 = ?",
        },
      ]
    `)
  })

  it('fractions mode snapshot is stable', () => {
    expect(firstFive('fractions')).toMatchInlineSnapshot(`
      [
        {
          "a": "25 %",
          "opts": [
            "20 %",
            "35 %",
            "25 %",
            "26 %",
          ],
          "q": "?% van 195 = 48,75",
        },
        {
          "a": "0,03",
          "opts": [
            "0,43",
            "0,03",
            "3,33",
            "0,33",
          ],
          "q": "1/3 × 1/10 = ?",
        },
        {
          "a": "0,42",
          "opts": [
            "0,42",
            "0,18",
            "2,33",
            "1,05",
          ],
          "q": "2/3 × 7/11 = ?",
        },
        {
          "a": "0,23",
          "opts": [
            "0,23",
            "0,97",
            "0,38",
            "0,6",
          ],
          "q": "3/5 × 3/8 = ?",
        },
        {
          "a": "0,02",
          "opts": [
            "0,1",
            "0,02",
            "0,3",
            "0,2",
          ],
          "q": "1/10 × 1/5 = ?",
        },
      ]
    `)
  })

  it('sequence mode snapshot is stable', () => {
    expect(firstFive('sequence')).toMatchInlineSnapshot(`
      [
        {
          "a": "150",
          "opts": [
            "149",
            "151",
            "150",
            "155",
          ],
          "q": "Welke waarde ontbreekt?

      Reeks: 96, ?, 150, 150, 150, 150, 150",
        },
        {
          "a": "-20",
          "opts": [
            "-21",
            "-20",
            "-19",
            "-54",
          ],
          "q": "Welke waarde komt als volgende?

      Reeks: 2, 0, 5, 8, 8, 24, 11, 48, 14, ...",
        },
        {
          "a": "12",
          "opts": [
            "-3",
            "12",
            "27",
            "13",
          ],
          "q": "Welke waarde ontbreekt?

      Reeks: 9, ?, 17, 24, 33, 44, 57, 72",
        },
        {
          "a": "2",
          "opts": [
            "7/2",
            "3",
            "2",
            "1",
          ],
          "q": "Welke waarde ontbreekt?

      Reeks: 0, 1, ?, 3, 4, 5, 6, 7",
        },
        {
          "a": "1",
          "opts": [
            "2",
            "1",
            "3/2",
            "1/2",
          ],
          "q": "Welke waarde ontbreekt?

      Reeks: 0, 1/2, ?, 3/2, 2, 5/2, 3",
        },
      ]
    `)
  })

  it('mixed mode snapshot is stable', () => {
    expect(firstFive('mixed')).toMatchInlineSnapshot(`
      [
        {
          "a": "3",
          "opts": [
            "2",
            "-1455",
            "3",
            "1461",
          ],
          "q": "Welke waarde ontbreekt?

      Reeks: 1, ?, 9, 27, 81, 243, 729, 2187",
        },
        {
          "a": "20",
          "opts": [
            "20",
            "18",
            "40",
            "10",
          ],
          "q": "√400 = ?",
        },
        {
          "a": "113",
          "opts": [
            "113",
            "142",
            "112",
            "84",
          ],
          "q": "Welke waarde komt als volgende?

      Reeks: -1, 4, 15, 32, 55, 84, ...",
        },
        {
          "a": "257",
          "opts": [
            "261",
            "258",
            "257",
            "255",
          ],
          "q": "171 + 86 = ?",
        },
        {
          "a": "13",
          "opts": [
            "14",
            "13",
            "18",
            "8",
          ],
          "q": "Welke waarde ontbreekt?

      Reeks: 5, 10, 8, ?, 11, 16, 14, 19",
        },
      ]
    `)
  })
})
