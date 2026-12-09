'use client'

import { Icon, MOON, SUN } from '@/component/element/icon'

export const THEME = 'asa:theme'
/** Browser bar colour for the current theme (the page background). */
export const themeColor = () => (document.documentElement.dataset.theme === 'dark' ? '#0f0f0f' : '#ffffff')

/** Light / dark switch. The theme is set before the page paints by the script in layout.tsx; this only flips it. */
export const flipTheme = () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'
  document.documentElement.dataset.theme = next
  localStorage.setItem(THEME, next)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColor())
}

export default function ThemeButton({ className = '' }: { className?: string }) {
  return (
    <button
      onClick={flipTheme}
      aria-label="Switch light or dark mode"
      className={`grid size-11 shrink-0 place-items-center rounded-full hover:bg-neutral-100 active:bg-neutral-200 ${className}`}
    >
      {/* The current theme: sun for light, moon for dark. CSS picks the icon, so it is right on the first paint. */}
      <span className="dark:hidden">
        <Icon d={SUN} />
      </span>
      <span className="hidden dark:block">
        <Icon d={MOON} />
      </span>
    </button>
  )
}
