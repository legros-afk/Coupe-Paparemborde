import { useEffect, useState } from 'react'
import { resolveTheme } from '../utils/theme'

const root = document.documentElement

export default function ThemeToggle({ className = '' }) {
  const [theme, setTheme] = useState(root.dataset.theme)
  const dark = theme === 'dark'

  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme: dark)')
    function sync() {
      root.dataset.theme = resolveTheme(root.dataset.preference, media.matches)
      setTheme(root.dataset.theme)
    }
    sync()
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])

  function toggle() {
    const next = dark ? 'light' : 'dark'
    root.dataset.preference = root.dataset.theme = next
    setTheme(next)
    try { localStorage.setItem('coupe-theme', next) } catch { /* Keep the in-memory choice. */ }
  }

  return (
    <button type="button" aria-label="Mode sombre" aria-pressed={dark} onClick={toggle}
      title={dark ? 'Passer au mode clair' : 'Passer au mode sombre'}
      className={`grid place-items-center rounded-xl min-w-11 min-h-11 hover:bg-creme-mid ${className}`}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        {dark ? <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" /></>
          : <path d="M21 14A9 9 0 0 1 10 3a8 8 0 0 0 11 11Z" />}
      </svg>
    </button>
  )
}
