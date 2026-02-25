/**
 * QuizRunner – core quiz execution page.
 */
import { useState, useEffect, useCallback, useRef } from 'react'
import { Navigate, useNavigate, useLocation } from 'react-router-dom'
import type { QuizSession, GeneratedQuestion, Language } from '../types'
import { MentalType as MentalTypeEnum, SEQ_TYPE_KEYS } from '../types'
import { answersMatch } from '../engine/utils'
import { makeRng } from '../engine/rng'
import { useTimer, formatTime } from '../hooks/useTimer'
import { useI18n } from '../i18n'
import HeaderActions from '../components/HeaderActions'
import AppFooter from '../components/AppFooter'
import { generateQuestionForSession, getModeOffset } from '../domain/questionFactory'
import { isValidSession } from '../domain/session'
import {
  answerCurrentQuestion,
  advanceAfterFeedback,
  finishFromTimer,
  hasReachedQuestionLimit,
  shouldPauseForFeedback,
  startQuiz,
  type QuizState,
} from '../domain/quizMachine'
import { invariant } from '../domain/invariant'

export default function QuizRunner() {
  const { state } = useLocation() as { state: QuizSession | null }

  if (!state || !isValidSession(state)) {
    return <Navigate to="/" replace />
  }

  return <QuizRunnerInner session={state} />
}

interface FeedbackHints {
  pattern: string
  steps: string[]
  example: string
}

type TranslateFn = (key: string, params?: Record<string, string | number>) => string

function QuizRunnerInner({ session }: { session: QuizSession }) {
  const navigate = useNavigate()
  const { t, language } = useI18n()

  const rngRef = useRef<ReturnType<typeof makeRng> | null>(null)
  const initializedRef = useRef(false)
  const pendingSubmitRef = useRef(false)
  const summaryNavigatedRef = useRef(false)
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([])
  const questionStartRef = useRef<number>(Date.now())

  const [quizState, setQuizState] = useState<QuizState>({ status: 'idle' })

  const handleTimerExpire = useCallback(() => {
    setQuizState(prev => finishFromTimer(prev))
  }, [])

  const { remaining, start: startTimer, stop: stopTimer } = useTimer(
    session.timerEnabled,
    session.timerMinutes,
    handleTimerExpire
  )

  const generateNextQuestion = useCallback((): GeneratedQuestion => {
    invariant(!!rngRef.current, 'QuizRunner: rng not initialized')
    return generateQuestionForSession(session, rngRef.current)
  }, [session])

  useEffect(() => {
    if (initializedRef.current) return
    initializedRef.current = true

    rngRef.current = makeRng(session.seed, getModeOffset(session.mode))
    const firstQuestion = generateQuestionForSession(session, rngRef.current)
    setQuizState(startQuiz(firstQuestion))

    questionStartRef.current = Date.now()
    if (session.timerEnabled) startTimer()
  }, [generateNextQuestion, session, startTimer])

  useEffect(() => {
    if (quizState.status === 'finished') {
      pendingSubmitRef.current = false
      stopTimer()
      return
    }

    if (quizState.status !== 'running') return

    if (quizState.phase.type === 'question') {
      pendingSubmitRef.current = false
      return
    }

    if (shouldPauseForFeedback(session.feedbackMode, quizState.phase.wasCorrect)) {
      pendingSubmitRef.current = false
    }
  }, [quizState, stopTimer, session.feedbackMode])

  const advanceFromFeedback = useCallback(() => {
    setQuizState(prev => {
      if (prev.status !== 'running' || prev.phase.type !== 'feedback') return prev

      const nextIndex = prev.qIndex + 1
      const nextQuestion = hasReachedQuestionLimit(nextIndex, session.totalQuestions)
        ? undefined
        : generateNextQuestion()

      const next = advanceAfterFeedback(prev, {
        totalQuestions: session.totalQuestions,
        nextQuestion,
      })

      if (next.status === 'running' && next.phase.type === 'question') {
        questionStartRef.current = Date.now()
      }

      return next
    })
    pendingSubmitRef.current = false
  }, [generateNextQuestion, session.totalQuestions])

  const submitOption = useCallback((idx: number) => {
    if (pendingSubmitRef.current) return
    pendingSubmitRef.current = true

    const elapsed = Math.max(0, Date.now() - questionStartRef.current)
    setQuizState(prev => {
      if (prev.status !== 'running' || prev.phase.type !== 'question') {
        pendingSubmitRef.current = false
        return prev
      }

      return answerCurrentQuestion(prev, {
        selectedIdx: idx,
        elapsedMs: elapsed,
      })
    })
  }, [])

  const shouldPauseOnFeedback =
    quizState.status === 'running' &&
    quizState.phase.type === 'feedback' &&
    shouldPauseForFeedback(session.feedbackMode, quizState.phase.wasCorrect)

  useEffect(() => {
    if (quizState.status !== 'running' || quizState.phase.type !== 'feedback') return
    if (shouldPauseOnFeedback) return

    const timeout = window.setTimeout(() => {
      advanceFromFeedback()
    }, 280)

    return () => window.clearTimeout(timeout)
  }, [quizState, shouldPauseOnFeedback, advanceFromFeedback])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (quizState.status === 'finished') return

      if (e.key === 'Escape') {
        e.preventDefault()
        navigate('/')
        return
      }

      if (quizState.status !== 'running') return

      if (quizState.phase.type === 'feedback') {
        if (shouldPauseOnFeedback && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault()
          advanceFromFeedback()
        }
        return
      }

      const idx = keyToOptionIndex(e)
      if (idx !== null && idx < quizState.phase.question.options.length) {
        e.preventDefault()
        submitOption(idx)
      }
    }

    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [quizState, shouldPauseOnFeedback, advanceFromFeedback, navigate, submitOption])

  useEffect(() => {
    if (quizState.status !== 'running' || quizState.phase.type !== 'question') return
    optionRefs.current[0]?.focus()
  }, [quizState])

  useEffect(() => {
    if (quizState.status !== 'finished' || summaryNavigatedRef.current) return
    summaryNavigatedRef.current = true

    const avgMs = quizState.answeredCount > 0 ? quizState.totalMs / quizState.answeredCount : 0
    navigate('/samenvatting', {
      replace: true,
      state: {
        session,
        score: quizState.score,
        totalQuestions: session.totalQuestions ?? quizState.answeredCount,
        avgSeconds: Math.round(avgMs / 100) / 10,
      },
    })
  }, [navigate, quizState, session])

  if (quizState.status === 'finished') {
    return null
  }

  if (quizState.status === 'idle') {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <p className="text-slate-300 text-sm">{t('common.loading')}</p>
      </div>
    )
  }

  const question = quizState.phase.question
  const options = question.options
  const correctAnswer = question.correctAnswer
  const selectedIdx = quizState.phase.type === 'feedback' ? quizState.phase.selectedIdx : null
  const wasCorrect = quizState.phase.type === 'feedback' ? quizState.phase.wasCorrect : false
  const showFeedbackPanel = quizState.phase.type === 'feedback' && shouldPauseOnFeedback

  const localizedCorrectAnswer = localizeValueText(correctAnswer, language)
  const displayOptions = options.map(option => localizeValueText(option, language))
  const avgSeconds = quizState.answeredCount > 0
    ? Math.round(quizState.totalMs / quizState.answeredCount / 100) / 10
    : 0

  const modeTitle: Record<QuizSession['mode'], string> = {
    basic: t('runner.mode.basic'),
    advanced: t('runner.mode.advanced'),
    fractions: t('runner.mode.fractions'),
    sequence: t('runner.mode.sequence'),
    mixed: t('runner.mode.mixed'),
  }

  const isFiniteQuiz = session.totalQuestions !== null
  const progressCurrent = quizState.qIndex + 1
  const progressMax = session.totalQuestions ?? progressCurrent
  const progressRatio = isFiniteQuiz
    ? (Math.min(progressCurrent, progressMax) / progressMax) * 100
    : 0

  const localizedQuestionText = localizeQuestionText(question.questionText, language)
  const feedbackHints = buildFeedbackHints(question, session.mode, language, t)
  const nextActionIsSummary = hasReachedQuestionLimit(quizState.qIndex + 1, session.totalQuestions)

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col p-4">
      <div className="w-full max-w-lg mx-auto flex flex-col flex-1">
        <div className="flex items-center justify-between mb-4 pt-1 gap-2">
          <button
            className="text-slate-400 hover:text-white text-sm focus:outline-none
                       focus:ring-2 focus:ring-primary-400 rounded px-1"
            onClick={() => navigate('/')}
            aria-label={t('common.menu')}
          >
            {t('common.menu')}
          </button>
          <span className="text-slate-300 text-sm font-medium text-center">{modeTitle[session.mode]}</span>
          <div className="flex items-center gap-2">
            {session.timerEnabled && remaining !== null && (
              <span className={`font-mono text-sm font-bold ${remaining < 60000 ? 'text-red-400' : 'text-emerald-400'}`}>
                ⏱ {formatTime(remaining)}
              </span>
            )}
            <HeaderActions />
          </div>
        </div>

        <div className="mb-4">
          <div className="flex justify-between text-xs text-slate-400 mb-1">
            <span>
              {t('common.question')} {progressCurrent} / {isFiniteQuiz ? progressMax : t('runner.progress.unlimited')}
            </span>
            <span>{t('common.score')}: {quizState.score} | {t('common.avg')}: {avgSeconds}s</span>
          </div>

          {isFiniteQuiz ? (
            <div
              className="w-full bg-slate-700 rounded-full h-2"
              role="progressbar"
              aria-valuenow={Math.min(progressCurrent, progressMax)}
              aria-valuemin={1}
              aria-valuemax={progressMax}
            >
              <div
                className="bg-primary-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${progressRatio}%` }}
              />
            </div>
          ) : (
            <div className="w-full bg-slate-700 rounded-full h-2">
              <div className="bg-primary-500 h-2 rounded-full w-1/4 animate-pulse" />
            </div>
          )}
        </div>

        <div className={`card mb-4 flex-1 flex flex-col ${
          quizState.phase.type === 'feedback' ? `ring-2 ${wasCorrect ? 'ring-emerald-500' : 'ring-red-500'}` : ''
        }`}>
          <div className="flex-1">
            <p className="text-lg font-semibold text-white whitespace-pre-wrap leading-relaxed">
              {localizedQuestionText}
            </p>
          </div>

          {showFeedbackPanel && (
            <div className={`rounded-xl p-3 mt-4 text-sm ${
              wasCorrect
                ? 'bg-emerald-900/50 border border-emerald-700 text-emerald-200'
                : 'bg-red-900/50 border border-red-700 text-red-200'
            }`}>
              <div className="font-semibold mb-2">
                {wasCorrect ? t('common.correct') : t('common.wrong', { answer: localizedCorrectAnswer })}
              </div>

              <div className="text-xs space-y-1 text-slate-100">
                <div className="font-semibold">{t('feedback.hintsTitle')}</div>
                <div><span className="font-semibold">{t('feedback.pattern')}:</span> {feedbackHints.pattern}</div>
                <div><span className="font-semibold">{t('feedback.steps')}:</span> {feedbackHints.steps.join(' -> ')}</div>
                <div><span className="font-semibold">{t('feedback.example')}:</span> {feedbackHints.example}</div>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-2 mb-4" role="listbox" aria-label={t('runner.optionsAria')}>
          {options.map((opt, idx) => {
            const displayOption = displayOptions[idx]
            let cls = 'option-btn'

            if (quizState.phase.type === 'feedback') {
              const isSelected = idx === selectedIdx
              const isCorrectOpt = answersMatch(opt, correctAnswer)
              if (isCorrectOpt) cls += ' correct'
              else if (isSelected && !isCorrectOpt) cls += ' wrong'

              if (isSelected) cls += wasCorrect ? ' answer-flash-correct' : ' answer-flash-wrong'
            }

            return (
              <button
                key={idx}
                ref={el => { optionRefs.current[idx] = el }}
                className={cls}
                onClick={() => quizState.phase.type === 'question' ? submitOption(idx) : undefined}
                disabled={quizState.phase.type !== 'question'}
                role="option"
                aria-selected={selectedIdx === idx}
                aria-label={`${idx + 1}: ${displayOption}`}
              >
                <span className="option-shortcut" aria-hidden>
                  <span className="keycap">{idx + 1}</span>
                </span>
                <span className="option-answer">{displayOption}</span>
              </button>
            )
          })}
        </div>

        {showFeedbackPanel && (
          <button
            className="btn-primary w-full"
            onClick={advanceFromFeedback}
            autoFocus
          >
            {nextActionIsSummary ? t('common.results') : t('common.next')}
          </button>
        )}

        {quizState.phase.type === 'question' && (
          <p className="text-center text-xs text-slate-500 mt-2 flex items-center justify-center gap-1">
            <span className="keycap keycap-mini">1</span>
            <span className="keycap keycap-mini">2</span>
            <span className="keycap keycap-mini">3</span>
            <span className="keycap keycap-mini">4</span>
            <span className="ml-1">{t('common.keys')}</span>
          </p>
        )}
        <AppFooter />
      </div>
    </div>
  )
}

function keyToOptionIndex(e: KeyboardEvent): number | null {
  const keyMap: Record<string, number> = { '1': 0, '2': 1, '3': 2, '4': 3 }
  if (keyMap[e.key] !== undefined) return keyMap[e.key]

  const codeMap: Record<string, number> = {
    Numpad1: 0,
    Numpad2: 1,
    Numpad3: 2,
    Numpad4: 3,
  }
  if (codeMap[e.code] !== undefined) return codeMap[e.code]

  return null
}

function localizeQuestionText(questionText: string, language: Language): string {
  if (language === 'nl') return questionText

  return questionText
    .replace('Welke waarde komt als volgende?', 'Which value comes next?')
    .replace('Welke waarde ontbreekt?', 'Which value is missing?')
    .replace('Reeks:', 'Sequence:')
    .replace('Los op:', 'Solve:')
    .replace(/ van /g, ' of ')
    .replace(/(\d),(\d)/g, '$1.$2')
}

function localizeValueText(value: string, language: Language): string {
  if (language === 'nl') return value
  return value.replace(/(\d),(\d)/g, '$1.$2')
}

function buildFeedbackHints(
  question: GeneratedQuestion,
  mode: QuizSession['mode'],
  language: Language,
  t: TranslateFn
): FeedbackHints {
  const isSequence = mode === 'sequence' || SEQUENCE_KEYS.has(question.quizMode) || question.questionText.includes('Reeks:')
  if (isSequence) {
    return buildSequenceHints(question, language, t)
  }
  return buildMathHints(question, language, t)
}

function buildMathHints(question: GeneratedQuestion, language: Language, t: TranslateFn): FeedbackHints {
  const pattern = (() => {
    if (isPercentQuestion(question)) return t('hint.math.pattern.percent')
    if (isFractionQuestion(question)) return t('hint.math.pattern.fraction')
    if (isPowerRootQuestion(question)) return t('hint.math.pattern.powerRoot')
    return t('hint.math.pattern.basic')
  })()

  const localizedQuestion = localizeQuestionText(question.questionText, language).replace(/\s+/g, ' ').trim()
  const localizedAnswer = localizeValueText(question.correctAnswer, language)
  const equationStep = localizedQuestion.includes('?')
    ? localizedQuestion.replace('?', localizedAnswer)
    : `${localizedQuestion} = ${localizedAnswer}`

  const explanationSteps = extractExplanationSteps(question.explanation)
  const steps = Array.from(new Set([...explanationSteps, equationStep])).slice(0, 3)
  while (steps.length < 3) {
    steps.push(t(`hint.math.step.${steps.length + 1}`))
  }

  return {
    pattern,
    steps,
    example: equationStep,
  }
}

function buildSequenceHints(question: GeneratedQuestion, language: Language, t: TranslateFn): FeedbackHints {
  const pattern = getSequencePatternHint(question.quizMode, t)
  const baseSteps = extractExplanationSteps(question.explanation)
  const contextStep = buildSequenceContextStep(question, language)
  const steps = Array.from(new Set([...baseSteps, contextStep])).slice(0, 3)
  while (steps.length < 3) {
    steps.push(t(`hint.sequence.step.${steps.length + 1}`))
  }

  return {
    pattern,
    steps,
    example: buildSequenceExample(question, language),
  }
}

function extractExplanationSteps(explanation: string): string[] {
  if (!explanation) return []
  return explanation
    .split('|')
    .flatMap(part => part.split(/(?<=[.!?])\s+/))
    .map(part => part.trim())
    .filter(Boolean)
}

function getSequencePatternHint(quizMode: string, t: TranslateFn): string {
  switch (quizMode) {
    case 'arithmetic':
      return t('hint.sequence.pattern.arithmetic')
    case 'geometric':
      return t('hint.sequence.pattern.geometric')
    case 'quadratic':
    case 'polygonal':
      return t('hint.sequence.pattern.quadratic')
    default:
      return t('hint.sequence.pattern.general')
  }
}

function buildSequenceContextStep(question: GeneratedQuestion, language: Language): string {
  const parsed = parseSequenceQuestion(question.questionText)
  const answer = localizeValueText(question.correctAnswer, language)
  if (!parsed) {
    return language === 'nl'
      ? `Gebruik patrooncontrole op verschillen/verhoudingen; juiste invulling: ${answer}.`
      : `Use difference/ratio checks; correct completion: ${answer}.`
  }

  if (parsed.kind === 'next') {
    const nums = parsed.values.filter((v): v is number => v !== null)
    if (nums.length >= 2) {
      const prev = nums[nums.length - 2]
      const last = nums[nums.length - 1]

      if (question.quizMode === 'geometric' && prev !== 0) {
        const ratio = last / prev
        const ratioS = formatHintNumber(ratio, language)
        return language === 'nl'
          ? `Gebruik ratio: ${formatHintNumber(last, language)} ÷ ${formatHintNumber(prev, language)} = ${ratioS}; volgende term = ${answer}.`
          : `Use ratio: ${formatHintNumber(last, language)} ÷ ${formatHintNumber(prev, language)} = ${ratioS}; next term = ${answer}.`
      }

      if (question.quizMode === 'fibonacci_like' && nums.length >= 2) {
        const sum = nums[nums.length - 2] + nums[nums.length - 1]
        return language === 'nl'
          ? `Fibonacci-regel: ${formatHintNumber(nums[nums.length - 2], language)} + ${formatHintNumber(nums[nums.length - 1], language)} = ${formatHintNumber(sum, language)}.`
          : `Fibonacci rule: ${formatHintNumber(nums[nums.length - 2], language)} + ${formatHintNumber(nums[nums.length - 1], language)} = ${formatHintNumber(sum, language)}.`
      }

      if (question.quizMode === 'primes') {
        const nextPrime = nextPrimeAfter(Math.floor(last))
        return language === 'nl'
          ? `Ga naar het volgende priemgetal na ${formatHintNumber(last, language)}: ${formatHintNumber(nextPrime, language)}.`
          : `Take the next prime after ${formatHintNumber(last, language)}: ${formatHintNumber(nextPrime, language)}.`
      }

      const diff = last - prev
      return language === 'nl'
        ? `Controleer het laatste verschil: ${formatHintNumber(last, language)} − ${formatHintNumber(prev, language)} = ${formatHintNumber(diff, language)}; volgende term = ${answer}.`
        : `Check the latest difference: ${formatHintNumber(last, language)} − ${formatHintNumber(prev, language)} = ${formatHintNumber(diff, language)}; next term = ${answer}.`
    }
  }

  return language === 'nl'
    ? `Plaats ${answer} op de plek van '?' en controleer dat het patroon links en rechts klopt.`
    : `Place ${answer} at '?' and verify the pattern stays consistent on both sides.`
}

function nextPrimeAfter(n: number): number {
  let candidate = Math.max(2, n + 1)
  while (!isPrime(candidate)) candidate++
  return candidate
}

function isPrime(n: number): boolean {
  if (n < 2) return false
  if (n % 2 === 0) return n === 2
  const lim = Math.floor(Math.sqrt(n))
  for (let i = 3; i <= lim; i += 2) {
    if (n % i === 0) return false
  }
  return true
}

function buildSequenceExample(question: GeneratedQuestion, language: Language): string {
  const localizedAnswer = localizeValueText(question.correctAnswer, language)
  const parsed = parseSequenceQuestion(question.questionText)
  if (!parsed) {
    return language === 'nl'
      ? `Gebruik het patroon en test opties; hier is het juiste antwoord ${localizedAnswer}.`
      : `Use the pattern and test options; the correct answer here is ${localizedAnswer}.`
  }

  if (parsed.kind === 'next') {
    return language === 'nl'
      ? `Volgende term volgens het patroon: ${localizedAnswer}.`
      : `Next term following the pattern: ${localizedAnswer}.`
  }

  return language === 'nl'
    ? `Vul '?' met ${localizedAnswer} en controleer de reeks opnieuw.`
    : `Fill '?' with ${localizedAnswer} and recheck the sequence.`
}

function isPercentQuestion(question: GeneratedQuestion): boolean {
  return question.quizMode.startsWith('Percentage_') || question.questionText.includes('%')
}

function isFractionQuestion(question: GeneratedQuestion): boolean {
  return question.quizMode.startsWith('Fraction_') || question.questionText.includes('/') || question.questionText.includes('÷')
}

function isPowerRootQuestion(question: GeneratedQuestion): boolean {
  return question.quizMode === MentalTypeEnum.Power ||
    question.quizMode === MentalTypeEnum.Root ||
    question.quizMode === 'roots' ||
    question.quizMode === 'squares' ||
    /[√∛²^]/.test(question.questionText)
}

interface ParsedSequenceQuestion {
  kind: 'next' | 'missing'
  values: Array<number | null>
}

function parseSequenceQuestion(questionText: string): ParsedSequenceQuestion | null {
  const marker = questionText.includes('Reeks:') ? 'Reeks:' : (questionText.includes('Sequence:') ? 'Sequence:' : null)
  if (!marker) return null

  const markerIndex = questionText.indexOf(marker)
  if (markerIndex < 0) return null

  const rawTail = questionText.slice(markerIndex + marker.length).trim()
  const kind: 'next' | 'missing' = rawTail.includes('...') ? 'next' : 'missing'
  const cleanTail = rawTail.replace(/,\s*\.\.\.\s*$/, '').replace(/\.\.\.\s*$/, '')
  const tokens = cleanTail.split(',').map(part => part.trim()).filter(Boolean)
  if (tokens.length === 0) return null

  const values = tokens.map(token => {
    if (token === '?') return null
    return parsePrettyNumber(token)
  })

  return { kind, values }
}

function parsePrettyNumber(s: string): number | null {
  if (s.includes('/')) {
    const [aRaw, bRaw] = s.split('/')
    const a = Number(aRaw.replace(',', '.'))
    const b = Number(bRaw.replace(',', '.'))
    if (!Number.isFinite(a) || !Number.isFinite(b) || b === 0) return null
    return a / b
  }

  const n = Number(s.replace(',', '.'))
  return Number.isFinite(n) ? n : null
}

function formatHintNumber(n: number, language: Language): string {
  if (Number.isInteger(n)) return String(n)
  const s = n.toFixed(3).replace(/\.?0+$/, '')
  return language === 'nl' ? s.replace('.', ',') : s
}

const SEQUENCE_KEYS = new Set<string>(SEQ_TYPE_KEYS)
