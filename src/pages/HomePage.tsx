import { useNavigate } from 'react-router-dom'
import { useEffect } from 'react'
import HeaderActions from '../components/HeaderActions'
import AppFooter from '../components/AppFooter'
import { useI18n } from '../i18n'
import type { QuizMode } from '../types'

interface MenuItem {
  num: number
  icon: string
  titleKey: string
  subKey: string
  path: string
  mode: QuizMode
}

const MENU_ITEMS: MenuItem[] = [
  { num: 1, icon: '➗', titleKey: 'menu.basic.title', subKey: 'menu.basic.sub', path: '/basis', mode: 'basic' },
  { num: 2, icon: '📐', titleKey: 'menu.advanced.title', subKey: 'menu.advanced.sub', path: '/gevorderd', mode: 'advanced' },
  { num: 3, icon: '½%', titleKey: 'menu.fractions.title', subKey: 'menu.fractions.sub', path: '/breuken', mode: 'fractions' },
  { num: 4, icon: '🔢', titleKey: 'menu.sequence.title', subKey: 'menu.sequence.sub', path: '/reeksen', mode: 'sequence' },
  { num: 5, icon: '🎯', titleKey: 'menu.mixed.title', subKey: 'menu.mixed.sub', path: '/uitdaging', mode: 'mixed' },
]

export default function HomePage() {
  const navigate = useNavigate()
  const { t } = useI18n()

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const n = parseInt(e.key, 10)
      if (n >= 1 && n <= MENU_ITEMS.length) {
        navigate(MENU_ITEMS[n - 1].path)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [navigate])

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-xl">
        <div className="flex justify-end mb-4">
          <HeaderActions />
        </div>

        <div className="text-center mb-8">
          <img
            src="/favicon.svg"
            alt=""
            aria-hidden
            className="w-16 h-16 mx-auto mb-4 select-none"
          />
          <h1 className="text-3xl font-bold text-white">{t('app.title')}</h1>
          <p className="text-slate-400 mt-2 text-sm">{t('menu.subtitle')}</p>
        </div>

        <nav aria-label="Main menu">
          <ul className="space-y-3">
            {MENU_ITEMS.map(item => (
              <li key={item.mode}>
                <button
                  className="w-full text-left card hover:bg-slate-700 transition-colors duration-150
                             focus:outline-none focus:ring-2 focus:ring-primary-400
                             flex items-center gap-4 group"
                  onClick={() => navigate(item.path)}
                  aria-label={`${item.num}. ${t(item.titleKey)}: ${t(item.subKey)}`}
                >
                  <span className="flex-shrink-0 w-9 h-9 bg-primary-700 group-hover:bg-primary-600
                                   rounded-lg flex items-center justify-center font-bold text-lg
                                   transition-colors duration-150 text-white">
                    {item.num}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-white flex items-center gap-2">
                      <span aria-hidden>{item.icon}</span>
                      <span>{t(item.titleKey)}</span>
                    </div>
                    <div className="text-slate-400 text-sm">{t(item.subKey)}</div>
                  </div>
                  <span className="ml-auto text-slate-600 group-hover:text-slate-400 transition-colors">›</span>
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <p className="text-center text-slate-600 text-xs mt-8">
          {t('menu.hotkeys')}
        </p>
        <AppFooter />
      </div>
    </div>
  )
}
