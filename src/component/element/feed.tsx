'use client'

import { useEffect, useRef, useState } from 'react'
import { moreCards } from '@/app/action/library'
import type { Card } from '@/common/library'
import { SkeletonCards } from '@/component/element/skeleton'
import { CHEVRON_LEFT, CHEVRON_RIGHT, Icon } from '@/component/element/icon'
import { VideoCard } from '@/component/element/video-card'

type Chip = { id: string; title: string }

/** First page comes from the server; the next 10 are fetched whenever the bottom comes near. */
export default function Feed({
  initial,
  total: initialTotal,
  channel,
  chips = [],
  seed
}: {
  initial: Card[]
  total: number
  channel?: string
  chips?: Chip[]
  seed?: number // home: shuffle order for this visit; later pages and filters reuse it
}) {
  const [only, setOnly] = useState<string[]>([])
  // Filter row arrows: shown only on the side where more chips are hidden.
  const row = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ left: false, right: false })
  const measure = () => {
    const r = row.current
    if (r) setEdges({ left: r.scrollLeft > 1, right: r.scrollLeft + r.clientWidth < r.scrollWidth - 1 })
  }
  useEffect(() => {
    const r = row.current
    if (!r) return
    const ro = new ResizeObserver(measure)
    ro.observe(r)
    return () => ro.disconnect()
  }, [])
  const slide = (dir: 1 | -1) =>
    row.current?.scrollBy({ left: dir * row.current.clientWidth * 0.7, behavior: 'smooth' })
  const [cards, setCards] = useState(initial)
  const [total, setTotal] = useState(initialTotal)
  const [failed, setFailed] = useState(false)
  const [loading, setLoading] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  const busy = useRef(false)
  const generation = useRef(0) // ignores pages that arrive after the filter changed
  const done = cards.length >= total

  const load = async () => {
    if (busy.current || done) return
    busy.current = true
    setFailed(false)
    const gen = generation.current
    try {
      const next = await moreCards({ channel, only, seed }, cards.length)
      if (gen !== generation.current) return
      setTotal(next.total)
      setCards(c => [...c, ...next.cards.filter(n => !c.some(x => x.v.id === n.v.id))])
      if (!next.cards.length) setFailed(true) // list changed under us; stop instead of looping
    } catch {
      if (gen === generation.current) setFailed(true)
    } finally {
      if (gen === generation.current) busy.current = false
    }
  }

  const pick = async (id: string | null) => {
    const nextOnly = id === null ? [] : only.includes(id) ? only.filter(x => x !== id) : [...only, id]
    setOnly(nextOnly)
    const gen = ++generation.current
    busy.current = true
    setLoading(true)
    setFailed(false)
    try {
      const first = await moreCards({ only: nextOnly, seed }, 0)
      if (gen !== generation.current) return
      setCards(first.cards)
      setTotal(first.total)
      window.scrollTo({ top: 0 })
    } catch {
      if (gen === generation.current) setFailed(true)
    } finally {
      if (gen === generation.current) {
        busy.current = false
        setLoading(false)
      }
    }
  }

  useEffect(() => {
    if (done || failed || loading || !end.current) return
    const io = new IntersectionObserver(e => e[0].isIntersecting && load(), { rootMargin: '800px' })
    io.observe(end.current)
    return () => io.disconnect()
  })

  const chip = (on: boolean) =>
    `h-11 shrink-0 rounded-lg px-3 text-sm font-medium sm:h-8 ${on ? 'bg-neutral-900 text-white' : 'bg-neutral-100 hover:bg-neutral-200'}`

  return (
    <>
      {chips.length > 1 && (
        <div className="sticky top-[calc(3rem+env(safe-area-inset-top))] z-10 bg-white sm:top-[calc(3.5rem+env(safe-area-inset-top))]">
          <div
            ref={row}
            onScroll={measure}
            role="group"
            aria-label="Filter by channel"
            className="flex gap-3 overflow-x-auto px-3 py-3 [scrollbar-width:none] sm:px-4"
          >
            <button aria-pressed={!only.length} onClick={() => pick(null)} className={chip(!only.length)}>
              All
            </button>
            {chips.map(c => (
              <button
                key={c.id}
                aria-pressed={only.includes(c.id)}
                onClick={() => pick(c.id)}
                className={`${chip(only.includes(c.id))} max-w-56 truncate`}
              >
                {c.title}
              </button>
            ))}
          </div>
          {edges.left && (
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center bg-gradient-to-r from-white from-60% pr-10 pl-1 sm:pl-2">
              <button
                aria-label="Show previous filters"
                onClick={() => slide(-1)}
                className="pointer-events-auto grid size-10 place-items-center rounded-full hover:bg-neutral-100"
              >
                <Icon d={CHEVRON_LEFT} />
              </button>
            </div>
          )}
          {edges.right && (
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center bg-gradient-to-l from-white from-60% pr-1 pl-10 sm:pr-2">
              <button
                aria-label="Show more filters"
                onClick={() => slide(1)}
                className="pointer-events-auto grid size-10 place-items-center rounded-full hover:bg-neutral-100"
              >
                <Icon d={CHEVRON_RIGHT} />
              </button>
            </div>
          )}
        </div>
      )}
      <div
        aria-busy={loading}
        className={`grid gap-x-4 sm:grid-cols-2 sm:px-4 lg:grid-cols-3 ${loading ? 'opacity-50' : ''}`}
      >
        {cards.map(c => (
          <VideoCard key={c.v.id} v={c.v} avatar={c.avatar} />
        ))}
      </div>
      {!cards.length && !loading && (
        <p className="p-6 text-center text-neutral-600">No videos from these channels yet.</p>
      )}
      {!done && (
        <div ref={end}>
          {failed ? (
            <div className="grid place-items-center pb-8">
              <button
                onClick={load}
                className="h-11 rounded-full bg-neutral-100 px-5 text-sm font-medium hover:bg-neutral-200"
              >
                Load More
              </button>
            </div>
          ) : (
            // Next page on its way: placeholder cards continue the grid.
            <div
              aria-busy="true"
              aria-label="Loading more videos"
              className="grid gap-x-4 sm:grid-cols-2 sm:px-4 lg:grid-cols-3"
            >
              <SkeletonCards count={3} />
            </div>
          )}
        </div>
      )}
    </>
  )
}
