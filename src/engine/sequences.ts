/**
 * Port of IQSequences.cs
 * All sequence generators ported exactly.
 */
import type { GeneratedQuestion } from '../types'
import { SEQ_TYPE_KEYS } from '../types'
import { makeRng } from './rng'
import type { RngLike } from './rng'
import { assertNever, assertQuestionInvariant, prettyDouble, shuffle } from './utils'
import { assertDifficultyKey, assertFiniteNumber, assertOneOf, invariant } from '../domain/invariant'

export type SeqDifficulty = 'easy' | 'medium' | 'hard' | 'ultra'
export type AskMode = 'next' | 'missing' | 'both'
const DIFFICULTIES = ['easy', 'medium', 'hard', 'ultra'] as const
const ASK_MODES = ['next', 'missing', 'both'] as const

// ──── Difficulty ranges (mirrors ChooseDifficultyRanges) ─────────────────────
function chooseDifficultyRanges(difficulty: SeqDifficulty) {
  switch (difficulty) {
    case 'easy': return { minStep: 1, maxStep: 5, minStart: 0, maxStart: 10, minLen: 6, maxLen: 8 }
    case 'hard': return { minStep: 2, maxStep: 9, minStart: -5, maxStart: 15, minLen: 7, maxLen: 10 }
    case 'ultra': return { minStep: 3, maxStep: 14, minStart: -20, maxStart: 40, minLen: 8, maxLen: 12 }
    default:     return { minStep: 1, maxStep: 7, minStart: -2, maxStart: 12, minLen: 6, maxLen: 9 }
  }
}

// ──── Public entry ─────────────────────────────────────────────────────────────

export function generateSequenceQuestion(
  typeKey: string,
  difficulty: SeqDifficulty,
  askMode: AskMode,
  seed: number | null,
  rng?: RngLike
): GeneratedQuestion {
  assertOneOf(typeKey, SEQ_TYPE_KEYS, 'generateSequenceQuestion/typeKey')
  assertDifficultyKey(difficulty, DIFFICULTIES, 'generateSequenceQuestion/difficulty')
  assertOneOf(askMode, ASK_MODES, 'generateSequenceQuestion/askMode')

  // SequenceQuiz uses seed + 4242
  const random = rng ?? makeRng(seed, 4242)
  invariant(!!random, 'generateSequenceQuestion: rng is required')
  const isFrac = typeKey.startsWith('frac_')

  if (isFrac) {
    return assertQuestionInvariant(
      generateFracSequence(typeKey, difficulty, askMode, random),
      `sequence/${typeKey}`
    )
  }

  const { seq, uitleg, herken, voorbeeld } = generateIntSequence(typeKey, difficulty, random)
  const question = buildIntQuestion(seq, askMode, random)
  const optNums = makeIntChoices(seq, question.answer, 4, random)
  const options = optNums.map(String)

  return assertQuestionInvariant({
    questionText: question.text,
    correctAnswer: String(question.answer),
    options,
    explanation: [uitleg, herken, voorbeeld].filter(Boolean).join(' | '),
    quizMode: typeKey,
  }, `sequence/${typeKey}`)
}

// ──── Integer sequence builders ────────────────────────────────────────────────

interface IntSeq { seq: number[]; uitleg: string; herken: string; voorbeeld: string }

function generateIntSequence(typeKey: string, diff: SeqDifficulty, rng: RngLike): IntSeq {
  switch (typeKey) {
    case 'arithmetic':            return genArithmetic(diff, rng)
    case 'geometric':             return genGeometric(diff, rng)
    case 'increasing_diffs':      return genIncreasingDiffs(diff, rng)
    case 'alt_add_sub':           return genAltAddSub(diff, rng)
    case 'alt_doubling':          return genAltDoubling(diff, rng)
    case 'interleaved_two_aps':   return genInterleavedTwoAPs(diff, rng)
    case 'interleaved_mixed_poly':return genInterleavedMixedPoly(diff, rng)
    case 'fibonacci_like':        return genFibonacciLike(diff, rng)
    case 'primes':                return genPrimes(diff, rng)
    case 'polygonal':             return genPolygonal(diff, rng)
    case 'quadratic':             return genQuadratic(diff, rng)
    case 'repeating_diff':        return genRepeatingDiff(diff, rng)
    case 'power_steps':           return genPowerSteps(diff, rng)
    case 'digit_product':         return genDigitProduct(diff, rng)
    case 'poly_k':                return genPolyK(diff, rng)
    default:                      return assertNever(typeKey as never, 'generateIntSequence')
  }
}

interface IntQuestion { text: string; answer: number }

function buildIntQuestion(seq: number[], askMode: AskMode, rng: RngLike): IntQuestion {
  const useNext = askMode === 'next' ? true : askMode === 'missing' ? false : rng.nextInt(0, 1) === 0

  if (useNext) {
    const a = seq[seq.length - 1]
    const b = seq[seq.length - 2]
    const answer = a + (a - b)   // last-diff extrapolation – mirrors C# exactly
    assertFiniteNumber(answer, 'buildIntQuestion/answer')
    const text = 'Welke waarde komt als volgende?\n\nReeks: ' + seq.join(', ') + ', ...'
    return { text, answer }
  } else {
    const hole = rng.nextInt(1, Math.max(2, seq.length - 2))
    const answer = seq[hole]
    assertFiniteNumber(answer, 'buildIntQuestion/missingAnswer')
    const shown = seq.map((x, i) => i === hole ? '?' : String(x))
    const text = 'Welke waarde ontbreekt?\n\nReeks: ' + shown.join(', ')
    return { text, answer }
  }
}

function makeIntChoices(seq: number[], answer: number, k: number, rng: RngLike): number[] {
  const seen = new Set<number>([answer])
  const opts: number[] = [answer]

  const add = (v: number) => { if (!seen.has(v)) { seen.add(v); opts.push(v) } }

  // Near-miss from last diff
  if (seq.length >= 3) {
    const d = seq[seq.length - 1] - seq[seq.length - 2]
    add(answer + d)
    add(answer - d)
    if (d !== 1 && d !== -1) { add(answer + 1); add(answer - 1) }
  }

  let guard = 0
  while (opts.length < Math.max(4, k) && guard++ < 50) {
    let wiggle = rng.nextInt(-5, 5)
    if (wiggle === 0) wiggle = 1
    add(answer + wiggle)
  }

  let list = shuffle(opts, rng)
  if (list.length > k) list = list.slice(0, k)
  if (!list.includes(answer)) { list[0] = answer; list = shuffle(list, rng) }
  return list
}

// ──── Double (fraction) sequence builders ────────────────────────────────────

function generateFracSequence(typeKey: string, diff: SeqDifficulty, askMode: AskMode, rng: RngLike): GeneratedQuestion {
  let seq: number[]
  let uitleg: string, herken: string, voorbeeld: string

  switch (typeKey) {
    case 'frac_step': {
      const r = chooseDifficultyRanges(diff)
      const len = rng.nextInt(r.minLen, r.maxLen)
      const step = rng.nextInt(1, 2) * 0.5
      seq = Array.from({ length: len }, (_, i) => Math.round((i * step) * 1e6) / 1e6)
      uitleg = 'Lineaire toename in kleine breukstappen (bijv. \u00bd).'
      herken = 'Verschillen zijn constant (fractioneel).'
      voorbeeld = '0, \u00bd, 1, 1\u00bd, 2, \u2026'
      break
    }
    case 'frac_numden_pair': {
      const r = chooseDifficultyRanges(diff)
      const len = rng.nextInt(r.minLen, r.maxLen)
      const p0 = rng.nextInt(1, 3), ps = rng.nextInt(1, 2)
      const q0 = rng.nextInt(2, 8), qs = rng.nextInt(1, 3)
      seq = Array.from({ length: len }, (_, i) => Math.round(((p0 + i * ps) / (q0 + i * qs)) * 1e6) / 1e6)
      uitleg = 'Teller en noemer hebben afzonderlijke lineaire reeksen.'
      herken = 'Teller/noemer afzonderlijk bekeken vormen AP\u2019s.'
      voorbeeld = '1/2, 2/4, 3/6, \u2026'
      break
    }
    case 'frac_mix': {
      // build base from frac_numden_pair then replace some with integers/.5
      const r = chooseDifficultyRanges(diff)
      const len = rng.nextInt(r.minLen, r.maxLen)
      const p0 = rng.nextInt(1, 3), ps = rng.nextInt(1, 2)
      const q0 = rng.nextInt(2, 8), qs = rng.nextInt(1, 3)
      seq = Array.from({ length: len }, (_, i) => Math.round(((p0 + i * ps) / (q0 + i * qs)) * 1e6) / 1e6)
      for (let i = 1; i < seq.length; i += rng.nextInt(2, 3)) {
        const half = rng.next() < 0.5
        const base = rng.nextInt(0, 6)
        seq[i] = Math.round((half ? base + 0.5 : base) * 1e6) / 1e6
      }
      uitleg = 'Combinatie: teller/noemer-reeks met tussendoor gewone waarden.'
      herken = 'Sommige termen zijn exacte halven of integers.'
      voorbeeld = '\u2026, 1/3, 2/4, \u00bd, 4/5, 2, 7/3, \u2026'
      break
    }
    case 'frac_combi': {
      const pick = rng.nextInt(0, 2)
      return generateFracSequence(
        pick === 0 ? 'frac_step' : pick === 1 ? 'frac_numden_pair' : 'frac_mix',
        diff, askMode, rng
      )
    }
    default:
      return assertNever(typeKey as never, 'generateFracSequence')
  }

  // Build frac question
  const useNext = askMode === 'next' ? true : askMode === 'missing' ? false : rng.nextInt(0, 1) === 0
  let questionText: string
  let answer: number

  if (useNext) {
    const a = seq[seq.length - 1]; const b = seq[seq.length - 2]
    answer = Math.round((a + (a - b)) * 1e6) / 1e6
    assertFiniteNumber(answer, 'generateFracSequence/nextAnswer')
    questionText = 'Welke waarde komt als volgende?\n\nReeks: ' + seq.map(prettyDouble).join(', ') + ', ...'
  } else {
    const hole = rng.nextInt(1, Math.max(2, seq.length - 2))
    answer = seq[hole]
    assertFiniteNumber(answer, 'generateFracSequence/missingAnswer')
    const shown = seq.map((x, i) => i === hole ? '?' : prettyDouble(x))
    questionText = 'Welke waarde ontbreekt?\n\nReeks: ' + shown.join(', ')
  }

  // Choices
  const seen = new Set<string>([prettyDouble(answer)])
  const choiceVals: number[] = [answer]
  const addD = (v: number) => {
    const s = prettyDouble(v)
    if (!seen.has(s)) { seen.add(s); choiceVals.push(v) }
  }

  if (seq.length >= 3) {
    const d = seq[seq.length - 1] - seq[seq.length - 2]
    addD(answer + d); addD(answer - d)
  }

  let guard = 0
  while (choiceVals.length < 4 && guard++ < 80) {
    let wiggle = rng.nextInt(-5, 5) * 0.5
    if (Math.abs(wiggle) < 0.25) wiggle = 0.5
    addD(Math.round((answer + wiggle) * 1e6) / 1e6)
  }

  let list = shuffle(choiceVals, rng).slice(0, 4)
  const ansStr = prettyDouble(answer)
  if (!list.map(prettyDouble).includes(ansStr)) { list[0] = answer; list = shuffle(list, rng) }

  return {
    questionText,
    correctAnswer: ansStr,
    options: list.map(prettyDouble),
    explanation: [uitleg, herken, voorbeeld].filter(Boolean).join(' | '),
    quizMode: typeKey,
  }
}

// ──── Integer sequence generators ───────────────────────────────────────────

function genArithmetic(diff: SeqDifficulty, rng: RngLike): IntSeq {
  const r = chooseDifficultyRanges(diff)
  const len = rng.nextInt(r.minLen, r.maxLen)
  const start = rng.nextInt(r.minStart, r.maxStart)
  const step = rng.nextInt(r.minStep, r.maxStep)
  const seq = Array.from({ length: len }, (_, i) => start + i * step)
  return { seq, uitleg: `Reeks met vast verschil (d = ${step}).`, herken: 'Controleer opeenvolgende verschillen: constant.', voorbeeld: `${start}, ${start + step}, ${start + 2 * step}, \u2026` }
}

function genGeometric(diff: SeqDifficulty, rng: RngLike): IntSeq {
  const r = chooseDifficultyRanges(diff)
  const len = rng.nextInt(r.minLen, r.maxLen)
  const start = rng.nextInt(1, 6)
  const ratio = rng.nextInt(2, 4)
  const seq: number[] = []
  let v = start
  for (let i = 0; i < len; i++) { seq.push(v); v *= ratio }
  return { seq, uitleg: `Meetkundige reeks (ratio = ${ratio}).`, herken: 'Delen opeenvolgende termen door elkaar \u21d2 constant.', voorbeeld: `${start}, ${start * ratio}, ${start * ratio * ratio}, \u2026` }
}

function genIncreasingDiffs(diff: SeqDifficulty, rng: RngLike): IntSeq {
  const r = chooseDifficultyRanges(diff)
  const len = rng.nextInt(r.minLen, r.maxLen)
  const start = rng.nextInt(r.minStart, r.maxStart)
  const d0 = rng.nextInt(1, 4)
  const seq: number[] = [start]
  let d = d0
  for (let i = 1; i < len; i++) { seq.push(seq[seq.length - 1] + d); d += 2 }
  return { seq, uitleg: 'Verschillen nemen toe met +2: +1, +3, +5, +7, \u2026', herken: 'Verschillen vormen zelf een rij met stap +2.', voorbeeld: '\u2026, -1, +1, +3, +5, +7, +9, \u2026' }
}

function genAltAddSub(diff: SeqDifficulty, rng: RngLike): IntSeq {
  const r = chooseDifficultyRanges(diff)
  const len = rng.nextInt(r.minLen, r.maxLen)
  const start = rng.nextInt(1, 15)
  const a = rng.nextInt(1, 9)
  const b = rng.nextInt(1, 9)
  const seq: number[] = [start]
  let add = true
  for (let i = 1; i < len; i++) { seq.push(seq[seq.length - 1] + (add ? a : -b)); add = !add }
  return { seq, uitleg: `Afwisselend +${a}, \u2212${b}.`, herken: 'Kijk naar 2-stapsverschillen.', voorbeeld: `${start}, ${start + a}, ${start + a - b}, ${start + a - b + a}, \u2026` }
}

function genAltDoubling(diff: SeqDifficulty, rng: RngLike): IntSeq {
  const r = chooseDifficultyRanges(diff)
  const len = rng.nextInt(r.minLen, r.maxLen)
  const start = rng.nextInt(1, 9)
  const addV = rng.nextInt(1, 5)
  const seq: number[] = [start]
  let dbl = true
  for (let i = 1; i < len; i++) {
    const prev = seq[seq.length - 1]
    seq.push(dbl ? prev * 2 : prev + addV)
    dbl = !dbl
  }
  return { seq, uitleg: 'Afwisselend \u00d72 en +c.', herken: 'Kijk naar om-en-om operatie.', voorbeeld: `${start}, ${start * 2}, ${start * 2 + addV}, ${(start * 2 + addV) * 2}, \u2026` }
}

function genInterleavedTwoAPs(diff: SeqDifficulty, rng: RngLike): IntSeq {
  const r = chooseDifficultyRanges(diff)
  const len = rng.nextInt(r.minLen, r.maxLen)
  const a0 = rng.nextInt(0, 8), b0 = rng.nextInt(2, 10)
  const da = rng.nextInt(1, 5), db = rng.nextInt(2, 6)
  const seq = Array.from({ length: len }, (_, i) =>
    i % 2 === 0 ? a0 + Math.floor(i / 2) * da : b0 + Math.floor(i / 2) * db
  )
  return { seq, uitleg: 'Twee aparte reeksen door elkaar (even/oneven posities).', herken: 'Bekijk even en oneven indexen apart.', voorbeeld: `${a0}, ${b0}, ${a0 + da}, ${b0 + db}, ${a0 + 2 * da}, ${b0 + 2 * db}, \u2026` }
}

function genInterleavedMixedPoly(diff: SeqDifficulty, rng: RngLike): IntSeq {
  const r = chooseDifficultyRanges(diff)
  const len = rng.nextInt(r.minLen, r.maxLen)
  const a0 = rng.nextInt(0, 6)
  const seq = Array.from({ length: len }, (_, i) =>
    i % 2 === 0 ? a0 + Math.floor(i / 2) * 3 : Math.round(Math.pow(i, 2)) - 1
  )
  return { seq, uitleg: 'Even index: lineair; oneven index: kwadratisch-achtig.', herken: 'Splits de posities in twee subreeksen.', voorbeeld: '0e: +3; 1e: ~i\u00b2\u22121.' }
}

function genFibonacciLike(diff: SeqDifficulty, rng: RngLike): IntSeq {
  const r = chooseDifficultyRanges(diff)
  const len = rng.nextInt(r.minLen, r.maxLen)
  const a = rng.nextInt(1, 7), b = rng.nextInt(1, 7)
  const seq: number[] = [a, b]
  for (let i = 2; i < len; i++) seq.push(seq[i - 1] + seq[i - 2])
  return { seq, uitleg: 'Tel de twee vorige termen op.', herken: 'a(n)=a(n\u22121)+a(n\u22122).', voorbeeld: `${a}, ${b}, ${a + b}, ${a + 2 * b}, \u2026` }
}

function genPrimes(diff: SeqDifficulty, rng: RngLike): IntSeq {
  const r = chooseDifficultyRanges(diff)
  const len = rng.nextInt(r.minLen, r.maxLen)
  const seq: number[] = []
  let n = 2
  while (seq.length < len) { if (isPrime(n)) seq.push(n); n++ }
  return { seq, uitleg: 'Priemgetallen in oplopende volgorde.', herken: 'Alleen deelbaar door 1 en zichzelf.', voorbeeld: '2, 3, 5, 7, 11, \u2026' }
}

function isPrime(x: number): boolean {
  if (x < 2) return false
  if (x % 2 === 0) return x === 2
  const r = Math.sqrt(x)
  for (let i = 3; i <= r; i += 2) if (x % i === 0) return false
  return true
}

function genPolygonal(diff: SeqDifficulty, rng: RngLike): IntSeq {
  const r = chooseDifficultyRanges(diff)
  const len = rng.nextInt(r.minLen, r.maxLen)
  const k = rng.nextInt(3, 7)
  const seq = Array.from({ length: len }, (_, i) => {
    const n = i + 1
    return Math.floor(((k - 2) * n * n - (k - 4) * n) / 2)
  })
  return { seq, uitleg: `${k}-gon getallen.`, herken: 'Kwadratisch in n.', voorbeeld: 'Driehoekige (k=3): 1, 3, 6, 10, \u2026' }
}

function genQuadratic(diff: SeqDifficulty, rng: RngLike): IntSeq {
  const r = chooseDifficultyRanges(diff)
  const len = rng.nextInt(r.minLen, r.maxLen)
  const a = rng.nextInt(1, 3), b = rng.nextInt(0, 4), c = rng.nextInt(-3, 5)
  const seq = Array.from({ length: len }, (_, n) => a * n * n + b * n + c)
  return { seq, uitleg: 'Kwadratische formule in n.', herken: 'Verschillen nemen lineair toe.', voorbeeld: 'a\u00b7n\u00b2 + b\u00b7n + c.' }
}

function genRepeatingDiff(diff: SeqDifficulty, rng: RngLike): IntSeq {
  const r = chooseDifficultyRanges(diff)
  const len = rng.nextInt(r.minLen, r.maxLen)
  const start = rng.nextInt(0, 6)
  const pattern = [rng.nextInt(1, 5), rng.nextInt(1, 6), rng.nextInt(1, 7)]
  const seq: number[] = [start]
  for (let i = 1; i < len; i++) seq.push(seq[seq.length - 1] + pattern[(i - 1) % pattern.length])
  return { seq, uitleg: 'Terugkerend verschilpatroon.', herken: 'Differences herhalen cyclisch.', voorbeeld: `+${pattern[0]}, +${pattern[1]}, +${pattern[2]}, +${pattern[0]}, \u2026` }
}

function genPowerSteps(diff: SeqDifficulty, rng: RngLike): IntSeq {
  const r = chooseDifficultyRanges(diff)
  const len = rng.nextInt(r.minLen, r.maxLen)
  const p = rng.nextInt(2, 4)
  const start = rng.nextInt(1, 5)
  const seq = Array.from({ length: len }, (_, n) => Math.round(Math.pow(n + 1, p)) + start)
  return { seq, uitleg: `Verschuiving van n^${p}.`, herken: `Groeisnelheid ~n^${p}.`, voorbeeld: '1^p+c, 2^p+c, 3^p+c, \u2026' }
}

function genDigitProduct(diff: SeqDifficulty, rng: RngLike): IntSeq {
  const r = chooseDifficultyRanges(diff)
  const len = rng.nextInt(r.minLen, r.maxLen)
  const start = rng.nextInt(10, 99)
  const seq: number[] = [start]
  for (let i = 1; i < len; i++) {
    const v = seq[seq.length - 1]
    let prod = 1
    for (const ch of String(v)) prod *= Number(ch)
    seq.push(v + prod)
  }
  return { seq, uitleg: 'Tel product van cijfers bij de term op.', herken: 'a(n+1)=a(n)+\u220fdigs(a(n)).', voorbeeld: 'Bijv. 23 \u2192 23 + (2\u00d73) = 29 \u2192 \u2026' }
}

function genPolyK(diff: SeqDifficulty, rng: RngLike): IntSeq {
  const r = chooseDifficultyRanges(diff)
  const len = rng.nextInt(r.minLen, r.maxLen)
  const deg = rng.nextInt(1, 3)
  const coef = Array.from({ length: deg + 1 }, () => rng.nextInt(-3, 6))

  const evalPoly = (n: number) => {
    let acc = 0; let p = 1
    for (let k = 0; k <= deg; k++) { acc += coef[k] * p; p *= n }
    return acc
  }

  const seq = Array.from({ length: len }, (_, n) => evalPoly(n))
  return { seq, uitleg: `Polynoomgraad ${deg}.`, herken: 'Verschillen hebben orde deg.', voorbeeld: 'Constante 1e/2e/3e verschillen.' }
}
