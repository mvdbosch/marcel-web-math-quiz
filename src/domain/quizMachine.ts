import type { GeneratedQuestion, FeedbackMode } from '../types'
import { answersMatch } from '../engine/utils'
import { invariant } from './invariant'

export type QuizState =
  | { status: 'idle' }
  | RunningQuizState
  | FinishedQuizState

export interface RunningQuizState {
  status: 'running'
  qIndex: number
  score: number
  totalMs: number
  answeredCount: number
  phase: RunningPhase
}

export interface FinishedQuizState {
  status: 'finished'
  score: number
  totalMs: number
  answeredCount: number
}

export type RunningPhase =
  | { type: 'question'; question: GeneratedQuestion }
  | { type: 'feedback'; question: GeneratedQuestion; selectedIdx: number; wasCorrect: boolean }

export interface AnswerEvent {
  selectedIdx: number
  elapsedMs: number
}

export interface AdvanceEvent {
  totalQuestions: number | null
  nextQuestion?: GeneratedQuestion
}

export function startQuiz(question: GeneratedQuestion): RunningQuizState {
  return {
    status: 'running',
    qIndex: 0,
    score: 0,
    totalMs: 0,
    answeredCount: 0,
    phase: { type: 'question', question },
  }
}

export function answerCurrentQuestion(
  state: RunningQuizState,
  event: AnswerEvent
): RunningQuizState {
  invariant(state.phase.type === 'question', 'answerCurrentQuestion: expected question phase')
  invariant(event.elapsedMs >= 0, `answerCurrentQuestion: invalid elapsedMs ${event.elapsedMs}`)

  const options = state.phase.question.options
  invariant(
    event.selectedIdx >= 0 && event.selectedIdx < options.length,
    `answerCurrentQuestion: selectedIdx out of range ${event.selectedIdx}`
  )

  const selected = options[event.selectedIdx]
  const correct = answersMatch(selected, state.phase.question.correctAnswer)

  return {
    ...state,
    score: correct ? state.score + 1 : state.score,
    totalMs: state.totalMs + event.elapsedMs,
    answeredCount: state.answeredCount + 1,
    phase: {
      type: 'feedback',
      question: state.phase.question,
      selectedIdx: event.selectedIdx,
      wasCorrect: correct,
    },
  }
}

export function advanceAfterFeedback(
  state: RunningQuizState,
  event: AdvanceEvent
): RunningQuizState | FinishedQuizState {
  invariant(state.phase.type === 'feedback', 'advanceAfterFeedback: expected feedback phase')

  const nextIndex = state.qIndex + 1
  if (hasReachedQuestionLimit(nextIndex, event.totalQuestions)) {
    return {
      status: 'finished',
      score: state.score,
      totalMs: state.totalMs,
      answeredCount: state.answeredCount,
    }
  }

  invariant(!!event.nextQuestion, 'advanceAfterFeedback: nextQuestion is required')
  return {
    ...state,
    qIndex: nextIndex,
    phase: { type: 'question', question: event.nextQuestion },
  }
}

export function finishFromTimer(state: QuizState): QuizState {
  switch (state.status) {
    case 'idle':
      return state
    case 'finished':
      return state
    case 'running':
      return {
        status: 'finished',
        score: state.score,
        totalMs: state.totalMs,
        answeredCount: state.answeredCount,
      }
    default:
      return assertNever(state)
  }
}

export function shouldPauseForFeedback(
  feedbackMode: FeedbackMode,
  wasCorrect: boolean
): boolean {
  return feedbackMode === 'all' || (feedbackMode === 'wrong-only' && !wasCorrect)
}

export function hasReachedQuestionLimit(nextIndex: number, totalQuestions: number | null): boolean {
  return totalQuestions !== null && nextIndex >= totalQuestions
}

function assertNever(x: never): never {
  throw new Error(`quizMachine: unexpected state ${String(x)}`)
}
