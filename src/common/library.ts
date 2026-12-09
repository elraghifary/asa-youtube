import { getAllowlist, type Item } from '@/common/store'
import { fairShuffle } from '@/common/util'
import { getListVideos, type Video } from '@/common/youtube'

export type Library = { items: Item[]; groups: Video[][] }

/** Enabled allowlist items in dashboard order, each with its videos (channel: newest first; playlist: its own order). */
export async function getLibrary(): Promise<Library> {
  const items = (await getAllowlist()).filter(i => i.enabled)
  const groups = await Promise.all(
    items.map(async i =>
      i.type !== 'video'
        ? getListVideos(i.type, i.id, i.title).catch(e => (console.error(e), [] as Video[]))
        : [
            {
              id: i.id,
              title: i.title,
              thumb: i.thumb,
              publishedAt: i.publishedAt ?? '',
              channelId: i.id,
              channelTitle: i.channelTitle
            }
          ]
    )
  )
  return { items, groups }
}

/** First copy wins: a video on two lists keeps the first list (dashboard order) as its home. */
const dedupe = (vs: Video[]) => {
  const seen = new Set<string>()
  return vs.filter(v => !seen.has(v.id) && !!seen.add(v.id))
}
const newest = (vs: Video[]) => vs.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))

/** Home feed: everything, newest first. */
export const feedOf = (lib: Library) => newest(dedupe(lib.groups.flat()))

/** Watch order: per allowlist item in dashboard order; oldest → newest inside a channel, the playlist's own order inside a playlist. */

/** Channels and playlists: the things the filters and list pages are about. */
export const listsOf = (lib: Library) => lib.items.filter(i => i.type !== 'video')

export type Card = { v: Video; avatar?: { src?: string; href?: string } }
/** channel: one channel's page. only: home feed limited to these allowlist ids (empty = everything). seed: home feed shuffled with this seed. */
export type Scope = { channel?: string; only?: string[]; seed?: number }
export const PAGE = 12 // fills whole rows at 1, 2 and 3 columns

/** Cards for the home feed or one allowlisted channel's page; [] for anything not on the list. */
export function cardsOf(lib: Library, { channel, only = [], seed }: Scope): Card[] {
  if (channel) {
    const at = lib.items.findIndex(i => i.id === channel && i.type !== 'video')
    return at < 0 ? [] : lib.groups[at].map(v => ({ v }))
  }
  const channels = new Map(lib.items.map(i => [i.id, i]))
  // Filter by membership, before dedupe, so a video on both a channel and a playlist shows under either filter.
  const picked = only.length ? lib.groups.filter((_, k) => only.includes(lib.items[k].id)) : lib.groups
  return (seed === undefined ? newest(dedupe(picked.flat())) : fairShuffle(picked, seed)).map(v => {
    const ch = channels.get(v.channelId)
    return { v, avatar: ch && ch.type !== 'video' ? { src: ch.thumb, href: `/channel/${ch.id}` } : { src: undefined } }
  })
}
