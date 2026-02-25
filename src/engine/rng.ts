/**
 * Seeded pseudo-random number generator using Mulberry32.
 */
import { assertFiniteNumber, assertIntRange, assertInteger, invariant } from '../domain/invariant'

export interface RngLike {
  next(): number
  nextInt(lo: number, hi: number): number
}

export class SeededRng {
  private _s: number

  constructor(seed: number) {
    assertInteger(seed, 'SeededRng/seed')
    // Ensure positive 32-bit seed
    this._s = seed >>> 0
    if (this._s === 0) this._s = 1
  }

  /** Returns a float in [0, 1) */
  next(): number {
    let t = (this._s += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    const v = ((t ^ (t >>> 14)) >>> 0) / 4294967296
    assertFiniteNumber(v, 'SeededRng/next')
    invariant(v >= 0 && v < 1, `SeededRng/next: expected [0,1), got ${v}`)
    return v
  }

  /** Returns integer in [lo, hi] inclusive */
  nextInt(lo: number, hi: number): number {
    assertIntRange(lo, hi, 'SeededRng/nextInt')
    const v = lo + Math.floor(this.next() * (hi - lo + 1))
    invariant(v >= lo && v <= hi, `SeededRng/nextInt: generated ${v} outside ${lo}..${hi}`)
    return v
  }

  /** Returns float in [0, 1) using a system-derived seed */
  static unseeded(): SeededRng {
    return new SeededRng(nextSystemSeed())
  }
}

/**
 * Creates a SeededRng from an optional seed.
 * If seed is null, creates a random one.
 */
export function makeRng(seed: number | null, offset = 0): SeededRng {
  assertInteger(offset, 'makeRng/offset')
  if (seed === null) return SeededRng.unseeded()
  assertInteger(seed, 'makeRng/seed')
  return new SeededRng((seed + offset) >>> 0)
}

let fallbackCounter = 0

function nextSystemSeed(): number {
  const cryptoObj = globalThis.crypto
  if (cryptoObj?.getRandomValues) {
    const buf = new Uint32Array(1)
    cryptoObj.getRandomValues(buf)
    return (buf[0] >>> 0) || 1
  }

  // Fallback for environments without crypto. Avoids Math.random().
  fallbackCounter = (fallbackCounter + 1) >>> 0
  const t = Date.now() >>> 0
  return (t ^ (fallbackCounter * 0x9e3779b9)) >>> 0 || 1
}
