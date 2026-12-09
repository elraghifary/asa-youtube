'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import SearchBox from '@/component/element/search-box'
import { Icon, LOCK, LOGOUT } from '@/component/element/icon'
import ThemeButton from '@/component/element/theme-button'
import { logout } from '@/app/parents/login/action/auth'

const Logo = () => (
  <span className="flex items-center gap-2">
    {/* Red play button, YouTube style */}
    <svg viewBox="0 0 29 20" width={29} height={20} aria-hidden>
      <rect width="29" height="20" rx="5.6" fill="#ff0033" />
      <path d="M11.5 5.7v8.6l7.4-4.3z" fill="#fff" />
    </svg>
    <span className="whitespace-nowrap text-xl font-semibold tracking-tighter">Asa YouTube</span>
  </span>
)

export default function Header() {
  const path = usePathname()
  const q = useSearchParams().get('q') ?? ''

  return (
    <header
      className="sticky top-0 z-20 flex h-12 shrink-0 items-center bg-white px-3 pt-[env(safe-area-inset-top)] box-content sm:h-14 sm:px-4" /* YouTube: 48px / 12px on phones, 56px / 16px on desktop */
    >
      {/* Touch screens on the results page: the search bar takes the whole navbar instead (SearchBox). */}
      <Link href="/" aria-label="Home" className={`shrink-0 ${path === '/search' ? 'hidden desktop:block' : ''}`}>
        <Logo />
      </Link>
      {/* Search everywhere but the dashboard. */}
      {!path.startsWith('/parents') && (
        <SearchBox key={path === '/search' ? q : 'box'} initial={path === '/search' ? q : ''} />
      )}
      {!path.startsWith('/parents') && (
        // Parents' dashboard (asks for the parent password).
        <Link
          href="/parents"
          aria-label="Parents"
          title="Parents"
          className="ml-1 grid size-11 shrink-0 place-items-center rounded-full hover:bg-neutral-100 active:bg-neutral-200"
        >
          <Icon d={LOCK} />
        </Link>
      )}
      {path === '/parents' && (
        <form action={logout} className="ml-auto">
          <button
            aria-label="Log Out"
            title="Log Out"
            className="grid size-11 place-items-center rounded-full hover:bg-neutral-100 active:bg-neutral-200"
          >
            <Icon d={LOGOUT} />
          </button>
        </form>
      )}
      <ThemeButton className={`-mr-2 ${path === '/parents/login' ? 'ml-auto' : ''}`} />
    </header>
  )
}
