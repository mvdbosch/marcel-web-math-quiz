import { APP_CONFIG } from '../config/appConfig'
import { useI18n } from '../i18n'
import LanguageToggle from './LanguageToggle'

function openExternal(url: string) {
  window.open(url, '_blank', 'noopener,noreferrer')
}

export default function HeaderActions() {
  const { t } = useI18n()

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600
                   text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-primary-400"
        onClick={() => openExternal(APP_CONFIG.links.aboutUrl)}
      >
        {t('common.about')}
      </button>
      <button
        type="button"
        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600
                   text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-primary-400"
        onClick={() => openExternal(APP_CONFIG.links.helpUrl)}
      >
        {t('common.help')}
      </button>
      <LanguageToggle />
    </div>
  )
}
