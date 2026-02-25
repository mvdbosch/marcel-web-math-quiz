/**
 * Port of SquaresQuiz.cs → MakeQuestion
 */
import { SquaresMode } from '../types'
import type { GeneratedQuestion } from '../types'
import type { DifficultyLevel } from '../types'
import { makeRng } from './rng'
import type { RngLike } from './rng'
import { assertNever, assertQuestionInvariant } from './utils'
import { assertDifficultyKey, assertFiniteNumber, invariant } from '../domain/invariant'

export interface SquaresOptions {
  mode: SquaresMode
  minBase: number
  maxBase: number
  difficulty?: DifficultyLevel
  seed: number | null
  rng?: RngLike
}

const DIFFICULTIES = ['easy', 'medium', 'hard', 'ultra'] as const

export function generateSquaresQuestion(opts: SquaresOptions): GeneratedQuestion {
  assertDifficultyKey(opts.difficulty ?? 'medium', DIFFICULTIES, 'generateSquaresQuestion/difficulty')
  if (!Number.isInteger(opts.minBase) || !Number.isInteger(opts.maxBase) || opts.minBase < 1 || opts.maxBase < opts.minBase) {
    throw new Error(`generateSquaresQuestion: invalid base range ${opts.minBase}..${opts.maxBase}`)
  }

  // SquaresQuiz uses seed + 9001
  const rng = opts.rng ?? makeRng(opts.seed, 9001)
  invariant(!!rng, 'generateSquaresQuestion: rng is required')
  const actual = (() => {
    switch (opts.mode) {
      case SquaresMode.Roots: return SquaresMode.Roots
      case SquaresMode.Squares: return SquaresMode.Squares
      case SquaresMode.Mix: return rng.nextInt(0, 1) === 0 ? SquaresMode.Roots : SquaresMode.Squares
      default: return assertNever(opts.mode, 'generateSquaresQuestion')
    }
  })()

  return assertQuestionInvariant(
    makeQuestion(rng, actual, opts.minBase, opts.maxBase, opts.difficulty ?? 'medium'),
    `squares/${actual}`
  )
}

function makeQuestion(
  rng: RngLike,
  mode: SquaresMode,
  minBase: number,
  maxBase: number,
  difficulty: DifficultyLevel
): GeneratedQuestion {
  const n = rng.nextInt(minBase, maxBase)
  assertFiniteNumber(n, 'makeQuestion/base')

  if (mode === SquaresMode.Roots) {
    const n2 = n * n
    assertFiniteNumber(n2, 'makeQuestion/rootN2')
    const correct = String(n)

    const addBound = (v: number) =>
      v >= Math.max(1, Math.floor(minBase / 2)) && v <= maxBase * 2 ? String(v) : null

    const candidates = [
      addBound(n + 1), addBound(n - 1),
      addBound(n + 2), addBound(n - 2),
      addBound(n * 2), addBound(Math.max(1, Math.floor(n / 2))),
    ].filter((x): x is string => x != null)

    const opts = buildOptions(correct, candidates, rng, difficulty)

    return {
      questionText: `\u221a${n2} = ?`,
      correctAnswer: correct,
      options: opts,
      explanation: `Omdat ${n} \u00d7 ${n} = ${n2}, is \u221a${n2} = ${n}.`,
      quizMode: 'roots',
    }
  } else {
    const n2 = n * n
    assertFiniteNumber(n2, 'makeQuestion/squareN2')
    const correct = String(n2)
    const prev = (n - 1) * (n - 1)
    const next = (n + 1) * (n + 1)

    const addPos = (v: number) => v > 0 ? String(v) : null
    const candidates = [
      addPos(prev),
      addPos(next),
      addPos(n2 - (2 * n - 1)),
      addPos(n2 + (2 * n + 1)),
    ].filter((x): x is string => x != null)

    const opts = buildOptions(correct, candidates, rng, difficulty)

    return {
      questionText: `${n}\u00b2 = ?`,
      correctAnswer: correct,
      options: opts,
      explanation: `${n} \u00d7 ${n} = ${n2}. (Kwadraten veranderen met sprongen van 2n\u00b11.)`,
      quizMode: 'squares',
    }
  }
}

function buildOptions(
  correct: string,
  candidates: string[],
  rng: RngLike,
  difficulty: DifficultyLevel
): string[] {
  const norm = (s: string) => s.trim().toLowerCase()
  const seen = new Set<string>([norm(correct)])
  const opts: string[] = [correct]

  // Shuffle candidates and pick unique ones
  const shuffled = [...candidates]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = rng.nextInt(0, i)
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }

  for (const c of shuffled) {
    if (opts.length >= 4) break
    const k = norm(c)
    if (!seen.has(k)) { seen.add(k); opts.push(c) }
  }

  // Fill to 4 if needed
  let guard = 0
  while (opts.length < 4 && guard++ < 64) {
    const [minWiggle, maxWiggle] = (() => {
      switch (difficulty) {
        case 'easy': return [1, 3]
        case 'hard': return [2, 6]
        case 'ultra': return [3, 10]
        default: return [1, 4]
      }
    })()
    const wiggle = rng.nextInt(minWiggle, maxWiggle) * (rng.nextInt(0, 1) === 0 ? -1 : 1)
    const c = parseInt(correct)
    if (!isNaN(c)) {
      const cand = String(c + wiggle)
      if (!seen.has(norm(cand))) { seen.add(norm(cand)); opts.push(cand) }
    } else break
  }

  if (opts.length < 4) {
    throw new Error(`buildOptions: could not construct 4 unique options for ${correct}`)
  }

  // Shuffle result
  for (let i = opts.length - 1; i > 0; i--) {
    const j = rng.nextInt(0, i)
    ;[opts[i], opts[j]] = [opts[j], opts[i]]
  }

  return opts
}
