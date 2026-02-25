import type { RngLike } from './rng'
import type { GeneratedQuestion } from '../types'
import { assertFiniteNumber, invariant } from '../domain/invariant'

// ─── Math helpers ────────────────────────────────────────────────────────────

export function gcd(a: number, b: number): number {
  a = Math.abs(a); b = Math.abs(b)
  while (b !== 0) { const t = b; b = a % b; a = t }
  return a === 0 ? 1 : a
}

export function lcm(a: number, b: number): number {
  return (a / gcd(a, b)) * b
}

export function simplify(num: number, den: number): [number, number] {
  if (den === 0) return [num, 1]
  const g = gcd(Math.abs(num), Math.abs(den))
  num = num / g; den = den / g
  if (den < 0) { den = -den; num = -num }
  return [num, den]
}

// ─── Dutch decimal formatting (mirrors FractionsQuiz FmtDec / FmtPct) ────────

/**
 * Format a decimal value Dutch-style:
 * - Integer values: no decimal separator ("42")
 * - Non-integer: up to 2 significant decimals, dot→comma ("3,25")
 */
export function fmtDec(v: number): string {
  if (v % 1 === 0) return String(Math.trunc(v))
  // Up to 2 decimal places, strip trailing zeros
  let s = v.toFixed(2).replace(/\.?0+$/, '')
  return s.replace('.', ',')
}

/**
 * Format a percentage value: same as fmtDec but for the percentage number.
 */
export function fmtPct(p: number): string {
  return fmtDec(p)
}

/**
 * Format fraction as nice decimal or fraction string.
 */
export function fractionToNiceDecimal(num: number, den: number): string {
  const [n, d] = simplify(num, den)
  const v = d === 0 ? 0 : n / d
  return fmtDec(v)
}

// ─── Answer normalisation (mirrors QuizUI.Same) ──────────────────────────────

export function normaliseAnswer(s: string): string {
  return (s ?? '').trim().replace(/\s/g, '').replace(',', '.').toLowerCase()
}

export function answersMatch(a: string, b: string): boolean {
  return normaliseAnswer(a) === normaliseAnswer(b)
}

// ─── Shuffle ─────────────────────────────────────────────────────────────────

export function shuffle<T>(arr: T[], rng: RngLike): T[] {
  invariant(!!rng, 'shuffle: rng is required')
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = rng.nextInt(0, i)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// ─── Unique options helper ─────────────────────────────────────────────────

/**
 * Build list of 4 unique string options from seeds, shuffled.
 * Mirrors MentalMathGenerator.UniqueOptions.
 */
export function uniqueOptions(seeds: string[], rng: RngLike): string[] {
  invariant(!!rng, 'uniqueOptions: rng is required')
  const norm = (s: string) => (s ?? '').trim().replace(/\s/g, '').replace(',', '.').toLowerCase()
  const seen = new Set<string>()
  const opts: string[] = []

  const tryAdd = (s: string) => {
    if (!s || s.trim() === '') return
    const k = norm(s)
    if (!seen.has(k)) { seen.add(k); opts.push(s) }
  }

  for (const s of seeds) tryAdd(s)

  while (opts.length < 4) {
    const baseStr = opts.length > 0 ? opts[opts.length - 1] : (seeds[0] ?? '0')
    const v = parseInt(baseStr.replace(',', '.')) || 0
    let cand: number
    do { cand = v + rng.nextInt(-15, 15) } while (cand === v || seen.has(norm(String(cand))))
    tryAdd(String(cand))
  }

  return shuffle(opts, rng)
}

// ─── Pretty-print a double as fraction or decimal (mirrors SequenceQuiz.Pretty) ─

export function prettyDouble(x: number): string {
  assertFiniteNumber(x, 'prettyDouble/x')
  const QMAX = 20
  let bestErr = Number.MAX_VALUE
  let bestP = 0, bestQ = 1
  for (let q = 1; q <= QMAX; q++) {
    const p = Math.round(x * q)
    const err = Math.abs(x - p / q)
    if (err < bestErr) { bestErr = err; bestP = p; bestQ = q }
  }
  if (bestErr <= 1e-6 || (bestErr <= 1e-3 && bestQ <= 12)) {
    const g = gcd(Math.abs(bestP), Math.abs(bestQ))
    bestP /= g; bestQ /= g
    if (bestQ === 1) return String(bestP)
    return `${bestP}/${bestQ}`
  }
  return x.toFixed(3).replace(/\.?0+$/, '').replace('.', ',')
}

export function assertNever(x: never, context: string): never {
  throw new Error(`${context}: unsupported value "${String(x)}"`)
}

export function assertQuestionInvariant(question: GeneratedQuestion, context: string): GeneratedQuestion {
  invariant(question.options.length === 4, `${context}: expected exactly 4 options, got ${question.options.length}`)

  const unique = new Set(question.options.map(normaliseAnswer))
  invariant(unique.size === 4, `${context}: options must be unique`)

  const hasCorrect = question.options.some(opt => answersMatch(opt, question.correctAnswer))
  invariant(hasCorrect, `${context}: correct answer missing from options`)

  return question
}
