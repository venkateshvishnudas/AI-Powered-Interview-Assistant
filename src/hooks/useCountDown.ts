import { useEffect, useRef, useState } from "react"

/**
 * Live countdown that triggers onTimeout ONCE per deadline.
 * Resets automatically when deadlineISO changes.
 */
export function useCountdown(deadlineISO?: string | null, onTimeout?: () => void) {
  const [remainingTime, setRemainingTime] = useState<number | null>(null)
  const firedForDeadline = useRef<string | null>(null)
  const intervalRef = useRef<number | null>(null)

  useEffect(() => {
    // Clear previous interval
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }

    if (!deadlineISO) {
      setRemainingTime(null)
      firedForDeadline.current = null
      return
    }

    // Reset “fired” flag for the new deadline
    firedForDeadline.current = null
    const deadlineMs = Date.parse(deadlineISO)

    const tick = () => {
      const now = Date.now()
      const secondsRemaining = Math.max(0, Math.ceil((deadlineMs - now) / 1000))
      setRemainingTime(secondsRemaining)

      // Fire exactly once for this deadline
      if (secondsRemaining <= 0 && firedForDeadline.current !== deadlineISO) {
        firedForDeadline.current = deadlineISO
        onTimeout?.()
      }
    }

    tick() // Immediate
    intervalRef.current = window.setInterval(tick, 1000)

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [deadlineISO, onTimeout])

  return remainingTime
}
