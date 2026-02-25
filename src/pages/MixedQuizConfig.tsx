import { useState, useCallback, useMemo } from 'react'
import type { ChangeEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import ConfigLayout from '../components/ConfigLayout'
import CheckboxList from '../components/CheckboxList'
import SettingsPanel from '../components/SettingsPanel'
import type {
  QuizSession,
  FeedbackMode,
  DifficultyLevel,
  PlayMode,
  Language,
  MixedQuestionGroup,
} from '../types'
import { MIXED_GROUP_KEYS } from '../types'
import { getSettings, saveSettings, saveFeedbackMode } from '../store/settings'
import { useI18n } from '../i18n'
import { SquaresMode } from '../types'

function mixedGroupLabel(group: MixedQuestionGroup, language: Language): string {
  if (language === 'nl') {
    switch (group) {
      case 'basic': return 'Basisrekenen'
      case 'advanced': return 'Machten & wortels'
      case 'squares': return 'Kwadraten & wortels'
      case 'fractions': return 'Breuken & percentages'
      case 'sequence': return 'Getallenreeksen'
      default: return group
    }
  }

  switch (group) {
    case 'basic': return 'Basic math'
    case 'advanced': return 'Powers & roots'
    case 'squares': return 'Squares & square roots'
    case 'fractions': return 'Fractions & percentages'
    case 'sequence': return 'Number sequences'
    default: return group
  }
}

export default function MixedQuizConfig() {
  const navigate = useNavigate()
  const stored = getSettings()
  const { t, language } = useI18n()

  const initialTotal = stored.mixed.totalQuestions
  const [playMode, setPlayMode] = useState<PlayMode>(initialTotal === null ? 'practice' : 'challenge')
  const [total, setTotal] = useState(typeof initialTotal === 'number' ? initialTotal : 50)
  const [timerEnabled, setTimerEnabled] = useState(stored.mixed.timerEnabled ?? false)
  const [timerMinutes, setTimerMinutes] = useState(stored.mixed.timerMinutes ?? 20)
  const [seed, setSeed] = useState<number | null>(null)
  const [feedbackMode, setFeedbackMode] = useState<FeedbackMode>(stored.feedbackMode)
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(
    stored.mixed.difficulty ?? stored.mixed.seqDifficulty ?? stored.mixed.mentalDifficulty ?? 'medium'
  )
  const [minBase, setMinBase] = useState(stored.mixed.squaresMinBase ?? 1)
  const [maxBase, setMaxBase] = useState(stored.mixed.squaresMaxBase ?? 30)
  const [rangeError, setRangeError] = useState('')
  const [selectedGroups, setSelectedGroups] = useState<Set<string>>(() => {
    const groups = stored.mixed.mixedGroups
    if (Array.isArray(groups) && groups.length > 0) {
      return new Set(groups as string[])
    }
    return new Set(MIXED_GROUP_KEYS)
  })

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

  const hasSquareQuestions = selectedGroups.has('squares')

  const handleStart = useCallback(() => {
    if (selectedGroups.size === 0) return

    const totalQuestions = playMode === 'practice' ? null : total
    const mixedGroups = MIXED_GROUP_KEYS.filter(group => selectedGroups.has(group))

    const session: QuizSession = {
      mode: 'mixed',
      totalQuestions,
      timerEnabled,
      timerMinutes,
      feedbackMode,
      seed,
      language,
      difficulty,
      seqDifficulty: difficulty,
      seqAskMode: 'both',
      mentalDifficulty: difficulty,
      squaresMode: SquaresMode.Mix,
      squaresMinBase: minBase,
      squaresMaxBase: maxBase,
      mixedGroups,
    }

    saveSettings('mixed', {
      totalQuestions,
      timerEnabled,
      timerMinutes,
      difficulty,
      seqDifficulty: difficulty,
      seqAskMode: 'both',
      mentalDifficulty: difficulty,
      squaresMinBase: minBase,
      squaresMaxBase: maxBase,
      mixedGroups,
    })

    navigate('/quiz', { state: session })
  }, [selectedGroups, playMode, total, timerEnabled, timerMinutes, feedbackMode, seed, language, difficulty, minBase, maxBase, navigate])

  const canStart = selectedGroups.size > 0 && (!hasSquareQuestions || (rangeError.length === 0 && minBase >= 1 && maxBase >= minBase))

  const items = useMemo(
    () => MIXED_GROUP_KEYS.map(group => ({ id: group, label: mixedGroupLabel(group, language) })),
    [language]
  )

  return (
    <ConfigLayout title={t('config.mixed.title')} onStart={handleStart} canStart={canStart}>
      <div className="space-y-4">
        <CheckboxList
          title={t('common.categories')}
          items={items}
          selected={selectedGroups}
          onChange={setSelectedGroups}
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
