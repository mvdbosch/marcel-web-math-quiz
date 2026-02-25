/**
 * Unified quiz setup panel.
 * Contains play mode, difficulty, and an advanced section.
 */
import { useEffect, useState } from 'react'
import type { FeedbackMode, DifficultyLevel, PlayMode } from '../types'
import { useI18n } from '../i18n'
import type { ReactNode } from 'react'

interface Props {
  playMode: PlayMode
  onPlayModeChange: (mode: PlayMode) => void
  total: number
  onTotalChange: (v: number) => void
  difficulty: DifficultyLevel
  onDifficultyChange: (difficulty: DifficultyLevel) => void
  timerEnabled: boolean
  onTimerToggle: () => void
  timerMinutes: number
  onTimerMinutesChange: (v: number) => void
  seed: number | null
  onSeedChange: (v: number | null) => void
  feedbackMode: FeedbackMode
  onFeedbackChange: (v: FeedbackMode) => void
  extra?: ReactNode
}

const FEEDBACK_OPTIONS: FeedbackMode[] = ['off', 'wrong-only', 'all']
const DIFFICULTY_OPTIONS: DifficultyLevel[] = ['easy', 'medium', 'hard', 'ultra']

export default function SettingsPanel({
  playMode,
  onPlayModeChange,
  total,
  onTotalChange,
  difficulty,
  onDifficultyChange,
  timerEnabled,
  onTimerToggle,
  timerMinutes,
  onTimerMinutesChange,
  seed,
  onSeedChange,
  feedbackMode,
  onFeedbackChange,
  extra,
}: Props) {
  const { t } = useI18n()
  const [showAdvanced, setShowAdvanced] = useState(
    () => timerEnabled || seed !== null || feedbackMode !== 'wrong-only'
  )

  const handleSeedInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = parseInt(e.target.value, 10)
    onSeedChange(Number.isNaN(v) ? null : v)
  }

  const mm = String(timerMinutes).padStart(2, '0')

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey) return
      if (isInputTarget(e.target)) return

      const key = e.key.toLowerCase()
      if (key === 'g') {
        e.preventDefault()
        onPlayModeChange(playMode === 'practice' ? 'challenge' : 'practice')
        return
      }

      if (key === 'd') {
        e.preventDefault()
        const idx = DIFFICULTY_OPTIONS.indexOf(difficulty)
        const next = DIFFICULTY_OPTIONS[(idx + 1) % DIFFICULTY_OPTIONS.length]
        onDifficultyChange(next)
      }
    }

    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [playMode, difficulty, onPlayModeChange, onDifficultyChange])

  return (
    <div className="card space-y-4">
      <h2 className="font-semibold text-white">{t('common.settings')}</h2>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm text-slate-300">{t('common.playMode')}</span>
          <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
            <span className="keycap keycap-mini">G</span>
            <span>{t('common.hotkey')}</span>
          </span>
        </div>
        <div className="relative grid grid-cols-2 p-1 rounded-xl bg-slate-700/80 border border-slate-600">
          <span
            className="absolute top-1 bottom-1 rounded-lg bg-primary-600 transition-transform duration-200 ease-out"
            style={{
              width: 'calc(50% - 0.25rem)',
              transform: playMode === 'challenge'
                ? 'translateX(calc(100% + 0.25rem))'
                : 'translateX(0)',
            }}
            aria-hidden
          />
          <button
            className={`relative z-10 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              playMode === 'practice' ? 'text-white' : 'text-slate-300 hover:text-white'
            }`}
            onClick={() => onPlayModeChange('practice')}
            aria-pressed={playMode === 'practice'}
          >
            {t('common.practice')}
          </button>
          <button
            className={`relative z-10 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              playMode === 'challenge' ? 'text-white' : 'text-slate-300 hover:text-white'
            }`}
            onClick={() => onPlayModeChange('challenge')}
            aria-pressed={playMode === 'challenge'}
          >
            {t('common.challenge')}
          </button>
        </div>
      </div>

      {playMode === 'challenge' && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-300">{t('common.totalQuestions')}</span>
            <span className="text-white font-mono text-sm">{total}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              className="w-8 h-8 rounded-lg bg-slate-700 hover:bg-slate-600 text-white
                         flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-primary-400"
              onClick={() => onTotalChange(Math.max(5, total - 5))}
              aria-label={t('settings.questionsLess')}
            >
              −
            </button>
            <input
              type="range"
              min={5}
              max={200}
              step={5}
              value={total}
              onChange={e => onTotalChange(parseInt(e.target.value, 10))}
              className="w-full accent-primary-500"
              aria-label={t('common.totalQuestions')}
            />
            <button
              className="w-8 h-8 rounded-lg bg-slate-700 hover:bg-slate-600 text-white
                         flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-primary-400"
              onClick={() => onTotalChange(Math.min(200, total + 5))}
              aria-label={t('settings.questionsMore')}
            >
              +
            </button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm text-slate-300">{t('config.difficulty')}</span>
          <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
            <span className="keycap keycap-mini">D</span>
            <span>{t('common.hotkey')}</span>
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {DIFFICULTY_OPTIONS.map(level => (
            <button
              key={level}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors
                focus:outline-none focus:ring-2 focus:ring-primary-400 ${
                difficulty === level
                  ? 'bg-primary-700 text-white'
                  : 'bg-slate-700 text-slate-200 hover:bg-slate-600'
              }`}
              onClick={() => onDifficultyChange(level)}
              aria-pressed={difficulty === level}
            >
              {t(`config.${level}`)}
            </button>
          ))}
        </div>
        <p className="text-xs text-slate-400">{t(`config.difficultyDesc.${difficulty}`)}</p>
      </div>

      {extra}

      <div className="pt-1 border-t border-slate-700">
        <button
          className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-slate-700 hover:bg-slate-600
                     text-sm text-slate-100 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-400"
          onClick={() => setShowAdvanced(v => !v)}
          aria-expanded={showAdvanced}
        >
          <span>{t('common.advancedSettings')}</span>
          <span className="text-slate-300">{showAdvanced ? '−' : '+'}</span>
        </button>
      </div>

      {showAdvanced && (
        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-300">{t('common.timer')}</span>
            <button
              className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors
                          focus:outline-none focus:ring-2 focus:ring-primary-400 ${
                timerEnabled
                  ? 'bg-primary-700 text-white'
                  : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
              }`}
              onClick={onTimerToggle}
              aria-pressed={timerEnabled}
            >
              {timerEnabled ? t('common.on') : t('common.off')}
            </button>
          </div>

          {timerEnabled && (
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-300">{t('common.duration')}</span>
              <div className="flex items-center gap-2">
                <button
                  className="w-8 h-8 rounded-lg bg-slate-700 hover:bg-slate-600 text-white
                             flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-primary-400"
                  onClick={() => onTimerMinutesChange(Math.max(1, timerMinutes - 1))}
                  aria-label={t('settings.minutesLess')}
                >
                  −
                </button>
                <span className="text-white font-mono w-12 text-center">{mm}:00</span>
                <button
                  className="w-8 h-8 rounded-lg bg-slate-700 hover:bg-slate-600 text-white
                             flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-primary-400"
                  onClick={() => onTimerMinutesChange(Math.min(180, timerMinutes + 1))}
                  aria-label={t('settings.minutesMore')}
                >
                  +
                </button>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <span className="text-sm text-slate-300">{t('common.feedback')}</span>
            <div className="grid grid-cols-3 gap-2">
              {FEEDBACK_OPTIONS.map(mode => (
                <button
                  key={mode}
                  className={`px-2 py-1.5 rounded-lg text-xs font-medium transition-colors
                             focus:outline-none focus:ring-2 focus:ring-primary-400 ${
                    feedbackMode === mode
                      ? 'bg-primary-700 text-white'
                      : 'bg-slate-700 text-slate-200 hover:bg-slate-600'
                  }`}
                  onClick={() => onFeedbackChange(mode)}
                  aria-pressed={feedbackMode === mode}
                >
                  {t(`feedback.${mode}`)}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-slate-300 flex-shrink-0">{t('common.seed')}</span>
            <input
              type="number"
              className="w-28 bg-slate-700 text-white text-sm rounded-lg px-3 py-1.5
                         border border-slate-600 focus:outline-none focus:ring-2 focus:ring-primary-400
                         focus:border-transparent [appearance:textfield]"
              placeholder={t('common.random')}
              value={seed ?? ''}
              onChange={handleSeedInput}
              aria-label={t('common.seed')}
            />
          </div>
        </div>
      )}
    </div>
  )
}

function isInputTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  if (!el) return false
  if (el.isContentEditable) return true
  return Boolean(el.closest('input, textarea, select, [contenteditable="true"]'))
}
