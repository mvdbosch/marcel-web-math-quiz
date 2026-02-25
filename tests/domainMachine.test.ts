import { describe, expect, it } from 'vitest'
import {
  answerCurrentQuestion,
  advanceAfterFeedback,
  finishFromTimer,
  shouldPauseForFeedback,
  startQuiz,
  type RunningQuizState,
} from '../src/domain/quizMachine'
import type { GeneratedQuestion } from '../src/types'

function q(text: string, correctAnswer: string = '42'): GeneratedQuestion {
  return {
    questionText: text,
    correctAnswer,
    options: [correctAnswer, '1', '2', '3'],
    explanation: '',
    quizMode: 'test',
  }
}

describe('quizMachine', () => {
  it('starts in running/question state', () => {
    const state = startQuiz(q('Q1'))
    expect(state.status).toBe('running')
    expect(state.qIndex).toBe(0)
    expect(state.phase.type).toBe('question')
  })

  it('transitions question -> feedback on answer', () => {
    const state = startQuiz(q('Q1', '10'))
    const next = answerCurrentQuestion(state, { selectedIdx: 0, elapsedMs: 1200 })
    expect(next.phase.type).toBe('feedback')
    if (next.phase.type === 'feedback') {
      expect(next.phase.wasCorrect).toBe(true)
      expect(next.phase.selectedIdx).toBe(0)
    }
    expect(next.score).toBe(1)
    expect(next.answeredCount).toBe(1)
    expect(next.totalMs).toBe(1200)
  })

  it('transitions feedback -> next question', () => {
    const state = answerCurrentQuestion(startQuiz(q('Q1')), { selectedIdx: 0, elapsedMs: 10 })
    const next = advanceAfterFeedback(state as RunningQuizState, {
      totalQuestions: 5,
      nextQuestion: q('Q2'),
    })
    expect(next.status).toBe('running')
    if (next.status === 'running') {
      expect(next.qIndex).toBe(1)
      expect(next.phase.type).toBe('question')
      if (next.phase.type === 'question') {
        expect(next.phase.question.questionText).toBe('Q2')
      }
    }
  })

  it('transitions feedback -> finished at limit', () => {
    const state = answerCurrentQuestion(startQuiz(q('Q1')), { selectedIdx: 0, elapsedMs: 10 })
    const next = advanceAfterFeedback(state as RunningQuizState, {
      totalQuestions: 1,
    })
    expect(next.status).toBe('finished')
    if (next.status === 'finished') {
      expect(next.score).toBe(1)
      expect(next.answeredCount).toBe(1)
    }
  })

  it('finishes running state when timer expires', () => {
    const running = answerCurrentQuestion(startQuiz(q('Q1')), { selectedIdx: 0, elapsedMs: 10 })
    const next = finishFromTimer(running)
    expect(next.status).toBe('finished')
  })

  it('feedback pause rules are explicit and deterministic', () => {
    expect(shouldPauseForFeedback('all', true)).toBe(true)
    expect(shouldPauseForFeedback('all', false)).toBe(true)
    expect(shouldPauseForFeedback('off', true)).toBe(false)
    expect(shouldPauseForFeedback('off', false)).toBe(false)
    expect(shouldPauseForFeedback('wrong-only', true)).toBe(false)
    expect(shouldPauseForFeedback('wrong-only', false)).toBe(true)
  })
})
