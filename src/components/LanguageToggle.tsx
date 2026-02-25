import { useI18n } from '../i18n'

export default function LanguageToggle() {
  const { language, toggleLanguage } = useI18n()
  const isDutch = language === 'nl'

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600
                 text-base text-slate-200 flex items-center justify-center
                 focus:outline-none focus:ring-2 focus:ring-primary-400"
      aria-label={isDutch ? 'Switch language to English' : 'Verander taal naar Nederlands'}
      title={isDutch ? 'English' : 'Nederlands'}
    >
      <span aria-hidden>{isDutch ? '🇳🇱' : '🇬🇧'}</span>
    </button>
  )
}
