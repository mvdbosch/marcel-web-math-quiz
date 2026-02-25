import { APP_CONFIG } from '../config/appConfig'

export default function AppFooter() {
  return (
    <footer className="pt-6 pb-2 text-center text-xs text-slate-500">
      <span>Copyright {APP_CONFIG.copyright.year} {APP_CONFIG.copyright.owner}</span>{' '}
      <a
        href={APP_CONFIG.links.homepageUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="text-slate-400 hover:text-slate-200 underline underline-offset-2"
      >
        www.marcel.im
      </a>
    </footer>
  )
}
