import { useState, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import ConfigLayout from '../components/ConfigLayout'
import CheckboxList from '../components/CheckboxList'
import SettingsPanel from '../components/SettingsPanel'
import { SEQ_TYPE_KEYS } from '../types'
import type {
  QuizSession,
  FeedbackMode,
  SeqTypeKey,
  Language,
  DifficultyLevel,
  PlayMode,
} from '../types'
import { getSettings, saveSettings, saveFeedbackMode } from '../store/settings'
import { useI18n } from '../i18n'

function sequenceLabel(lang: Language): Record<SeqTypeKey, string> {
  if (lang === 'nl') {
    return {
      arithmetic: 'Rekenkundige reeks',
      geometric: 'Meetkundige reeks',
      increasing_diffs: 'Toenemende verschillen',
      alt_add_sub: 'Afwisselend +/−',
      alt_doubling: 'Afwisselend ×2 en +n',
      interleaved_two_aps: 'Twee geïnterlinieerde AP\'s',
      interleaved_mixed_poly: 'Geïnterlinieerd poly/lineair',
      fibonacci_like: 'Fibonacci-achtig',
      primes: 'Priemgetallen',
      polygonal: 'Polygonale getallen',
      quadratic: 'Kwadratisch',
      repeating_diff: 'Herhalend verschilpatroon',
      power_steps: 'Machtsverschuiving',
      digit_product: 'Cijferproduct',
      poly_k: 'Polynoom-k',
      frac_step: 'Breuk: vaste stap',
      frac_numden_pair: 'Breuk: teller/noemer paar',
      frac_mix: 'Breuk: mix',
      frac_combi: 'Breuk: combi',
    }
  }
  return {
    arithmetic: 'Arithmetic sequence',
    geometric: 'Geometric sequence',
    increasing_diffs: 'Increasing differences',
    alt_add_sub: 'Alternating +/−',
    alt_doubling: 'Alternating ×2 and +n',
    interleaved_two_aps: 'Interleaved two APs',
    interleaved_mixed_poly: 'Interleaved mixed poly/linear',
    fibonacci_like: 'Fibonacci-like',
    primes: 'Prime numbers',
    polygonal: 'Polygonal numbers',
    quadratic: 'Quadratic',
    repeating_diff: 'Repeating difference pattern',
    power_steps: 'Power-shift sequence',
    digit_product: 'Digit-product sequence',
    poly_k: 'Polynomial-k',
    frac_step: 'Fraction: fixed step',
    frac_numden_pair: 'Fraction: num/den pair',
    frac_mix: 'Fraction: mixed',
    frac_combi: 'Fraction: combo',
  }
}

export default function SequenceQuizConfig() {
  const navigate = useNavigate()
  const stored = getSettings()
  const { t, language } = useI18n()

  const initialTotal = stored.sequence.totalQuestions
  const [playMode, setPlayMode] = useState<PlayMode>(initialTotal === null ? 'practice' : 'challenge')
  const [total, setTotal] = useState(typeof initialTotal === 'number' ? initialTotal : 25)
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(SEQ_TYPE_KEYS)
  )
  const [timerEnabled, setTimerEnabled] = useState(stored.sequence.timerEnabled ?? false)
  const [timerMinutes, setTimerMinutes] = useState(stored.sequence.timerMinutes ?? 15)
  const [seed, setSeed] = useState<number | null>(null)
  const [feedbackMode, setFeedbackMode] = useState<FeedbackMode>(stored.feedbackMode)
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(
    stored.sequence.difficulty ?? stored.sequence.seqDifficulty ?? 'medium'
  )
  const [askMode, setAskMode] = useState<'next' | 'missing' | 'both'>(
    stored.sequence.seqAskMode ?? 'both'
  )

  const handleFeedback = (fm: FeedbackMode) => {
    setFeedbackMode(fm)
    saveFeedbackMode(fm)
  }

  const handleStart = useCallback(() => {
    if (selected.size === 0) return

    const totalQuestions = playMode === 'practice' ? null : total
    const selectedTypes = SEQ_TYPE_KEYS.filter(key => selected.has(key))

    const session: QuizSession = {
      mode: 'sequence',
      totalQuestions,
      timerEnabled,
      timerMinutes,
      feedbackMode,
      seed,
      language,
      difficulty,
      seqTypes: selectedTypes,
      seqDifficulty: difficulty,
      seqAskMode: askMode,
    }

    saveSettings('sequence', {
      totalQuestions,
      timerEnabled,
      timerMinutes,
      difficulty,
      seqDifficulty: difficulty,
      seqAskMode: askMode,
      seqTypes: selectedTypes,
    })

    navigate('/quiz', { state: session })
  }, [selected, playMode, total, timerEnabled, timerMinutes, feedbackMode, seed, language, difficulty, askMode, navigate])

  const items = useMemo(
    () => {
      const labels = sequenceLabel(language)
      return SEQ_TYPE_KEYS.map(key => ({ id: key, label: labels[key] }))
    },
    [language]
  )

  return (
    <ConfigLayout title={t('config.sequence.title')} onStart={handleStart} canStart={selected.size > 0}>
      <div className="space-y-4">
        <CheckboxList
          title={t('config.sequenceTypes')}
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
          extra={
            <div className="space-y-2">
              <span className="text-sm text-slate-300">{t('config.askMode')}</span>
              <div className="grid grid-cols-3 gap-2">
                {(['next', 'missing', 'both'] as const).map(mode => (
                  <button
                    key={mode}
                    className={`px-2 py-1.5 rounded-lg text-xs font-medium transition-colors
                               focus:outline-none focus:ring-2 focus:ring-primary-400 ${
                      askMode === mode
                        ? 'bg-primary-700 text-white'
                        : 'bg-slate-700 text-slate-200 hover:bg-slate-600'
                    }`}
                    onClick={() => setAskMode(mode)}
                    aria-pressed={askMode === mode}
                  >
                    {t(`config.${mode}`)}
                  </button>
                ))}
              </div>
            </div>
          }
        />
      </div>
    </ConfigLayout>
  )
}
