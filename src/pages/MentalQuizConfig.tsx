import { useState, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import ConfigLayout from '../components/ConfigLayout'
import CheckboxList from '../components/CheckboxList'
import SettingsPanel from '../components/SettingsPanel'
import { MentalType } from '../types'
import type {
  QuizSession,
  FeedbackMode,
  DifficultyLevel,
  PlayMode,
  Language,
} from '../types'
import { getSettings, saveSettings, saveFeedbackMode } from '../store/settings'
import { useI18n } from '../i18n'
import { BASIC_MENTAL_TYPES } from '../engine/questionPools'

function mentalTypeLabel(type: MentalType, language: Language): string {
  if (language === 'nl') {
    switch (type) {
      case MentalType.Add: return 'Optellen (+)'
      case MentalType.Subtract: return 'Aftrekken (−)'
      case MentalType.Multiply: return 'Vermenigvuldigen (×)'
      case MentalType.Divide: return 'Delen (÷)'
      default: return type
    }
  }

  switch (type) {
    case MentalType.Add: return 'Addition (+)'
    case MentalType.Subtract: return 'Subtraction (−)'
    case MentalType.Multiply: return 'Multiplication (×)'
    case MentalType.Divide: return 'Division (÷)'
    default: return type
  }
}

export default function MentalQuizConfig() {
  const navigate = useNavigate()
  const stored = getSettings()
  const { t, language } = useI18n()

  const initialTotal = stored.basic.totalQuestions
  const [playMode, setPlayMode] = useState<PlayMode>(initialTotal === null ? 'practice' : 'challenge')
  const [total, setTotal] = useState(typeof initialTotal === 'number' ? initialTotal : 25)
  const [timerEnabled, setTimerEnabled] = useState(stored.basic.timerEnabled ?? false)
  const [timerMinutes, setTimerMinutes] = useState(stored.basic.timerMinutes ?? 15)
  const [seed, setSeed] = useState<number | null>(null)
  const [feedbackMode, setFeedbackMode] = useState<FeedbackMode>(stored.feedbackMode)
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(
    stored.basic.difficulty ?? stored.basic.mentalDifficulty ?? 'medium'
  )
  const [selected, setSelected] = useState<Set<string>>(() => {
    const storedTypes = stored.basic.mentalTypes
    if (Array.isArray(storedTypes) && storedTypes.length > 0) {
      return new Set(storedTypes as string[])
    }
    return new Set(BASIC_MENTAL_TYPES)
  })

  const handleFeedback = (fm: FeedbackMode) => {
    setFeedbackMode(fm)
    saveFeedbackMode(fm)
  }

  const handleStart = useCallback(() => {
    if (selected.size === 0) return

    const selectedMentalTypes = BASIC_MENTAL_TYPES.filter(type => selected.has(type))
    const totalQuestions = playMode === 'practice' ? null : total

    const session: QuizSession = {
      mode: 'basic',
      totalQuestions,
      timerEnabled,
      timerMinutes,
      feedbackMode,
      seed,
      language,
      difficulty,
      mentalTypes: selectedMentalTypes,
      mentalDifficulty: difficulty,
    }

    saveSettings('basic', {
      totalQuestions,
      timerEnabled,
      timerMinutes,
      difficulty,
      mentalDifficulty: difficulty,
      mentalTypes: selectedMentalTypes,
    })

    navigate('/quiz', { state: session })
  }, [selected, playMode, total, timerEnabled, timerMinutes, feedbackMode, seed, language, difficulty, navigate])

  const items = useMemo(
    () => BASIC_MENTAL_TYPES.map(type => ({ id: type, label: mentalTypeLabel(type, language) })),
    [language]
  )

  return (
    <ConfigLayout title={t('config.basic.title')} onStart={handleStart} canStart={selected.size > 0}>
      <div className="space-y-4">
        <CheckboxList
          title={t('common.categories')}
          items={items}
          selected={selected}
          onChange={setSelected}
        />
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
