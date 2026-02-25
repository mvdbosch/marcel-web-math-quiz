/**
 * Summary page shown when a quiz finishes.
 */
import { useEffect, useRef } from 'react'
import { Navigate, useNavigate, useLocation } from 'react-router-dom'
import { saveResult } from '../store/history'
import type { QuizSession } from '../types'
import { useI18n } from '../i18n'
import HeaderActions from '../components/HeaderActions'
import AppFooter from '../components/AppFooter'

interface SummaryState {
  session: QuizSession
  score: number
  totalQuestions: number
  avgSeconds: number
}

const modeRoute: Record<QuizSession['mode'], string> = {
  basic: '/basis',
  advanced: '/gevorderd',
  fractions: '/breuken',
  sequence: '/reeksen',
  mixed: '/uitdaging',
}

function gradeLabel(pct: number, t: (key: string) => string): { text: string; color: string } {
  if (pct >= 90) return { text: t('summary.grade.excellent'), color: 'text-yellow-400' }
  if (pct >= 70) return { text: t('summary.grade.good'), color: 'text-emerald-400' }
  if (pct >= 50) return { text: t('summary.grade.ok'), color: 'text-blue-400' }
  return { text: t('summary.grade.keep'), color: 'text-slate-400' }
}

export default function SummaryPage() {
  const navigate = useNavigate()
  const { state } = useLocation() as { state: SummaryState | null }
  const savedRef = useRef(false)
  const { t } = useI18n()

  useEffect(() => {
    if (!state || savedRef.current) return
    savedRef.current = true
    saveResult({
      id: makeResultId(),
      date: new Date().toISOString(),
      mode: state.session.mode,
      totalQuestions: state.totalQuestions,
      score: state.score,
      avgSeconds: state.avgSeconds,
    })
  }, [state])

  if (!state) {
    return <Navigate to="/" replace />
  }

  const { session, score, totalQuestions, avgSeconds } = state
  const pct = totalQuestions > 0 ? Math.round((score / totalQuestions) * 100) : 0
  const grade = gradeLabel(pct, t)

  const modeLabel = {
    basic: t('runner.mode.basic'),
    advanced: t('runner.mode.advanced'),
    fractions: t('runner.mode.fractions'),
    sequence: t('runner.mode.sequence'),
    mixed: t('runner.mode.mixed'),
  }[session.mode]

  const scoreValue = session.totalQuestions === null
    ? `${score} / ${totalQuestions} (${t('common.unlimited')})`
    : `${score} / ${totalQuestions}`

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="card w-full max-w-md">
        <div className="flex justify-end mb-2">
          <HeaderActions />
        </div>

        <h1 className="text-2xl font-bold text-white text-center mb-1">
          {t('summary.done')}
        </h1>
        <p className="text-slate-400 text-center text-sm mb-6">{modeLabel}</p>

        <p className={`text-center text-xl font-semibold mb-6 ${grade.color}`}>
          {grade.text}
        </p>

        <div className="grid grid-cols-3 gap-4 mb-8">
          <StatCard label={t('summary.score')} value={scoreValue} />
          <StatCard label={t('summary.accuracy')} value={`${pct}%`} />
          <StatCard label={t('summary.avgTime')} value={`${avgSeconds}s`} />
        </div>

        <div className="flex flex-col gap-2">
          <button
            className="btn-primary"
            onClick={() => navigate('/quiz', { state: session })}
          >
            {t('summary.playAgain')}
          </button>
          <button
            className="btn-secondary"
            onClick={() => navigate(modeRoute[session.mode])}
          >
            {t('summary.changeSettings')}
          </button>
          <button
            className="text-slate-400 hover:text-white py-2 rounded-lg transition-colors
                       focus:outline-none focus:ring-2 focus:ring-primary-400"
            onClick={() => navigate('/')}
          >
            {t('summary.backMenu')}
          </button>
        </div>
        <AppFooter />
      </div>
    </div>
  )
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-slate-800 rounded-xl p-3 text-center">
      <div className="text-slate-400 text-xs mb-1">{label}</div>
      <div className="text-white font-bold text-lg leading-tight">{value}</div>
    </div>
  )
}

function makeResultId(): string {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID()
  }
  return `result-${Date.now()}-${(++fallbackIdCounter).toString(36)}`
}

let fallbackIdCounter = 0
