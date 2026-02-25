/**
 * Shared layout for config pages.
 */
import type { ReactNode } from 'react'
import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useI18n } from '../i18n'
import HeaderActions from './HeaderActions'
import AppFooter from './AppFooter'

interface Props {
  title: string
  onStart: () => void
  children: ReactNode
  canStart?: boolean
}

export default function ConfigLayout({ title, onStart, children, canStart = true }: Props) {
  const navigate = useNavigate()
  const { t } = useI18n()

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey) return

      if (e.key === 'Escape') {
        e.preventDefault()
        navigate('/')
        return
      }

      if (e.key === 'Enter') {
        if (isInputTarget(e.target)) return
        if (!canStart) return
        e.preventDefault()
        onStart()
      }
    }

    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [navigate, onStart, canStart])

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col p-4">
      <div className="w-full max-w-2xl mx-auto flex-1 flex flex-col">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6 pt-2">
          <button
            className="text-slate-400 hover:text-white transition-colors p-1 rounded-lg
                       focus:outline-none focus:ring-2 focus:ring-primary-400"
            onClick={() => navigate('/')}
            aria-label={t('common.back')}
          >
            {t('common.back')}
          </button>
          <h1 className="text-xl font-bold text-white">{title}</h1>
          <div className="ml-auto">
            <HeaderActions />
          </div>
        </div>

        {/* Settings area */}
        <div className="flex-1">{children}</div>

        {/* Start button */}
        <div className="pt-6 pb-2">
          <button
            className="btn-primary w-full text-lg py-4"
            onClick={onStart}
            disabled={!canStart}
            aria-label={t('common.start')}
          >
            {t('common.start')}
          </button>
          <p className="text-center text-xs text-slate-500 mt-2 flex items-center justify-center gap-1.5">
            <span className="keycap keycap-mini">G</span>
            <span className="keycap keycap-mini">D</span>
            <span className="keycap keycap-wide keycap-mini">Enter</span>
            <span className="keycap keycap-wide keycap-mini">Esc</span>
            <span className="ml-1">{t('common.configKeys')}</span>
          </p>
        </div>
        <AppFooter />
      </div>
    </div>
  )
}

function isInputTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  if (!el) return false
  if (el.isContentEditable) return true
  return Boolean(
    el.closest(
      'input, textarea, select, button, a, [role="button"], [role="option"], [contenteditable="true"]'
    )
  )
}
