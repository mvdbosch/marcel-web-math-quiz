import { useState, useCallback, useMemo } from 'react'
import type { ChangeEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import ConfigLayout from '../components/ConfigLayout'
import CheckboxList from '../components/CheckboxList'
import SettingsPanel from '../components/SettingsPanel'
import { MentalType, SquaresMode } from '../types'
import type {
  QuizSession,
  FeedbackMode,
  DifficultyLevel,
  PlayMode,
  Language,
} from '../types'
import { getSettings, saveSettings, saveFeedbackMode } from '../store/settings'
import { useI18n } from '../i18n'
import { ADVANCED_MENTAL_TYPES } from '../engine/questionPools'

type AdvancedTypeKey = 'power' | 'root' | 'square' | 'square-root'

const ADVANCED_TYPE_KEYS: AdvancedTypeKey[] = ['power', 'root', 'square', 'square-root']

function advancedTypeLabel(type: AdvancedTypeKey, language: Language): string {
  if (language === 'nl') {
    switch (type) {
      case 'power': return 'Machten (n², n³)'
      case 'root': return 'Wortels (√, ∛)'
      case 'square': return 'Kwadraten (n²)'
      case 'square-root': return 'Vierkantswortels (√n)'
      default: return type
    }
  }

  switch (type) {
    case 'power': return 'Powers (n², n³)'
    case 'root': return 'Roots (√, ∛)'
    case 'square': return 'Squares (n²)'
    case 'square-root': return 'Square roots (√n)'
    default: return type
  }
}

function initialAdvancedSelection(storedMode: Partial<QuizSession>): Set<string> {
  const selected = new Set<string>()
  const storedMentalTypes = Array.isArray(storedMode.mentalTypes) ? storedMode.mentalTypes : []

  if (storedMentalTypes.includes(MentalType.Power)) selected.add('power')
  if (storedMentalTypes.includes(MentalType.Root)) selected.add('root')

  switch (storedMode.squaresMode) {
    case SquaresMode.Squares:
      selected.add('square')
      break
    case SquaresMode.Roots:
      selected.add('square-root')
      break
    case SquaresMode.Mix:
      selected.add('square')
      selected.add('square-root')
      break
    default:
      break
  }

  if (selected.size === 0) {
    for (const key of ADVANCED_TYPE_KEYS) selected.add(key)
  }

  return selected
}

export default function SquaresQuizConfig() {
  const navigate = useNavigate()
  const stored = getSettings()
  const { t, language } = useI18n()

  const initialTotal = stored.advanced.totalQuestions
  const [playMode, setPlayMode] = useState<PlayMode>(initialTotal === null ? 'practice' : 'challenge')
  const [total, setTotal] = useState(typeof initialTotal === 'number' ? initialTotal : 25)
  const [timerEnabled, setTimerEnabled] = useState(stored.advanced.timerEnabled ?? false)
  const [timerMinutes, setTimerMinutes] = useState(stored.advanced.timerMinutes ?? 15)
  const [seed, setSeed] = useState<number | null>(null)
  const [feedbackMode, setFeedbackMode] = useState<FeedbackMode>(stored.feedbackMode)
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(
    stored.advanced.difficulty ?? stored.advanced.mentalDifficulty ?? 'medium'
  )
  const [minBase, setMinBase] = useState(stored.advanced.squaresMinBase ?? 1)
  const [maxBase, setMaxBase] = useState(stored.advanced.squaresMaxBase ?? 30)
  const [rangeError, setRangeError] = useState('')
  const [selected, setSelected] = useState<Set<string>>(
    () => initialAdvancedSelection(stored.advanced)
  )

  const handleFeedback = (fm: FeedbackMode) => {
    setFeedbackMode(fm)
    saveFeedbackMode(fm)
  }

  const handleMinBase = (e: ChangeEvent<HTMLInputElement>) => {
    const v = parseInt(e.target.value, 10)
    if (!isNaN(v) && v >= 1 && v <= maxBase) {
      setMinBase(v)
      setRangeError('')
    } else {
      setRangeError(t('config.rangeErrorMin'))
    }
  }

  const handleMaxBase = (e: ChangeEvent<HTMLInputElement>) => {
    const v = parseInt(e.target.value, 10)
    if (!isNaN(v) && v >= minBase) {
      setMaxBase(v)
      setRangeError('')
    } else {
      setRangeError(t('config.rangeErrorMax'))
    }
  }

  const hasSquareQuestions = selected.has('square') || selected.has('square-root')

  const handleStart = useCallback(() => {
    if (selected.size === 0) return

    const selectedMentalTypes = ADVANCED_MENTAL_TYPES.filter(type =>
      (type === MentalType.Power && selected.has('power')) ||
      (type === MentalType.Root && selected.has('root'))
    )

    const hasSquares = selected.has('square')
    const hasRoots = selected.has('square-root')
    const squaresMode = hasSquares && hasRoots
      ? SquaresMode.Mix
      : hasSquares
        ? SquaresMode.Squares
        : hasRoots
          ? SquaresMode.Roots
          : undefined

    const totalQuestions = playMode === 'practice' ? null : total

    const session: QuizSession = {
      mode: 'advanced',
      totalQuestions,
      timerEnabled,
      timerMinutes,
      feedbackMode,
      seed,
      language,
      difficulty,
      mentalTypes: selectedMentalTypes,
      mentalDifficulty: difficulty,
      squaresMode,
      squaresMinBase: minBase,
      squaresMaxBase: maxBase,
    }

    saveSettings('advanced', {
      totalQuestions,
      timerEnabled,
      timerMinutes,
      difficulty,
      mentalDifficulty: difficulty,
      mentalTypes: selectedMentalTypes,
      squaresMode,
      squaresMinBase: minBase,
      squaresMaxBase: maxBase,
    })

    navigate('/quiz', { state: session })
  }, [selected, playMode, total, timerEnabled, timerMinutes, feedbackMode, seed, language, difficulty, minBase, maxBase, navigate])

  const canStart = selected.size > 0 && (!hasSquareQuestions || (rangeError.length === 0 && minBase >= 1 && maxBase >= minBase))

  const items = useMemo(
    () => ADVANCED_TYPE_KEYS.map(key => ({ id: key, label: advancedTypeLabel(key, language) })),
    [language]
  )

  return (
    <ConfigLayout title={t('config.advanced.title')} onStart={handleStart} canStart={canStart}>
      <div className="space-y-4">
        <CheckboxList
          title={t('common.categories')}
          items={items}
          selected={selected}
          onChange={setSelected}
        />

        {hasSquareQuestions && (
          <div className="card space-y-3">
            <h2 className="font-semibold text-white">{t('config.squareRange')}</h2>
            <div className="flex items-center gap-3">
              <label className="text-sm text-slate-300 w-8">{t('config.min')}</label>
              <input
                type="number"
                min={1}
                max={maxBase}
                value={minBase}
                onChange={handleMinBase}
                className="w-24 bg-slate-700 text-white text-sm rounded-lg px-3 py-1.5
                           border border-slate-600 focus:outline-none focus:ring-2 focus:ring-primary-400"
              />
              <label className="text-sm text-slate-300 w-8">{t('config.max')}</label>
              <input
                type="number"
                min={minBase}
                max={500}
                value={maxBase}
                onChange={handleMaxBase}
                className="w-24 bg-slate-700 text-white text-sm rounded-lg px-3 py-1.5
                           border border-slate-600 focus:outline-none focus:ring-2 focus:ring-primary-400"
              />
            </div>
            {rangeError && <p className="text-red-400 text-xs">{rangeError}</p>}
          </div>
        )}

        <SettingsPanel
          playMode={playMode}
          onPlayModeChange={setPlayMode}
          total={total}
          onTotalChange={setTotal}
          difficulty={difficulty}
          onDifficultyChange={setDifficulty}
          timerEnabled={timerEnabled}
          onTimerToggle={() => setTimerEnabled(v => !v)}
          timerMinutes={timerMinutes}
          onTimerMinutesChange={setTimerMinutes}
          seed={seed}
          onSeedChange={setSeed}
          feedbackMode={feedbackMode}
          onFeedbackChange={handleFeedback}
        />
      </div>
    </ConfigLayout>
  )
}
