import type { QuizSession } from '../types'
import { MIXED_GROUP_KEYS } from '../types'

export function isValidSession(session: QuizSession): boolean {
  const hasFiniteQuestionCount =
    session.totalQuestions === null ||
    (Number.isInteger(session.totalQuestions) && session.totalQuestions > 0)

  if (!hasFiniteQuestionCount) return false
  if (!Number.isInteger(session.timerMinutes) || session.timerMinutes <= 0) return false

  const minBase = session.squaresMinBase ?? 0
  const maxBase = session.squaresMaxBase ?? 0
  const hasValidRange =
    Number.isInteger(session.squaresMinBase) &&
    Number.isInteger(session.squaresMaxBase) &&
    minBase >= 1 &&
    maxBase >= minBase

  switch (session.mode) {
    case 'fractions':
      return Array.isArray(session.mathTypes) && session.mathTypes.length > 0
    case 'sequence':
      return Array.isArray(session.seqTypes) && session.seqTypes.length > 0 &&
        !!(session.seqDifficulty || session.difficulty) && !!session.seqAskMode
    case 'basic':
      return Array.isArray(session.mentalTypes) && session.mentalTypes.length > 0 &&
        !!(session.mentalDifficulty || session.difficulty)
    case 'advanced': {
      const hasMental = Array.isArray(session.mentalTypes) && session.mentalTypes.length > 0
      const hasSquares = session.squaresMode !== undefined
      if (!hasMental && !hasSquares) return false
      if (hasSquares && !hasValidRange) return false
      return !!(session.mentalDifficulty || session.difficulty)
    }
    case 'mixed': {
      const groups = Array.isArray(session.mixedGroups) && session.mixedGroups.length > 0
        ? session.mixedGroups
        : MIXED_GROUP_KEYS
      const hasSquares = groups.includes('squares')
      if (hasSquares && !hasValidRange) return false
      return !!(session.seqDifficulty || session.mentalDifficulty || session.difficulty)
    }
    default:
      return false
  }
}
