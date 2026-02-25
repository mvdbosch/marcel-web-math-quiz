import { useState, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import ConfigLayout from '../components/ConfigLayout'
import CheckboxList from '../components/CheckboxList'
import SettingsPanel from '../components/SettingsPanel'
import { ProblemType } from '../types'
import type {
  QuizSession,
  FeedbackMode,
  DifficultyLevel,
  PlayMode,
  Language,
} from '../types'
import { getSettings, saveSettings, saveFeedbackMode } from '../store/settings'
import { useI18n } from '../i18n'
import { FRACTIONS_PERCENTAGE_TYPES } from '../engine/questionPools'

function problemTypeLabel(type: ProblemType, language: Language): string {
  if (language === 'nl') {
    switch (type) {
      case ProblemType.PercentageOfNumber: return 'p% van N = ?'
      case ProblemType.Percentage_FindPercent: return '?% van N = M'
      case ProblemType.Percentage_FindBase: return 'p% van ? = M'
      case ProblemType.Percentage_WhatPercent: return 'A is ?% van B'
      case ProblemType.Fraction_Multiply_ByInt: return 'a/b × n'
      case ProblemType.Fraction_Add_Int: return 'a/b ± n'
      case ProblemType.Fraction_Multiply: return 'a/b × c/d'
      case ProblemType.Fraction_Divide: return 'a/b ÷ c/d'
      case ProblemType.Fraction_Add: return 'a/b + c/d'
      case ProblemType.Fraction_Subtract: return 'a/b − c/d'
      default: return type
    }
  }

  switch (type) {
    case ProblemType.PercentageOfNumber: return 'p% of N = ?'
    case ProblemType.Percentage_FindPercent: return '?% of N = M'
    case ProblemType.Percentage_FindBase: return 'p% of ? = M'
    case ProblemType.Percentage_WhatPercent: return 'A is ?% of B'
    case ProblemType.Fraction_Multiply_ByInt: return 'a/b × n'
    case ProblemType.Fraction_Add_Int: return 'a/b ± n'
    case ProblemType.Fraction_Multiply: return 'a/b × c/d'
    case ProblemType.Fraction_Divide: return 'a/b ÷ c/d'
    case ProblemType.Fraction_Add: return 'a/b + c/d'
    case ProblemType.Fraction_Subtract: return 'a/b − c/d'
    default: return type
  }
}

export default function MathQuizConfig() {
  const navigate = useNavigate()
  const stored = getSettings()
  const { t, language } = useI18n()

  const initialTotal = stored.fractions.totalQuestions
  const [playMode, setPlayMode] = useState<PlayMode>(initialTotal === null ? 'practice' : 'challenge')
  const [total, setTotal] = useState(typeof initialTotal === 'number' ? initialTotal : 25)
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(FRACTIONS_PERCENTAGE_TYPES)
  )
  const [timerEnabled, setTimerEnabled] = useState(stored.fractions.timerEnabled ?? false)
  const [timerMinutes, setTimerMinutes] = useState(stored.fractions.timerMinutes ?? 15)
  const [seed, setSeed] = useState<number | null>(null)
  const [feedbackMode, setFeedbackMode] = useState<FeedbackMode>(stored.feedbackMode)
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(
    stored.fractions.difficulty ?? 'medium'
  )

  const handleFeedback = (fm: FeedbackMode) => {
    setFeedbackMode(fm)
    saveFeedbackMode(fm)
  }

  const handleStart = useCallback(() => {
    if (selected.size === 0) return

    const totalQuestions = playMode === 'practice' ? null : total
    const selectedTypes = FRACTIONS_PERCENTAGE_TYPES.filter(type => selected.has(type))

    const session: QuizSession = {
      mode: 'fractions',
      totalQuestions,
      timerEnabled,
      timerMinutes,
      feedbackMode,
      seed,
      language,
      difficulty,
      mathTypes: selectedTypes,
    }

    saveSettings('fractions', {
      totalQuestions,
      timerEnabled,
      timerMinutes,
      difficulty,
      mathTypes: selectedTypes,
    })

    navigate('/quiz', { state: session })
  }, [selected, playMode, total, timerEnabled, timerMinutes, feedbackMode, seed, language, difficulty, navigate])

  const items = useMemo(
    () => FRACTIONS_PERCENTAGE_TYPES.map(type => ({ id: type, label: problemTypeLabel(type, language) })),
    [language]
  )

  return (
    <ConfigLayout title={t('config.fractions.title')} onStart={handleStart} canStart={selected.size > 0}>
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
