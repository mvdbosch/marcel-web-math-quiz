import type { GeneratedQuestion, MixedQuestionGroup, QuizSession } from '../types'
import { MIXED_GROUP_KEYS, SEQ_TYPE_KEYS, SquaresMode } from '../types'
import { generateFractionsQuestion } from '../engine/fractions'
import { generateMentalQuestion } from '../engine/mentalMath'
import { generateSequenceQuestion } from '../engine/sequences'
import { generateSquaresQuestion } from '../engine/squares'
import { assertNever } from '../engine/utils'
import {
  ADVANCED_MENTAL_TYPES,
  BASIC_MENTAL_TYPES,
  FRACTIONS_PERCENTAGE_TYPES,
} from '../engine/questionPools'
import { invariant } from './invariant'

export function generateQuestionForSession(
  session: QuizSession,
  rng: { nextInt: (lo: number, hi: number) => number; next: () => number }
): GeneratedQuestion {
  invariant(!!rng, 'generateQuestionForSession: rng is required')

  switch (session.mode) {
    case 'basic': {
      const difficulty = session.mentalDifficulty ?? session.difficulty ?? 'medium'
      const types = session.mentalTypes && session.mentalTypes.length > 0
        ? session.mentalTypes
        : BASIC_MENTAL_TYPES
      const type = pickRandom(types, rng)
      return generateMentalQuestion(difficulty, type, session.seed, rng)
    }
    case 'advanced': {
      const difficulty = session.mentalDifficulty ?? session.difficulty ?? 'medium'
      const branches: Array<() => GeneratedQuestion> = []

      const mentalTypes = session.mentalTypes && session.mentalTypes.length > 0
        ? session.mentalTypes
        : []
      if (mentalTypes.length > 0) {
        branches.push(() => {
          const type = pickRandom(mentalTypes, rng)
          return generateMentalQuestion(difficulty, type, session.seed, rng)
        })
      }

      if (session.squaresMode) {
        const squaresMode = session.squaresMode
        branches.push(() => generateSquaresQuestion({
          mode: squaresMode,
          minBase: session.squaresMinBase ?? 1,
          maxBase: session.squaresMaxBase ?? 30,
          difficulty: session.difficulty ?? session.mentalDifficulty ?? 'medium',
          seed: session.seed,
          rng,
        }))
      }

      if (branches.length === 0) {
        const fallbackType = pickRandom(ADVANCED_MENTAL_TYPES, rng)
        return generateMentalQuestion(difficulty, fallbackType, session.seed, rng)
      }

      return pickRandom(branches, rng)()
    }
    case 'fractions': {
      const types = session.mathTypes && session.mathTypes.length > 0
        ? session.mathTypes
        : FRACTIONS_PERCENTAGE_TYPES
      const type = pickRandom(types, rng)
      return generateFractionsQuestion(type, session.seed, rng, session.difficulty ?? 'medium')
    }
    case 'sequence': {
      const types = session.seqTypes && session.seqTypes.length > 0
        ? session.seqTypes
        : [...SEQ_TYPE_KEYS]
      const type = pickRandom(types, rng)
      return generateSequenceQuestion(
        type,
        session.seqDifficulty ?? session.difficulty ?? 'medium',
        session.seqAskMode ?? 'both',
        session.seed,
        rng
      )
    }
    case 'mixed':
      return generateMixedQuestion(session, rng)
    default:
      return assertNever(session.mode, 'generateQuestionForSession')
  }
}

function generateMixedQuestion(
  session: QuizSession,
  rng: { nextInt: (lo: number, hi: number) => number; next: () => number }
): GeneratedQuestion {
  const groups = (session.mixedGroups && session.mixedGroups.length > 0
    ? session.mixedGroups
    : MIXED_GROUP_KEYS) as MixedQuestionGroup[]
  const difficulty = session.difficulty ?? session.mentalDifficulty ?? session.seqDifficulty ?? 'medium'
  const branch = pickRandom(groups, rng)

  switch (branch) {
    case 'basic': {
      const type = pickRandom(BASIC_MENTAL_TYPES, rng)
      return generateMentalQuestion(difficulty, type, session.seed, rng)
    }
    case 'advanced': {
      const type = pickRandom(ADVANCED_MENTAL_TYPES, rng)
      return generateMentalQuestion(difficulty, type, session.seed, rng)
    }
    case 'squares':
      return generateSquaresQuestion({
        mode: session.squaresMode ?? SquaresMode.Mix,
        minBase: session.squaresMinBase ?? 1,
        maxBase: session.squaresMaxBase ?? 30,
        difficulty,
        seed: session.seed,
        rng,
      })
    case 'fractions': {
      const type = pickRandom(FRACTIONS_PERCENTAGE_TYPES, rng)
      return generateFractionsQuestion(type, session.seed, rng, difficulty)
    }
    case 'sequence': {
      const types = session.seqTypes && session.seqTypes.length > 0 ? session.seqTypes : [...SEQ_TYPE_KEYS]
      const type = pickRandom(types, rng)
      return generateSequenceQuestion(
        type,
        session.seqDifficulty ?? session.difficulty ?? 'medium',
        session.seqAskMode ?? 'both',
        session.seed,
        rng
      )
    }
    default:
      return assertNever(branch, 'generateMixedQuestion')
  }
}

export function getModeOffset(mode: QuizSession['mode']): number {
  switch (mode) {
    case 'fractions': return 1337
    case 'sequence': return 4242
    case 'basic': return 777
    case 'advanced': return 9001
    case 'mixed': return 5151
    default: return assertNever(mode, 'getModeOffset')
  }
}

function pickRandom<T>(
  arr: T[] | readonly T[],
  rng: { nextInt: (lo: number, hi: number) => number }
): T {
  invariant(!!arr && arr.length > 0, 'pickRandom: empty collection')
  return arr[rng.nextInt(0, arr.length - 1)]
}
