/**
 * Port of FractionsQuiz.cs → HfmVitQuestionGenerator
 * All question generation logic mirrored exactly.
 */
import { ProblemType } from '../types'
import type { GeneratedQuestion } from '../types'
import type { DifficultyLevel } from '../types'
import { makeRng } from './rng'
import type { RngLike } from './rng'
import { assertNever, assertQuestionInvariant, gcd, lcm, simplify, fmtDec, fmtPct, fractionToNiceDecimal, shuffle } from './utils'
import { assertDifficultyKey, assertFiniteNumber, invariant } from '../domain/invariant'

const PERCENT_LIST = [5, 10, 12, 15, 20, 25, 30, 33, 40, 50, 60, 66, 75, 80, 90]
const PERCENT_LIST_HARD = [5, 10, 12, 15, 20, 22, 25, 30, 33, 37, 40, 50, 60, 66, 75, 80, 90]
const PERCENT_LIST_ULTRA = [5, 7, 10, 11, 12, 13, 15, 17, 20, 22, 25, 30, 33, 37, 40, 45, 50, 55, 60, 66, 75, 80, 85, 90]
const DIFFICULTIES = ['easy', 'medium', 'hard', 'ultra'] as const

function byDifficulty<T>(
  difficulty: DifficultyLevel,
  easy: T,
  medium: T,
  hard: T,
  ultra: T
): T {
  switch (difficulty) {
    case 'easy': return easy
    case 'hard': return hard
    case 'ultra': return ultra
    default: return medium
  }
}

function getPercentPool(difficulty: DifficultyLevel): number[] {
  return byDifficulty(
    difficulty,
    [10, 20, 25, 50, 75],
    PERCENT_LIST,
    PERCENT_LIST_HARD,
    PERCENT_LIST_ULTRA
  )
}

// ──── Helper: build option list ───────────────────────────────────────────────

function buildOptionList(
  correctS: string,
  candidates: string[],
  count: number,
  rng: RngLike
): string[] {
  const norm = (s: string) => (s ?? '').trim().replace(/\s/g, '').replace(',', '.').toLowerCase()
  const seen = new Set<string>([norm(correctS)])
  const opts = new Set<string>([correctS])

  for (const c of candidates) {
    if (c == null || c === '') continue
    const k = norm(c)
    if (!seen.has(k)) { seen.add(k); opts.add(c) }
  }

  let guard = 0
  while (opts.size < count && guard++ < 50) {
    const d = rng.nextInt(5, 25) / 10   // 0.5..2.5
    const sign = rng.nextInt(0, 1) === 0 ? -1 : 1
    const cVal = parseFloat(correctS.replace(',', '.')) + sign * d
    if (!isNaN(cVal)) {
      const s = fmtDec(cVal)
      const k = norm(s)
      if (!seen.has(k)) { seen.add(k); opts.add(s) }
    }
  }

  let list = Array.from(opts)
  list = shuffle(list, rng)
  if (list.length > count) list = list.slice(0, count)
  if (!list.some(x => norm(x) === norm(correctS))) { list[0] = correctS; list = shuffle(list, rng) }
  return list
}

function buildPctOptionList(
  correctS: string,
  candidates: string[],
  count: number,
  rng: RngLike
): string[] {
  const norm = (s: string) => (s ?? '').trim().replace(/\s/g, '').replace(',', '.').toLowerCase()
  const seen = new Set<string>([norm(correctS)])
  const opts = new Set<string>([correctS])

  for (const c of candidates) {
    if (c == null || c === '') continue
    const k = norm(c)
    if (!seen.has(k)) { seen.add(k); opts.add(c) }
  }

  let guard = 0
  while (opts.size < count && guard++ < 50) {
    const d = rng.nextInt(5, 25) / 10
    const sign = rng.nextInt(0, 1) === 0 ? -1 : 1
    // parse correctS as "XX %" to number
    const correctNum = parseFloat(correctS.replace(' %', '').replace(',', '.'))
    const cVal = correctNum + sign * d
    const s = fmtPct(cVal) + ' %'
    const k = norm(s)
    if (!seen.has(k)) { seen.add(k); opts.add(s) }
  }

  let list = Array.from(opts)
  list = shuffle(list, rng)
  if (list.length > count) list = list.slice(0, count)
  if (!list.some(x => norm(x) === norm(correctS))) { list[0] = correctS; list = shuffle(list, rng) }
  return list
}

// ──── Generator function ──────────────────────────────────────────────────────

export function generateFractionsQuestion(
  type: ProblemType,
  seed: number | null,
  rng?: RngLike,
  difficulty: DifficultyLevel = 'medium'
): GeneratedQuestion {
  assertDifficultyKey(difficulty, DIFFICULTIES, 'generateFractionsQuestion/difficulty')
  const random = rng ?? makeRng(seed)
  invariant(!!random, 'generateFractionsQuestion: rng is required')
  const question = (() => {
  switch (type) {
    case ProblemType.PercentageOfNumber:      return genPercentageOfNumber(random, difficulty)
    case ProblemType.Percentage_FindPercent:  return genFindPercentGivenResult(random, difficulty)
    case ProblemType.Percentage_FindBase:     return genFindBaseGivenPercent(random, difficulty)
    case ProblemType.Percentage_WhatPercent:  return genWhatPercentOfNumber(random, difficulty)
    case ProblemType.Fraction_Multiply_ByInt: return genFractionTimesInteger(random, difficulty)
    case ProblemType.Fraction_Add_Int:        return genFractionPlusMinusInteger(random, difficulty)
    case ProblemType.Fraction_Multiply:       return genFractionTimesFraction(random, difficulty)
    case ProblemType.Fraction_Divide:         return genFractionDivideFraction(random, difficulty)
    case ProblemType.Fraction_Add:            return genFractionPlusFraction(random, difficulty)
    case ProblemType.Fraction_Subtract:       return genFractionMinusFraction(random, difficulty)
    case ProblemType.Ratio_CrossSolve:        return genRatioCrossSolve(random, difficulty)
    case ProblemType.Arithmetic_Expression:   return genArithmeticExpression(random, difficulty)
    default:                                  return assertNever(type, 'generateFractionsQuestion')
  }
  })()

  return assertQuestionInvariant(question, `fractions/${type}`)
}

// ──── Helpers ─────────────────────────────────────────────────────────────────

function randProperFraction(
  rng: RngLike,
  difficulty: DifficultyLevel,
  minDen = 3,
  maxDen = 12,
  allowNegative = false
): [number, number] {
  assertDifficultyKey(difficulty, DIFFICULTIES, 'randProperFraction/difficulty')
  const [dMin, dMax] = byDifficulty(
    difficulty,
    [Math.max(2, minDen - 1), Math.max(4, maxDen - 3)],
    [minDen, maxDen],
    [minDen + 1, maxDen + 4],
    [minDen + 2, maxDen + 8]
  )

  const d = rng.nextInt(dMin, dMax)
  let n = rng.nextInt(1, d - 1)
  if (allowNegative && rng.nextInt(0, 1) === 0) n = -n
  const den = Math.max(dMin, Math.min(dMax, d))
  const num = Math.max(-(den - 1), Math.min(den - 1, n))
  if (num === 0) return [1, den]
  if (Math.abs(num) >= den) return simplify(Math.sign(num) * (den - 1), den)
  return simplify(num, den)
}

// ──── 1) p% van N = ? ─────────────────────────────────────────────────────────
function genPercentageOfNumber(rng: RngLike, difficulty: DifficultyLevel): GeneratedQuestion {
  const pool = getPercentPool(difficulty)
  const p = pool[rng.nextInt(0, pool.length - 1)]
  const [minBase, maxBase] = byDifficulty(difficulty, [20, 200], [40, 400], [80, 700], [120, 1200])
  const baseN = rng.nextInt(minBase, maxBase)
  const correct = baseN * p / 100
  assertFiniteNumber(correct, 'genPercentageOfNumber/correct')
  const correctS = fmtDec(correct)

  const candidates = [
    fmtDec(correct + 1), fmtDec(correct - 1),
    fmtDec(baseN * (p + 5) / 100), fmtDec(baseN * (p - 5) / 100),
    fmtDec(baseN * (p + 10) / 100), fmtDec(baseN * (p - 10) / 100),
    p !== 0 ? fmtDec(baseN / p) : '',
  ]
  const opts = buildOptionList(correctS, candidates, 4, rng)

  return {
    questionText: `${p}% van ${baseN} = ?`,
    correctAnswer: correctS,
    options: opts,
    explanation: `${baseN} \u00d7 ${p}/100 = ${correctS}.`,
    quizMode: ProblemType.PercentageOfNumber,
  }
}

// ──── 2) ?% van N = M ─────────────────────────────────────────────────────────
function genFindPercentGivenResult(rng: RngLike, difficulty: DifficultyLevel): GeneratedQuestion {
  const [minBase, maxBase] = byDifficulty(difficulty, [20, 200], [40, 400], [80, 700], [120, 1200])
  const baseN = rng.nextInt(minBase, maxBase)
  const pool = getPercentPool(difficulty)
  const pTrue = pool[rng.nextInt(0, pool.length - 1)]
  const M = baseN * pTrue / 100
  const correct = 100 * M / baseN
  assertFiniteNumber(correct, 'genFindPercentGivenResult/correct')
  const correctS = fmtPct(correct) + ' %'

  const mkPct = (v: number) => fmtPct(v) + ' %'
  const candidates = [
    mkPct(correct + 1), mkPct(correct - 1),
    mkPct(correct + 5), mkPct(correct - 5),
    mkPct(correct + 10), mkPct(correct - 10),
  ]
  const opts = buildPctOptionList(correctS, candidates, 4, rng)

  return {
    questionText: `?% van ${baseN} = ${fmtDec(M)}`,
    correctAnswer: correctS,
    options: opts,
    explanation: `p = 100 \u00d7 ${fmtDec(M)}/${fmtDec(baseN)} = ${fmtPct(correct)} %.`,
    quizMode: ProblemType.Percentage_FindPercent,
  }
}

// ──── 3) p% van ? = M ─────────────────────────────────────────────────────────
function genFindBaseGivenPercent(rng: RngLike, difficulty: DifficultyLevel): GeneratedQuestion {
  const pool = getPercentPool(difficulty)
  const p = pool[rng.nextInt(0, pool.length - 1)]
  const [minBase, maxBase] = byDifficulty(difficulty, [20, 220], [40, 400], [90, 800], [150, 1500])
  const baseTrue = rng.nextInt(minBase, maxBase)
  const M = baseTrue * p / 100
  const correct = 100 * M / p
  assertFiniteNumber(correct, 'genFindBaseGivenPercent/correct')
  const correctS = fmtDec(correct)

  const candidates = [
    fmtDec(correct + 1), fmtDec(correct - 1),
    fmtDec(correct + 5), fmtDec(correct - 5),
    fmtDec(correct * 1.1), fmtDec(correct * 0.9),
  ]
  const opts = buildOptionList(correctS, candidates, 4, rng)

  return {
    questionText: `${p}% van ? = ${fmtDec(M)}`,
    correctAnswer: correctS,
    options: opts,
    explanation: `Geheel = ${fmtDec(M)} \u00f7 (${fmtPct(p)}%) = ${fmtDec(M)} \u00f7 (${p}/100) = ${correctS}.`,
    quizMode: ProblemType.Percentage_FindBase,
  }
}

// ──── 4) A is ?% van B ────────────────────────────────────────────────────────
function genWhatPercentOfNumber(rng: RngLike, difficulty: DifficultyLevel): GeneratedQuestion {
  const [minBase, maxBase] = byDifficulty(difficulty, [20, 200], [40, 400], [90, 800], [140, 1400])
  const B = rng.nextInt(minBase, maxBase)
  const numerators = byDifficulty(
    difficulty,
    [1, 2, 4, 5],
    [1, 2, 3, 4, 5, 6, 8, 9],
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 11],
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 13]
  )
  const k = numerators[rng.nextInt(0, numerators.length - 1)]
  const A = Math.max(1, Math.floor(B / k))
  const correct = 100 * A / B
  assertFiniteNumber(correct, 'genWhatPercentOfNumber/correct')
  const correctS = fmtPct(correct) + ' %'

  const jitter = () => (rng.nextInt(0, 1) === 0 ? -1 : 1) * (rng.nextInt(2, 5) / 100)
  const mkPct = (v: number) => fmtPct(v) + ' %'

  const candidates: string[] = [
    mkPct(correct + 1 + jitter()), mkPct(correct - 1 + jitter()),
    mkPct(correct + 5 + jitter()), mkPct(correct - 5 + jitter()),
  ]
  if (A + 1 <= B - 1) candidates.push(mkPct(100 * (A + 1) / B))
  if (A - 1 >= 1)     candidates.push(mkPct(100 * (A - 1) / B))
  if (B + 1 > 0)      candidates.push(mkPct(100 * A / (B + 1)))
  if (B - 1 > 0)      candidates.push(mkPct(100 * A / (B - 1)))
  candidates.push(mkPct(Math.round(correct)))
  candidates.push(mkPct(Math.round(correct * 10) / 10))

  let opts = buildPctOptionList(correctS, candidates, 4, rng)

  // enforce decimal variety (mirrors C# DecPart check)
  const decPart = (s: string) => {
    const i = s.indexOf(',')
    if (i < 0) return ''
    const j = s.indexOf(' ', i)
    return j < 0 ? s.slice(i + 1) : s.slice(i + 1, j)
  }
  const decSet = new Set(opts.map(decPart).filter(x => x.length > 0))
  if (decSet.size <= 1) {
    const norm = (s: string) => (s ?? '').trim().replace(/\s/g, '').replace(',', '.').toLowerCase()
    for (let i = 0; i < opts.length; i++) {
      if (norm(opts[i]) === norm(correctS)) continue
      const raw = opts[i].replace(' %', '')
      const val = parseFloat(raw.replace(',', '.'))
      if (!isNaN(val)) { opts[i] = mkPct(val + 0.13); break }
    }
  }

  return {
    questionText: `${fmtDec(A)} is ?% van ${fmtDec(B)}`,
    correctAnswer: correctS,
    options: opts,
    explanation: `p = 100 \u00d7 ${fmtDec(A)}/${fmtDec(B)} = ${fmtPct(correct)} %.`,
    quizMode: ProblemType.Percentage_WhatPercent,
  }
}

// ──── 5) Breuk × geheel ───────────────────────────────────────────────────────
function genFractionTimesInteger(rng: RngLike, difficulty: DifficultyLevel): GeneratedQuestion {
  const [num, den] = randProperFraction(rng, difficulty, 3, 12)
  const [nMin, nMax] = byDifficulty(difficulty, [2, 9], [2, 12], [3, 20], [4, 30])
  const n = rng.nextInt(nMin, nMax)
  const correctVal = (num * n) / den
  assertFiniteNumber(correctVal, 'genFractionTimesInteger/correctVal')
  const correctS = fractionToNiceDecimal(num * n, den)

  const candidates = [
    fmtDec(n / den * num),
    fmtDec(num / den + n),
    fmtDec(correctVal + 0.5),
    fmtDec(correctVal - 0.5),
  ]
  const opts = buildOptionList(correctS, candidates, 4, rng)

  return {
    questionText: `${num}/${den} \u00d7 ${n} = ?`,
    correctAnswer: correctS,
    options: opts,
    explanation: `${num}/${den} \u00d7 ${n} = ${num}\u00d7${n}/${den} = ${num * n}/${den} = ${fmtDec(correctVal)}.`,
    quizMode: ProblemType.Fraction_Multiply_ByInt,
  }
}

// ──── 6) Breuk ± geheel ───────────────────────────────────────────────────────
function genFractionPlusMinusInteger(rng: RngLike, difficulty: DifficultyLevel): GeneratedQuestion {
  const [num, den] = randProperFraction(rng, difficulty, 3, 9, true)
  const [wMin, wMax] = byDifficulty(difficulty, [1, 4], [1, 6], [2, 9], [3, 12])
  const whole = rng.nextInt(wMin, wMax) * (rng.nextInt(0, 1) === 0 ? 1 : -1)
  const add = rng.nextInt(0, 1) === 0
  const op = add ? '+' : '\u2212'
  const correctVal = add ? num / den + whole : num / den - whole
  assertFiniteNumber(correctVal, 'genFractionPlusMinusInteger/correctVal')
  const correctS = fmtDec(correctVal)

  const candidates = [
    fmtDec(num / den),
    fmtDec(whole),
    fmtDec(correctVal + 0.5),
    fmtDec(correctVal - 0.5),
  ]
  const opts = buildOptionList(correctS, candidates, 4, rng)

  const explanation = add
    ? `${num}/${den} + ${whole} = ${fmtDec(num / den)} + ${fmtDec(whole)} = ${correctS}.`
    : `${num}/${den} \u2212 ${whole} = ${fmtDec(num / den)} \u2212 ${fmtDec(whole)} = ${correctS}.`

  return {
    questionText: `${num}/${den} ${op} ${whole} = ?`,
    correctAnswer: correctS,
    options: opts,
    explanation,
    quizMode: ProblemType.Fraction_Add_Int,
  }
}

// ──── 7) Breuk × breuk ───────────────────────────────────────────────────────
function genFractionTimesFraction(rng: RngLike, difficulty: DifficultyLevel): GeneratedQuestion {
  const [a, b] = randProperFraction(rng, difficulty, 3, 12)
  const [c, d] = randProperFraction(rng, difficulty, 3, 12)
  const correctVal = (a * c) / (b * d)
  assertFiniteNumber(correctVal, 'genFractionTimesFraction/correctVal')
  const correctS = fractionToNiceDecimal(a * c, b * d)

  const candidates = [
    fmtDec(a / b + c / d),
    fmtDec(a * d / (b * c)),
    fmtDec(a / d),
    fmtDec(c / b),
  ]
  const opts = buildOptionList(correctS, candidates, 4, rng)

  return {
    questionText: `${a}/${b} \u00d7 ${c}/${d} = ?`,
    correctAnswer: correctS,
    options: opts,
    explanation: `${a}/${b} \u00d7 ${c}/${d} = ${a}\u00d7${c}/${b}\u00d7${d} = ${a * c}/${b * d} = ${correctS}.`,
    quizMode: ProblemType.Fraction_Multiply,
  }
}

// ──── 8) Breuk ÷ breuk ───────────────────────────────────────────────────────
function genFractionDivideFraction(rng: RngLike, difficulty: DifficultyLevel): GeneratedQuestion {
  const [a, b] = randProperFraction(rng, difficulty, 3, 12)
  const [c, d] = randProperFraction(rng, difficulty, 3, 12)
  const correctVal = (a * d) / (b * c)
  assertFiniteNumber(correctVal, 'genFractionDivideFraction/correctVal')
  const correctS = fractionToNiceDecimal(a * d, b * c)

  const candidates = [
    fmtDec((a * c) / (b * d)),
    fmtDec(a / b + c / d),
    fmtDec(a / c),
  ]
  const opts = buildOptionList(correctS, candidates, 4, rng)

  return {
    questionText: `${a}/${b} \u00f7 ${c}/${d} = ?`,
    correctAnswer: correctS,
    options: opts,
    explanation: `${a}/${b} \u00f7 ${c}/${d} = ${a}/${b} \u00d7 ${d}/${c} = ${a * d}/${b * c} = ${correctS}.`,
    quizMode: ProblemType.Fraction_Divide,
  }
}

// ──── 9) Breuk + breuk ───────────────────────────────────────────────────────
function genFractionPlusFraction(rng: RngLike, difficulty: DifficultyLevel): GeneratedQuestion {
  const [a, b] = randProperFraction(rng, difficulty, 3, 12, true)
  const [c, d] = randProperFraction(rng, difficulty, 3, 12, true)
  const l = lcm(b, d)
  const na = a * (l / b)
  const nc = c * (l / d)
  const sumNum = na + nc
  const correctVal = sumNum / l
  assertFiniteNumber(correctVal, 'genFractionPlusFraction/correctVal')
  const correctS = fractionToNiceDecimal(sumNum, l)

  const candidates = [
    fmtDec((a + c) / (b + d)),
    fmtDec(a / b + c / d + 0.5),
    fmtDec(a / b + c / d - 0.5),
  ]
  const opts = buildOptionList(correctS, candidates, 4, rng)

  return {
    questionText: `${a}/${b} + ${c}/${d} = ?`,
    correctAnswer: correctS,
    options: opts,
    explanation: `Gelijke noemer: LCM(${b},${d})=${l}. \u21d2 ${a}/${b}=${na}/${l}, ${c}/${d}=${nc}/${l}. Som: (${na}+${nc})/${l} = ${sumNum}/${l} = ${correctS}.`,
    quizMode: ProblemType.Fraction_Add,
  }
}

// ──── 10) Breuk − breuk ──────────────────────────────────────────────────────
function genFractionMinusFraction(rng: RngLike, difficulty: DifficultyLevel): GeneratedQuestion {
  const [a, b] = randProperFraction(rng, difficulty, 3, 12, true)
  const [c, d] = randProperFraction(rng, difficulty, 3, 12, true)
  const l = lcm(b, d)
  const na = a * (l / b)
  const nc = c * (l / d)
  const diffNum = na - nc
  const correctVal = diffNum / l
  assertFiniteNumber(correctVal, 'genFractionMinusFraction/correctVal')
  const correctS = fractionToNiceDecimal(diffNum, l)

  const candidates = [
    fmtDec((a - c) / (b - d === 0 ? 1 : b - d)),
    fmtDec(a / b - c / d + 0.5),
    fmtDec(a / b - c / d - 0.5),
  ]
  const opts = buildOptionList(correctS, candidates, 4, rng)

  return {
    questionText: `${a}/${b} \u2212 ${c}/${d} = ?`,
    correctAnswer: correctS,
    options: opts,
    explanation: `Gelijke noemer: LCM(${b},${d})=${l}. \u21d2 ${a}/${b}=${na}/${l}, ${c}/${d}=${nc}/${l}. Verschil: (${na}\u2212${nc})/${l} = ${diffNum}/${l} = ${correctS}.`,
    quizMode: ProblemType.Fraction_Subtract,
  }
}

// ──── 11) Verhouding ─────────────────────────────────────────────────────────
function genRatioCrossSolve(rng: RngLike, difficulty: DifficultyLevel): GeneratedQuestion {
  const [sMin, sMax] = byDifficulty(difficulty, [2, 10], [3, 15], [4, 20], [5, 30])
  const [kMin, kMax] = byDifficulty(difficulty, [2, 7], [2, 10], [3, 14], [4, 20])
  const s = rng.nextInt(sMin, sMax)
  const k = rng.nextInt(kMin, kMax)
  const a = s * s
  const b = k * k
  const x = s * k
  assertFiniteNumber(x, 'genRatioCrossSolve/x')
  const correctS = String(x)

  const opts = buildOptionList(correctS, [
    String(x + 1), String(Math.max(1, x - 1)),
    String(x + 2), String(Math.max(1, x - 2)),
  ], 4, rng)

  return {
    questionText: `Los op: ${a}/? = ?/${b}`,
    correctAnswer: correctS,
    options: opts,
    explanation: `a/x = x/b \u21d2 x\u00b2 = a\u00b7b \u21d2 x = \u221a(a\u00b7b) = \u221a(${a}\u00d7${b}) = ${x}.`,
    quizMode: ProblemType.Ratio_CrossSolve,
  }
}

// ──── 12) Rekenexpressie ─────────────────────────────────────────────────────
function genArithmeticExpression(rng: RngLike, difficulty: DifficultyLevel): GeneratedQuestion {
  const [aMin, aMax] = byDifficulty(difficulty, [-3, 3], [-5, 5], [-8, 8], [-12, 12])
  const [bMin, bMax] = byDifficulty(difficulty, [1, 4], [1, 5], [2, 7], [3, 9])
  const [cMin, cMax] = byDifficulty(difficulty, [1, 7], [1, 9], [2, 12], [3, 16])
  const [dMin, dMax] = byDifficulty(difficulty, [1, 7], [1, 9], [2, 12], [3, 16])

  const A = rng.nextInt(aMin, aMax)
  const B = rng.nextInt(bMin, bMax)
  const C = rng.nextInt(cMin, cMax)
  const D = rng.nextInt(dMin, dMax)
  const plus = rng.nextInt(0, 1) === 0
  const op = plus ? '+' : '\u2212'

  const inner = C - D
  const mult = B * inner
  const result = plus ? A + mult : A - mult
  assertFiniteNumber(result, 'genArithmeticExpression/result')
  const correctS = String(result)

  const wrong1 = plus ? A + B + inner : A - B + inner
  const wrong2 = plus ? A + B * (C + D) : A - B * (C + D)
  const wrong3 = plus ? A + B * C - D : A - B * C - D

  const opts = buildOptionList(correctS, [
    String(wrong1), String(wrong2), String(wrong3), String(result + rng.nextInt(-4, 4)),
  ], 4, rng)

  return {
    questionText: `${A} ${op} ${B} \u00d7 (${C} \u2212 ${D}) = ?`,
    correctAnswer: correctS,
    options: opts,
    explanation: `Eerst haakjes: (${C} \u2212 ${D}) = ${inner}. Dan vermenigvuldigen: ${B} \u00d7 ${inner} = ${mult}. Daarna ${A} ${op} ${mult} = ${result}.`,
    quizMode: ProblemType.Arithmetic_Expression,
  }
}
