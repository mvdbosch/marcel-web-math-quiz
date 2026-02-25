import { describe, it, expect } from 'vitest'
import { generateMentalQuestion } from '../src/engine/mentalMath'
import { generateSquaresQuestion } from '../src/engine/squares'
import { generateFractionsQuestion } from '../src/engine/fractions'
import { generateSequenceQuestion } from '../src/engine/sequences'
import { MentalType, ProblemType, SEQ_TYPE_KEYS, SquaresMode } from '../src/types'

describe('parity and range checks', () => {
  it('mental multiply/divide ranges match configured difficulty windows', () => {
    for (let seed = 0; seed < 200; seed++) {
      const easyMul = generateMentalQuestion('easy', MentalType.Multiply, seed)
      const mediumMul = generateMentalQuestion('medium', MentalType.Multiply, seed)
      const hardMul = generateMentalQuestion('hard', MentalType.Multiply, seed)

      const [ea, eb] = parseBinaryInts(easyMul.questionText)
      const [ma, mb] = parseBinaryInts(mediumMul.questionText)
      const [ha, hb] = parseBinaryInts(hardMul.questionText)
      expect(inRange(ea, 2, 12) && inRange(eb, 2, 12)).toBe(true)
      expect(inRange(ma, 6, 19) && inRange(mb, 6, 19)).toBe(true)
      expect(inRange(ha, 12, 25) && inRange(hb, 12, 25)).toBe(true)

      const easyDiv = generateMentalQuestion('easy', MentalType.Divide, seed)
      const mediumDiv = generateMentalQuestion('medium', MentalType.Divide, seed)
      const hardDiv = generateMentalQuestion('hard', MentalType.Divide, seed)
      const [easyA, easyB] = parseBinaryInts(easyDiv.questionText)
      const [mediumA, mediumB] = parseBinaryInts(mediumDiv.questionText)
      const [hardA, hardB] = parseBinaryInts(hardDiv.questionText)
      const easyQ = Number(easyDiv.correctAnswer)
      const mediumQ = Number(mediumDiv.correctAnswer)
      const hardQ = Number(hardDiv.correctAnswer)

      expect(inRange(easyB, 2, 12) && inRange(easyQ, 2, 20) && easyA === easyB * easyQ).toBe(true)
      expect(inRange(mediumB, 6, 19) && inRange(mediumQ, 2, 20) && mediumA === mediumB * mediumQ).toBe(true)
      expect(inRange(hardB, 12, 25) && inRange(hardQ, 2, 40) && hardA === hardB * hardQ).toBe(true)
    }
  })

  it('mental hard power/root branch probabilities are stable', () => {
    let cubes = 0
    let cubeRoots = 0
    const samples = 400
    for (let seed = 0; seed < samples; seed++) {
      const pow = generateMentalQuestion('hard', MentalType.Power, seed)
      if (pow.questionText.includes('^3')) cubes++
      const root = generateMentalQuestion('hard', MentalType.Root, seed)
      if (root.questionText.includes('∛')) cubeRoots++
    }

    const cubeRate = cubes / samples
    const cubeRootRate = cubeRoots / samples
    expect(cubeRate).toBeGreaterThan(0.2)
    expect(cubeRate).toBeLessThan(0.4)
    expect(cubeRootRate).toBeGreaterThan(0.15)
    expect(cubeRootRate).toBeLessThan(0.35)
  })

  it('squares mode options derive from expected distractor families', () => {
    for (let seed = 0; seed < 80; seed++) {
      const q = generateSquaresQuestion({ mode: SquaresMode.Squares, minBase: 2, maxBase: 30, seed })
      const n = Number(q.questionText.replace('² = ?', ''))
      const n2 = n * n
      const canonical = new Set<number>([
        (n - 1) * (n - 1),
        (n + 1) * (n + 1),
        n2 - (2 * n - 1),
        n2 + (2 * n + 1),
      ])

      for (const opt of q.options) {
        const v = Number(opt)
        if (v === n2) continue
        const isFallbackWiggle = Math.abs(v - n2) <= 4
        expect(canonical.has(v) || isFallbackWiggle).toBe(true)
      }
    }
  })

  it('fractions percentage generators use the expected percent list and formatting', () => {
    const expected = new Set([5, 10, 12, 15, 20, 25, 30, 33, 40, 50, 60, 66, 75, 80, 90])
    const seen = new Set<number>()

    for (let seed = 0; seed < 500; seed++) {
      const q = generateFractionsQuestion(ProblemType.PercentageOfNumber, seed)
      const p = Number(q.questionText.split('%')[0])
      seen.add(p)
      expect(expected.has(p)).toBe(true)
      expect(q.options).toHaveLength(4)
      expect(new Set(q.options).size).toBe(4)
    }
    expect(seen).toEqual(expected)

    for (let seed = 0; seed < 120; seed++) {
      const q1 = generateFractionsQuestion(ProblemType.Percentage_FindPercent, seed)
      const q2 = generateFractionsQuestion(ProblemType.Percentage_WhatPercent, seed)
      expect(q1.correctAnswer).toMatch(/^-?\d+(,\d+)? %$/)
      expect(q2.correctAnswer).toMatch(/^-?\d+(,\d+)? %$/)
    }
  })

  it('ratio and arithmetic expression answers are mathematically correct', () => {
    for (let seed = 0; seed < 200; seed++) {
      const ratio = generateFractionsQuestion(ProblemType.Ratio_CrossSolve, seed)
      const nums = ratio.questionText.match(/-?\d+/g)?.map(Number)
      expect(nums).not.toBeUndefined()
      const [a, b] = nums as number[]
      expect(Number(ratio.correctAnswer)).toBe(Math.sqrt(a * b))

      const expr = generateFractionsQuestion(ProblemType.Arithmetic_Expression, seed)
      const [A, B, C, D] = expr.questionText.match(/-?\d+/g)!.map(Number)
      const isPlus = expr.questionText.includes(' + ')
      const expected = isPlus ? A + B * (C - D) : A - B * (C - D)
      expect(Number(expr.correctAnswer)).toBe(expected)
    }
  })

  it('sequence key order is exact and next-term logic uses last-diff extrapolation', () => {
    expect(SEQ_TYPE_KEYS).toEqual([
      'arithmetic',
      'geometric',
      'increasing_diffs',
      'alt_add_sub',
      'alt_doubling',
      'interleaved_two_aps',
      'interleaved_mixed_poly',
      'fibonacci_like',
      'primes',
      'polygonal',
      'quadratic',
      'repeating_diff',
      'power_steps',
      'digit_product',
      'poly_k',
      'frac_step',
      'frac_numden_pair',
      'frac_mix',
      'frac_combi',
    ])

    for (const key of SEQ_TYPE_KEYS) {
      const q = generateSequenceQuestion(key, 'medium', 'next', 42)
      const terms = parseSequenceTerms(q.questionText)
      expect(terms.length).toBeGreaterThanOrEqual(6)

      const last = terms[terms.length - 1]
      const prev = terms[terms.length - 2]
      const expected = last + (last - prev)
      const actual = parsePrettyNumber(q.correctAnswer)
      expect(Math.abs(actual - expected)).toBeLessThan(1e-6)
    }
  })
})

function parseBinaryInts(text: string): [number, number] {
  const nums = text.match(/-?\d+/g)?.map(Number) ?? []
  return [nums[0], nums[1]]
}

function inRange(v: number, lo: number, hi: number): boolean {
  return Number.isFinite(v) && v >= lo && v <= hi
}

function parseSequenceTerms(text: string): number[] {
  const idx = text.indexOf('Reeks:')
  const raw = idx >= 0 ? text.slice(idx + 'Reeks:'.length).trim() : text
  const clean = raw.replace(/,\s*\.\.\.\s*$/, '')
  return clean.split(',').map(s => s.trim()).filter(Boolean).map(parsePrettyNumber)
}

function parsePrettyNumber(s: string): number {
  if (s.includes('/')) {
    const [a, b] = s.split('/').map(part => Number(part.replace(',', '.')))
    return a / b
  }
  return Number(s.replace(',', '.'))
}
