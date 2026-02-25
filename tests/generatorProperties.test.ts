import { describe, expect, it } from 'vitest'
import { MentalType, ProblemType, SEQ_TYPE_KEYS, SquaresMode } from '../src/types'
import { generateMentalQuestion } from '../src/engine/mentalMath'
import { generateFractionsQuestion } from '../src/engine/fractions'
import { generateSequenceQuestion } from '../src/engine/sequences'
import { generateSquaresQuestion } from '../src/engine/squares'
import { normaliseAnswer } from '../src/engine/utils'

const DIFFICULTIES = ['easy', 'medium', 'hard', 'ultra'] as const

describe('generator properties', () => {
  it('all generated questions have 4 unique options', () => {
    const seenQuestions = []

    for (const diff of DIFFICULTIES) {
      for (const type of Object.values(MentalType)) {
        for (let seed = 1; seed <= 15; seed++) {
          seenQuestions.push(generateMentalQuestion(diff, type, seed))
        }
      }
    }

    for (const diff of DIFFICULTIES) {
      for (const type of Object.values(ProblemType)) {
        for (let seed = 1; seed <= 15; seed++) {
          seenQuestions.push(generateFractionsQuestion(type, seed, undefined, diff))
        }
      }
    }

    for (const diff of DIFFICULTIES) {
      for (const type of SEQ_TYPE_KEYS) {
        for (let seed = 1; seed <= 10; seed++) {
          seenQuestions.push(generateSequenceQuestion(type, diff, 'both', seed))
        }
      }
    }

    for (const diff of DIFFICULTIES) {
      for (const mode of [SquaresMode.Roots, SquaresMode.Squares, SquaresMode.Mix]) {
        for (let seed = 1; seed <= 15; seed++) {
          seenQuestions.push(generateSquaresQuestion({
            mode,
            minBase: 1,
            maxBase: 30,
            difficulty: diff,
            seed,
          }))
        }
      }
    }

    for (const q of seenQuestions) {
      expect(q.options).toHaveLength(4)
      const unique = new Set(q.options.map(normaliseAnswer))
      expect(unique.size).toBe(4)
      expect(unique.has(normaliseAnswer(q.correctAnswer))).toBe(true)
    }
  })

  it('mental multiply always yields integer products', () => {
    for (const diff of DIFFICULTIES) {
      for (let seed = 1; seed <= 100; seed++) {
        const q = generateMentalQuestion(diff, MentalType.Multiply, seed)
        const m = q.questionText.match(/(-?\d+)\s*×\s*(-?\d+)\s*=\s*\?/)
        expect(m).not.toBeNull()
        const a = Number(m![1])
        const b = Number(m![2])
        const answer = Number(q.correctAnswer)
        expect(Number.isInteger(answer)).toBe(true)
        expect(answer).toBe(a * b)
      }
    }
  })

  it('mental divide always yields integer quotients', () => {
    for (const diff of DIFFICULTIES) {
      for (let seed = 1; seed <= 100; seed++) {
        const q = generateMentalQuestion(diff, MentalType.Divide, seed)
        const m = q.questionText.match(/(-?\d+)\s*÷\s*(-?\d+)\s*=\s*\?/)
        expect(m).not.toBeNull()
        const a = Number(m![1])
        const b = Number(m![2])
        const answer = Number(q.correctAnswer)
        expect(Number.isInteger(answer)).toBe(true)
        expect(a % b).toBe(0)
        expect(answer).toBe(a / b)
      }
    }
  })

  it('percentage outputs stay in valid bounds for percent-answer question types', () => {
    for (const diff of DIFFICULTIES) {
      for (let seed = 1; seed <= 150; seed++) {
        const q1 = generateFractionsQuestion(ProblemType.Percentage_FindPercent, seed, undefined, diff)
        const q2 = generateFractionsQuestion(ProblemType.Percentage_WhatPercent, seed, undefined, diff)

        const p1 = parsePercent(q1.correctAnswer)
        const p2 = parsePercent(q2.correctAnswer)

        expect(p1).toBeGreaterThanOrEqual(0)
        expect(p1).toBeLessThanOrEqual(100)
        expect(p2).toBeGreaterThanOrEqual(0)
        expect(p2).toBeLessThanOrEqual(100)
      }
    }
  })

  it('sequence next-mode answer follows last-difference rule', () => {
    for (const diff of DIFFICULTIES) {
      for (const type of SEQ_TYPE_KEYS) {
        if (type.startsWith('frac_')) continue
        for (let seed = 1; seed <= 40; seed++) {
          const q = generateSequenceQuestion(type, diff, 'next', seed)
          const values = extractSequenceValues(q.questionText)
          expect(values.length).toBeGreaterThanOrEqual(2)

          const prev = values[values.length - 2]
          const last = values[values.length - 1]
          const expected = last + (last - prev)
          const actual = parseLooseNumber(q.correctAnswer)
          expect(Math.abs(actual - expected)).toBeLessThan(1e-3)
        }
      }
    }
  })
})

function parsePercent(value: string): number {
  return Number(value.replace('%', '').trim().replace(',', '.'))
}

function extractSequenceValues(questionText: string): number[] {
  const marker = questionText.includes('Reeks:') ? 'Reeks:' : 'Sequence:'
  const idx = questionText.indexOf(marker)
  if (idx < 0) return []
  const tail = questionText.slice(idx + marker.length)
    .replace('...', '')
    .trim()
  return tail
    .split(',')
    .map(x => x.trim())
    .filter(Boolean)
    .map(parseLooseNumber)
}

function parseLooseNumber(token: string): number {
  if (token.includes('/')) {
    const [aRaw, bRaw] = token.split('/')
    const a = Number(aRaw.replace(',', '.'))
    const b = Number(bRaw.replace(',', '.'))
    return a / b
  }
  return Number(token.replace(',', '.'))
}
