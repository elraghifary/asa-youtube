'use client'

import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'
import { searchVideos } from '@/common/util'
import type { Video } from '@/common/youtube'
import { BACK, CLOSE, HISTORY, Icon, SEARCH } from '@/component/element/icon'
import { loadIndex, readRecent, removeRecent, saveRecent } from '@/common/search'

/**
 * YouTube-style search. Desktop: a box in the middle of the header with a dropdown.
 * Phone: a search icon that opens a full-screen search page. Both show recent searches while empty
 * and matching titles while typing. Matching runs in the browser over the allowlisted videos only.
 */
export default function SearchBox({ initial = '' }: { initial?: string }) {
  const router = useRouter()
  const [q, setQ] = useState(initial)
  const [open, setOpen] = useState(false) // phone: full-screen search
  const [focused, setFocused] = useState(false) // desktop: dropdown
  const [recent, setRecent] = useState<string[]>([])
  const [videos, setVideos] = useState<Video[]>([])
  const desk = useRef<HTMLInputElement>(null)

  const start = () => {
    setRecent(readRecent())
    loadIndex()
      .then(r => setVideos(r.videos))
      .catch(() => {}) // no suggestions offline; submitting still works
  }
  const submit = (term: string) => {
    term = term.trim()
    if (!term) return
    saveRecent(term)
    setQ(term)
    setOpen(false)
    setFocused(false)
    desk.current?.blur()
    router.push(`/search?q=${encodeURIComponent(term)}`)
  }

  // Typing: matching recent searches first (like YouTube), then matching video titles. Empty: all recent searches.
  // Each row shows the thumbnail of its best match on the right, when there is one.
  const thumbOf = (term: string) => searchVideos(videos, term)[0]?.thumb
  const typed = q.trim()
  const recentRows = (typed ? recent.filter(t => searchVideos([{ title: t, channelTitle: '' }], typed).length) : recent)
    .slice(0, typed ? 4 : 15)
    .map(t => ({ t, recent: true, thumb: thumbOf(t) }))
  const taken = new Set(recentRows.map(r => r.t.toLowerCase()))
  const titleRows = typed
    ? [...new Map(searchVideos(videos, typed).map((v: Video) => [v.title, v.thumb])).entries()]
        .filter(([t]) => !taken.has(t.toLowerCase()))
        .slice(0, 10 - recentRows.length)
        .map(([t, thumb]) => ({ t, recent: false, thumb }))
    : []
  const rows = [...recentRows, ...titleRows]

  const list = (
    <ul role="listbox" aria-label={q.trim() ? 'Suggestions' : 'Recent searches'}>
      {rows.map(({ t, recent: isRecent, thumb }) => (
        // Touch screens: a recent search swipes left (native scroll snap) to show the remove button, like iOS lists.
        <li
          key={t}
          className={`group flex items-center hover:bg-neutral-100 ${isRecent ? '[@media(hover:none)]:snap-x [@media(hover:none)]:snap-mandatory [@media(hover:none)]:overflow-x-auto [@media(hover:none)]:[scrollbar-width:none]' : ''}`}
        >
          <button
            role="option"
            aria-selected={false}
            onMouseDown={e => e.preventDefault()} // keep the desktop box focused until the click lands
            onClick={() => submit(t)}
            className={`flex min-h-11 min-w-0 flex-1 items-center gap-4 py-1 pr-4 pl-4 text-left ${isRecent ? '[@media(hover:hover)]:group-hover:pr-1 [@media(hover:none)]:min-w-full [@media(hover:none)]:snap-start' : ''}`}
          >
            <span className="shrink-0 text-neutral-600">
              <Icon d={isRecent ? HISTORY : SEARCH} size={20} />
            </span>
            <span className="line-clamp-2 min-w-0 flex-1 text-[15px]">{t}</span>
            {thumb && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                referrerPolicy="no-referrer"
                src={thumb}
                alt=""
                width={64}
                height={36}
                loading="lazy"
                className="aspect-video w-12 shrink-0 rounded-md desktop:w-16 bg-neutral-200 object-cover"
              />
            )}
          </button>
          {isRecent && (
            <button
              aria-label={`Remove “${t}” from recent searches`}
              onMouseDown={e => e.preventDefault()}
              onClick={() => (removeRecent(t), setRecent(readRecent()))}
              className="grid shrink-0 place-items-center overflow-hidden [@media(hover:hover)]:h-11 [@media(hover:hover)]:w-0 [@media(hover:hover)]:text-neutral-500 [@media(hover:hover)]:hover:text-neutral-900 [@media(hover:hover)]:group-hover:w-8 [@media(hover:hover)]:focus-visible:w-11 [@media(hover:none)]:w-16 [@media(hover:none)]:self-stretch [@media(hover:none)]:snap-end [@media(hover:none)]:bg-red-600 [@media(hover:none)]:text-[#fff]" /* mouse: appears on hover; touch: hidden off the right edge until swiped */
            >
              <Icon d={CLOSE} size={18} />
            </button>
          )}
        </li>
      ))}
    </ul>
  )

  const form = (props: { auto?: boolean; className: string; inputRef?: React.Ref<HTMLInputElement> }) => (
    <form
      role="search"
      className={props.className}
      onSubmit={e => {
        e.preventDefault()
        submit(q)
      }}
    >
      <input
        ref={props.inputRef}
        type="search"
        enterKeyHint="search"
        autoFocus={props.auto}
        value={q}
        onChange={e => setQ(e.target.value)}
        onFocus={e => {
          setFocused(true)
          start()
          // Keep what was searched and put the cursor after the last letter (some phones select it all instead).
          const el = e.currentTarget
          requestAnimationFrame(() => el.setSelectionRange(el.value.length, el.value.length))
        }}
        onBlur={() => setFocused(false)}
        onKeyDown={e => e.key === 'Escape' && (setOpen(false), desk.current?.blur())}
        placeholder="Search"
        aria-label="Search videos"
        className="h-10 min-w-0 flex-1 rounded-l-full border border-neutral-300 pr-11 pl-4 text-base outline-none focus:border-blue-700 [&::-webkit-search-cancel-button]:hidden"
      />
      {q && (
        <button
          type="button"
          onMouseDown={e => e.preventDefault()}
          onClick={() => setQ('')}
          aria-label="Clear search"
          className="-ml-11 grid size-11 shrink-0 place-items-center text-neutral-600"
        >
          <Icon d={CLOSE} size={20} />
        </button>
      )}
      <button
        aria-label="Search"
        className="grid h-10 w-16 shrink-0 place-items-center rounded-r-full border border-l-0 border-neutral-300 bg-neutral-50 hover:bg-neutral-100"
      >
        <Icon d={SEARCH} />
      </button>
    </form>
  )

  return (
    <>
      {/* Mouse and keyboard: box in the header with a dropdown. */}
      <div className="relative mx-auto hidden w-full min-w-0 max-w-[732px] px-4 desktop:block lg:mr-[calc(50%-450px)] lg:ml-auto">
        {form({ className: 'flex', inputRef: desk })}
        {focused && rows.length > 0 && (
          <div className="absolute top-full right-[5rem] left-4 z-30 mt-1 rounded-xl border border-neutral-200 bg-white py-2 shadow-lg">
            {list}
          </div>
        )}
      </div>

      {/* Touch screens (phones upright or sideways, tablets): icon, then a full-screen search, like the YouTube app. */}
      {initial ? (
        // Results page: the navbar stays a search bar showing the query, like the YouTube app. Tap it to search again.
        <div className="flex min-w-0 flex-1 items-center gap-1 desktop:hidden">
          <button
            onClick={() => (window.history.length > 1 ? router.back() : router.push('/'))}
            aria-label="Back"
            className="-ml-2 grid size-11 shrink-0 place-items-center rounded-full active:bg-neutral-200"
          >
            <Icon d={BACK} />
          </button>
          <div className="flex h-10 min-w-0 flex-1 items-center rounded-full bg-neutral-100">
            <button
              onClick={() => (setQ(initial), setOpen(true), start())}
              /* always the search shown, even after ✕ then Back */ aria-label={`Search: ${initial}`}
              className="h-full min-w-0 flex-1 truncate pl-4 text-left text-base"
            >
              {initial}
            </button>
            {/* ✕: start a new search with an empty box. */}
            <button
              onClick={() => (setQ(''), setOpen(true), start())}
              aria-label="Clear search"
              className="grid h-10 w-11 shrink-0 place-items-center text-neutral-600"
            >
              <Icon d={CLOSE} size={20} />
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => (setOpen(true), start())}
          aria-label="Search"
          className="ml-auto grid size-11 place-items-center rounded-full active:bg-neutral-200 desktop:hidden"
        >
          <Icon d={SEARCH} />
        </button>
      )}
      {open && (
        <div
          role="dialog"
          aria-label="Search"
          className="fixed inset-0 z-50 flex flex-col bg-white pt-[env(safe-area-inset-top)] desktop:hidden"
        >
          <div
            className="flex h-12 shrink-0 items-center gap-1 px-3 sm:h-14 sm:px-4" /* same box as the navbar bar it replaces */
          >
            <button
              onClick={() => setOpen(false)}
              aria-label="Back"
              className="-ml-2 grid size-11 shrink-0 place-items-center rounded-full active:bg-neutral-200"
            >
              <Icon d={BACK} />
            </button>
            {form({
              auto: true,
              className:
                'flex min-w-0 flex-1 items-center [&_input]:rounded-full [&_input]:border-0 [&_input]:bg-neutral-100 [&>button:last-child]:hidden'
            })}
          </div>
          <div className="flex-1 overflow-y-auto">{list}</div>
        </div>
      )}
    </>
  )
}
