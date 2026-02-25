import { useState, useEffect, useRef, useCallback } from 'react'

export function useTimer(enabled: boolean, totalMinutes: number, onExpire: () => void) {
  const deadlineRef = useRef<number | null>(null)
  const rafRef = useRef<number | null>(null)
  const [remaining, setRemaining] = useState<number | null>(null)
  const expiredRef = useRef(false)

  const start = useCallback(() => {
    if (!enabled) { setRemaining(null); return }
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    expiredRef.current = false
    deadlineRef.current = Date.now() + totalMinutes * 60 * 1000
    setRemaining(totalMinutes * 60 * 1000)
  }, [enabled, totalMinutes])

  const stop = useCallback(() => {
    deadlineRef.current = null
    expiredRef.current = false
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    setRemaining(null)
  }, [])

  useEffect(() => {
    if (!enabled || deadlineRef.current === null) return

    const tick = () => {
      if (deadlineRef.current === null) return
      const rem = deadlineRef.current - Date.now()
      if (rem <= 0) {
        setRemaining(0)
        if (!expiredRef.current) { expiredRef.current = true; onExpire() }
        return
      }
      setRemaining(rem)
      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
    }
  }, [enabled, onExpire])

  const getRemaining = useCallback((): number | null => {
    if (!enabled || deadlineRef.current === null) return null
    return Math.max(0, deadlineRef.current - Date.now())
  }, [enabled])

  return { remaining, start, stop, getRemaining }
}

export function formatTime(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000))
  const m = Math.floor(totalSec / 60)
  const s = totalSec % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}
