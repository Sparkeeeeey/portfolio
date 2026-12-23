import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/manrope'
import '@fontsource/jetbrains-mono/400.css'
import './index.css'
import App from './App'

const onProject = /\/projects\/[^/]+\/?$/.test(window.location.pathname)

// Coming back from a project page skips the intro and lands on the section in the link (projects by default).
const KEY = 'from-project'
let back = false
try {
  back = !onProject && sessionStorage.getItem(KEY) === '1'
  if (onProject) sessionStorage.setItem(KEY, '1')
  else sessionStorage.removeItem(KEY)
} catch {
  /* storage blocked: the intro just plays */
}
// A page restored whole by the back button never re-runs this file, so clear the mark there too.
window.addEventListener('pageshow', (e) => {
  if (!e.persisted || onProject) return
  try {
    sessionStorage.removeItem(KEY)
  } catch {
    /* nothing to clear */
  }
})
const landing = window.location.hash.slice(1)
const byBackButton = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type === 'back_forward'

// Any other load/refresh of the home page starts at the top and plays the intro, even if the URL ends in #about etc.
// (Browsers otherwise restore the old scroll position or jump to the #section, which skips the intro.)
if (!onProject) {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
  if (window.location.hash) history.replaceState(null, '', window.location.pathname + window.location.search)
  window.scrollTo(0, 0)
}

// In-page links (#projects, #about, ...) scroll smoothly without putting #... in the address bar,
// so refreshing never lands mid-page.
document.addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest?.('a[href^="#"]') as HTMLAnchorElement | null
  if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return
  const id = a.getAttribute('href')!.slice(1)
  e.preventDefault()
  if (!id) window.scrollTo({ top: 0, behavior: 'smooth' })
  else document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App skipIntro={back} />
  </StrictMode>,
)

if (back && (landing || byBackButton)) {
  const go = () => {
    const el = document.getElementById(landing || 'projects')
    if (!el) return requestAnimationFrame(go)
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 16, behavior: 'instant' })
  }
  requestAnimationFrame(go)
}
