/**
 * Port of MentalMath.cs → MentalMathGenerator
 * Mirrors all generation logic exactly.
 */
import { MentalType, ALL_MENTAL_TYPES } from '../types'
import type { GeneratedQuestion } from '../types'
import { makeRng } from './rng'
import type { RngLike } from './rng'
import { assertNever, assertQuestionInvariant, uniqueOptions } from './utils'
import { assertDifficultyKey, assertFiniteNumber, invariant } from '../domain/invariant'

export type MentalDifficulty = 'easy' | 'medium' | 'hard' | 'ultra'
const MENTAL_DIFFICULTIES = ['easy', 'medium', 'hard', 'ultra'] as const

function range(diff: MentalDifficulty): [number, number] {
  switch (diff) {
    case 'easy': return [5, 50]
    case 'hard': return [200, 999]
    case 'ultra': return [600, 5000]
    default:     return [30, 199]
  }
}

export function generateMentalQuestion(
  difficulty: MentalDifficulty,
  forced: MentalType | null,
  seed: number | null,
  rng?: RngLike
): GeneratedQuestion {
  assertDifficultyKey(difficulty, MENTAL_DIFFICULTIES, 'generateMentalQuestion/difficulty')
  const random = rng ?? makeRng(seed)
  invariant(!!random, 'generateMentalQuestion: rng is required')
  const type = forced ?? ALL_MENTAL_TYPES[random.nextInt(0, ALL_MENTAL_TYPES.length - 1)]

  const question = (() => {
  switch (type) {
    case MentalType.Add:      return genAdd(difficulty, random)
    case MentalType.Subtract: return genSub(difficulty, random)
    case MentalType.Multiply: return genMul(difficulty, random)
    case MentalType.Divide:   return genDiv(difficulty, random)
    case MentalType.Power:    return genPow(difficulty, random)
    case MentalType.Root:     return genRoot(difficulty, random)
    default:                  return assertNever(type, 'generateMentalQuestion')
  }
  })()

  return assertQuestionInvariant(question, `mental/${type}`)
  }

// ──── Individual generators ────────────────────────────────────────────────────

function makeQ(
  questionText: string,
  ans: number,
  rng: RngLike,
  extra: string[],
  explanation: string,
  type: MentalType
): GeneratedQuestion {
  assertFiniteNumber(ans, 'makeQ/ans')
  const opts = uniqueOptions([String(ans), ...extra], rng)
  return { questionText, correctAnswer: String(ans), options: opts, explanation, quizMode: type }
}

function genAdd(diff: MentalDifficulty, rng: RngLike): GeneratedQuestion {
  const [lo, hi] = range(diff)
  const a = rng.nextInt(lo, hi)
  const b = rng.nextInt(lo, hi)
  const ans = a + b
  return makeQ(
    `${a} + ${b} = ?`, ans, rng,
    [String(ans + rng.nextInt(-15, -1)), String(ans + rng.nextInt(1, 15)), String(a + b + rng.nextInt(-9, 9))],
    `Werk links-naar-rechts met plaatswaarden. | ${a} + ${b} = ${ans}. | Controle: ${ans} − ${b} = ${a}.`, MentalType.Add
  )
}

function genSub(diff: MentalDifficulty, rng: RngLike): GeneratedQuestion {
  const [lo, hi] = range(diff)
  let a = rng.nextInt(lo, hi)
  let b = rng.nextInt(lo, hi)
  if (diff !== 'hard' && diff !== 'ultra' && a < b) { const t = a; a = b; b = t }
  const ans = a - b
  return makeQ(
    `${a} \u2212 ${b} = ?`, ans, rng,
    [String(ans + rng.nextInt(-15, -1)), String(ans + rng.nextInt(1, 15)), String(a - b + rng.nextInt(-9, 9))],
    `Gebruik complement/terugrekening. | ${a} − ${b} = ${ans}. | Controle: ${ans} + ${b} = ${a}.`, MentalType.Subtract
  )
}

function genMul(diff: MentalDifficulty, rng: RngLike): GeneratedQuestion {
  let a: number, b: number
  if (diff === 'easy')       { a = rng.nextInt(2, 12);  b = rng.nextInt(2, 12) }
  else if (diff === 'hard')  { a = rng.nextInt(12, 25); b = rng.nextInt(12, 25) }
  else if (diff === 'ultra') { a = rng.nextInt(20, 60); b = rng.nextInt(20, 60) }
  else                       { a = rng.nextInt(6, 19);  b = rng.nextInt(6, 19) }
  const ans = a * b
  invariant(Number.isInteger(ans), `genMul: expected integer result, got ${ans}`)
  return makeQ(
    `${a} \u00d7 ${b} = ?`, ans, rng,
    [String(a * (b + 1)), String(a * (b - 1)), String(ans + rng.nextInt(-20, 20))],
    `Gebruik distributie/tafels in blokken. | ${a} × ${b} = ${ans}. | Controle: ${ans} ÷ ${b} = ${a}.`, MentalType.Multiply
  )
}

function genDiv(diff: MentalDifficulty, rng: RngLike): GeneratedQuestion {
  const bMap = { easy: [2, 12], medium: [6, 19], hard: [12, 25], ultra: [18, 40] } as const
  const [blo, bhi] = bMap[diff]
  const bv = rng.nextInt(blo, bhi)
  const q  = rng.nextInt(2, diff === 'ultra' ? 80 : diff === 'hard' ? 40 : 20)
  const a  = bv * q
  invariant(Number.isInteger(a / bv), 'genDiv: quotient must be integer')
  return makeQ(
    `${a} \u00f7 ${bv} = ?`, q, rng,
    [String(q + 1), String(Math.max(1, q - 1)), String(q + rng.nextInt(-5, 5))],
    `Zoek de omgekeerde vermenigvuldiging. | ${a} ÷ ${bv} = ${q}. | Controle: ${q} × ${bv} = ${a}.`, MentalType.Divide
  )
}

function genPow(diff: MentalDifficulty, rng: RngLike): GeneratedQuestion {
  if (diff === 'hard' || diff === 'ultra') {
    const exp = diff === 'ultra'
      ? (rng.next() < 0.4 ? 3 : rng.next() < 0.15 ? 4 : 2)
      : (rng.next() < 0.3 ? 3 : 2)
    const base = (() => {
      if (exp === 4) return rng.nextInt(2, 6)
      if (exp === 3) return diff === 'ultra' ? rng.nextInt(3, 12) : rng.nextInt(2, 8)
      return diff === 'ultra' ? rng.nextInt(12, 30) : rng.nextInt(6, 20)
    })()
    const ans = Math.pow(base, exp) | 0
    return makeQ(
      `${base}^${exp} = ?`, ans, rng,
      [String(Math.pow(base + 1, exp) | 0), String(Math.pow(Math.max(1, base - 1), exp) | 0), String(ans + rng.nextInt(-50, 50))],
      `Herken macht als herhaald vermenigvuldigen. | ${base}^${exp} = ${ans}. | Controle met nabije basis (${base - 1} of ${base + 1}).`, MentalType.Power
    )
  } else {
    const a = rng.nextInt(2, diff === 'easy' ? 12 : 16)
    const ans = a * a
    return makeQ(
      `${a}\u00b2 = ?`, ans, rng,
      [String((a + 1) * (a + 1)), String((a - 1) * (a - 1)), String(ans + rng.nextInt(-30, 30))],
      `Gebruik kwadraat-ankers rond bekende waarden. | ${a}² = ${a}×${a} = ${ans}. | Controle: √${ans} = ${a}.`, MentalType.Power
    )
  }
}

function genRoot(diff: MentalDifficulty, rng: RngLike): GeneratedQuestion {
  if ((diff === 'hard' && rng.next() < 0.25) || (diff === 'ultra' && rng.next() < 0.45)) {
    const a = rng.nextInt(2, 9)
    const n = a * a * a
    return makeQ(
      `\u221b${n} = ?`, a, rng,
      [String(a + 1), String(Math.max(1, a - 1)), String(a + rng.nextInt(-3, 3))],
      `Koppel wortel aan inverse macht. | ∛${n} = ${a}. | Controle: ${a}³ = ${n}.`, MentalType.Root
    )
  } else {
    const a = diff === 'easy'
      ? rng.nextInt(2, 12)
      : diff === 'ultra'
        ? rng.nextInt(12, 35)
        : rng.nextInt(6, 20)
    const n = a * a
    return makeQ(
      `\u221a${n} = ?`, a, rng,
      [String(a + 1), String(Math.max(1, a - 1)), String(a + rng.nextInt(-3, 3))],
      `Koppel wortel aan inverse kwadraat. | √${n} = ${a}. | Controle: ${a}² = ${n}.`, MentalType.Root
    )
  }
}
