export function invariant(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message)
}

export function assertFiniteNumber(value: number, context: string): void {
  invariant(Number.isFinite(value), `${context}: expected finite number, got ${String(value)}`)
}

export function assertInteger(value: number, context: string): void {
  invariant(Number.isInteger(value), `${context}: expected integer, got ${String(value)}`)
}

export function assertIntRange(lo: number, hi: number, context: string): void {
  assertInteger(lo, `${context}/lo`)
  assertInteger(hi, `${context}/hi`)
  invariant(lo <= hi, `${context}: expected lo <= hi, got ${lo}..${hi}`)
}

export function assertDifficultyKey(
  value: string,
  allowed: readonly string[],
  context: string
): void {
  invariant(allowed.includes(value), `${context}: unsupported difficulty "${value}"`)
}

export function assertOneOf<T extends string>(
  value: string,
  allowed: readonly T[],
  context: string
): asserts value is T {
  invariant(allowed.includes(value as T), `${context}: unsupported value "${value}"`)
}
