import type { Video } from '@/common/youtube'

const ID = '[\\w-]{11}'

export type Parsed = { kind: 'video'; id: string } | { kind: 'playlist'; id: string } | { kind: 'channel'; url: string }

export function parseLink(raw: string): Parsed | null {
  let u: URL
  try {
    u = new URL(raw.trim().startsWith('http') ? raw.trim() : `https://${raw.trim()}`)
  } catch {
    return null
  }
  const host = u.hostname.replace(/^(www\.|m\.|music\.)/, '')
  if (host === 'youtu.be') {
    const id = u.pathname.slice(1, 12)
    return new RegExp(`^${ID}$`).test(id) ? { kind: 'video', id } : null
  }
  if (host !== 'youtube.com') return null
  const v = u.searchParams.get('v')
  if (u.pathname === '/watch' && v && new RegExp(`^${ID}$`).test(v)) return { kind: 'video', id: v }
  // A playlist page. (A video opened from a playlist, watch?v=…&list=…, stays a single video.)
  const list = u.searchParams.get('list')
  if (u.pathname === '/playlist' && list && /^[\w-]{10,}$/.test(list)) return { kind: 'playlist', id: list }
  const vid = u.pathname.match(new RegExp(`^/(?:shorts|live|embed)/(${ID})`))
  if (vid) return { kind: 'video', id: vid[1] }
  const ch = u.pathname.match(/^\/(@[^/]+|channel\/UC[\w-]{22}|c\/[^/]+|user\/[^/]+)/)
  return ch ? { kind: 'channel', url: `https://www.youtube.com/${ch[1]}` } : null
}

/** Next videos after `current`, skipping watched ones; wraps around. Watched ones are used only if nothing else is left. */
export function upNext(seq: Video[], current: string, watched: Set<string>, n: number): Video[] {
  const at = seq.findIndex(v => v.id === current)
  const rest = [...seq.slice(at + 1), ...seq.slice(0, Math.max(at, 0))].filter(v => v.id !== current)
  const fresh = rest.filter(v => !watched.has(v.id))
  return (fresh.length ? fresh : rest).slice(0, n)
}

export const formatDate = (iso: string) =>
  iso
    ? new Intl.DateTimeFormat('en-US', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'Asia/Jakarta'
      }).format(new Date(iso))
    : ''

/** Same seed → same order, so every page of a shuffled feed lines up. (mulberry32 + Fisher–Yates) */
export function shuffle<T>(xs: T[], seed: number): T[] {
  let a = seed >>> 0
  const rand = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const out = [...xs]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')

/** Videos whose title or channel contains every word of the query, case and accents ignored. Title hits first. */
export function searchVideos<T extends { title: string; channelTitle: string }>(videos: T[], query: string): T[] {
  const words = fold(query).split(/\s+/).filter(Boolean)
  if (!words.length) return []
  const hits = videos.filter(v => {
    const text = fold(`${v.title} ${v.channelTitle}`)
    return words.every(w => text.includes(w))
  })
  const inTitle = (v: T) => words.every(w => fold(v.title).includes(w))
  return [...hits.filter(inTitle), ...hits.filter(v => !inTitle(v))]
}

/**
 * Random order where every group gets an equal share: each round takes one random video from every
 * group that still has some, in a fresh random group order. A video in several groups counts once.
 */
export function fairShuffle<T extends { id: string }>(groups: T[][], seed: number): T[] {
  const pools = groups.map((g, i) => shuffle(g, seed + i + 1))
  const seen = new Set<string>()
  const out: T[] = []
  for (let round = 0; pools.some(p => p.length); round++)
    for (const pool of shuffle(pools, seed - round - 1)) {
      let v = pool.pop()
      while (v && seen.has(v.id)) v = pool.pop()
      if (!v) continue
      seen.add(v.id)
      out.push(v)
    }
  return out
}
