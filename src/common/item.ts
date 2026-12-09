// Plain helpers, safe to import from client components (store.ts reads the disk).

export type Item = {
  id: string // channel id (UC…), playlist id (PL…) or video id
  type: 'channel' | 'playlist' | 'video'
  title: string
  thumb: string // channel avatar, playlist cover or video thumbnail
  channelTitle: string
  publishedAt?: string // videos only
  enabled: boolean
  name?: string // the parent's own name, shown on filter buttons instead of the YouTube title
  url?: string // the link as pasted in the dashboard
}

const RANK = { channel: 0, playlist: 1, video: 2 } as const
/** Channels, then playlists, then single videos; the parent's order is kept inside each kind. */
export const byType = (items: Item[]) => [...items].sort((a, b) => RANK[a.type] - RANK[b.type])

/** Filter-button label: the parent's name, else YouTube's title. */
export const labelOf = (i: Item) => i.name || i.title

/** Link to open the item on YouTube: the saved one, else rebuilt from the id (items added before links were saved). */
export const linkOf = (i: Item) =>
  i.url ||
  (i.type === 'channel'
    ? `https://www.youtube.com/channel/${i.id}`
    : i.type === 'playlist'
      ? `https://www.youtube.com/playlist?list=${i.id}`
      : `https://www.youtube.com/watch?v=${i.id}`)
