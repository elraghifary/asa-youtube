import { cacheLife, cacheTag } from 'next/cache'
import type { Item } from '@/common/store'
import { parseLink } from '@/common/util'

export type Video = {
  id: string
  title: string
  thumb: string
  publishedAt: string
  channelId: string // allowlist item id the video came from
  channelTitle: string // the uploader, shown under the title
}

const KEY = process.env.YOUTUBE_API_KEY
const API = 'https://www.googleapis.com/youtube/v3'
const HDRS = { 'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'id,en', Cookie: 'CONSENT=YES+1' }
const thumbOf = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`
async function api(path: string, params: Record<string, string>) {
  const qs = new URLSearchParams({ ...params, key: KEY! })
  const res = await fetch(`${API}/${path}?${qs}`)
  if (!res.ok) throw new Error(`YouTube API ${path}: ${res.status} ${await res.text()}`)
  return res.json()
}

const decode = (s: string) =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
const page = (url: string) => fetch(url, { headers: HDRS }).then(r => r.text())
const meta = (html: string, re: RegExp) => html.match(re)?.[1]?.replace(/&amp;/g, '&')

/** Turns a pasted link into an allowlist item (channel, playlist or single video). */
export async function resolveLink(raw: string): Promise<Item> {
  const p = parseLink(raw)
  if (!p) throw new Error('Not a YouTube channel, playlist or video link.')

  if (p.kind === 'playlist') {
    if (KEY) {
      const pl = (await api('playlists', { part: 'snippet', id: p.id })).items?.[0]
      if (!pl) throw new Error('Playlist not found, or it is private.')
      const t = pl.snippet.thumbnails
      return {
        id: p.id,
        type: 'playlist',
        title: pl.snippet.title,
        thumb: (t.medium ?? t.high ?? t.default)?.url ?? '',
        channelTitle: pl.snippet.channelTitle,
        enabled: true
      }
    }
    const res = await fetch(`https://www.youtube.com/feeds/videos.xml?playlist_id=${p.id}`, { headers: HDRS })
    if (!res.ok) throw new Error('Playlist not found, or it is private.')
    const xml = await res.text()
    const first = xml.match(/<yt:videoId>([^<]+)/)?.[1]
    return {
      id: p.id,
      type: 'playlist',
      title: decode(xml.match(/<title>([^<]*)/)?.[1] ?? p.id),
      thumb: first ? thumbOf(first) : '',
      channelTitle: decode(xml.match(/<author>\s*<name>([^<]*)/)?.[1] ?? ''),
      enabled: true
    }
  }

  if (p.kind === 'video') {
    if (KEY) {
      const v = (await api('videos', { part: 'snippet', id: p.id })).items?.[0]
      if (!v) throw new Error('Video not found.')
      return {
        id: p.id,
        type: 'video',
        title: v.snippet.title,
        thumb: thumbOf(p.id),
        channelTitle: v.snippet.channelTitle,
        publishedAt: v.snippet.publishedAt,
        enabled: true
      }
    }
    const o = await fetch(`https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=${p.id}`)
    if (!o.ok) throw new Error('Video not found, or it can’t be played outside YouTube.')
    const { title, author_name } = await o.json()
    const date = meta(
      await page(`https://www.youtube.com/watch?v=${p.id}`),
      /itemprop="datePublished" content="([^"]+)"/
    )
    return {
      id: p.id,
      type: 'video',
      title,
      thumb: thumbOf(p.id),
      channelTitle: author_name,
      publishedAt: date && new Date(date).toISOString(),
      enabled: true
    }
  }

  const html = await page(p.url)
  const id = meta(html, /<link rel="canonical" href="https:\/\/www\.youtube\.com\/channel\/(UC[\w-]{22})"/)
  if (!id) throw new Error('Channel not found.')
  const title = meta(html, /<meta property="og:title" content="([^"]*)"/) ?? id
  return {
    id,
    type: 'channel',
    title,
    thumb: (meta(html, /<meta property="og:image" content="([^"]*)"/) ?? '').replace(/=s\d+/, '=s176'),
    channelTitle: title,
    enabled: true
  }
}

const seconds = (iso: string) => {
  const m = iso.match(/P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/)
  return m ? +(m[1] ?? 0) * 86400 + +(m[2] ?? 0) * 3600 + +(m[3] ?? 0) * 60 + +(m[4] ?? 0) : 0
}

// youtube.com/shorts/<id> answers 200 for a Short and redirects (303) for a normal video.
const isShort = async (id: string) =>
  (
    await fetch(`https://www.youtube.com/shorts/${id}`, { method: 'HEAD', redirect: 'manual', headers: HDRS }).catch(
      () => null
    )
  )?.status === 200

const MAX_PAGES = 10 // ponytail: newest 500 uploads per channel (≈20 API units); raise if a channel needs more

/**
 * Regular, embeddable videos of a channel (newest first) or a playlist (in the playlist's order). Cached for hours.
 * A channel is read through its uploads playlist (UU…), so both go the same way.
 */
export async function getListVideos(kind: 'channel' | 'playlist', id: string, title: string): Promise<Video[]> {
  'use cache'
  cacheLife('hours')
  cacheTag('videos', `videos:${id}`)

  const playlistId = kind === 'channel' ? `UU${id.slice(2)}` : id
  type Raw = { id: string; title: string; publishedAt: string; by: string; short: () => Promise<boolean> }
  let raw: Raw[] = []

  if (KEY) {
    const ids: string[] = []
    let pageToken = ''
    for (let i = 0; i < MAX_PAGES; i++) {
      const r = await api('playlistItems', {
        part: 'contentDetails',
        playlistId,
        maxResults: '50',
        ...(pageToken && { pageToken })
      })
      ids.push(...r.items.map((x: { contentDetails: { videoId: string } }) => x.contentDetails.videoId))
      if (!(pageToken = r.nextPageToken)) break
    }
    for (let i = 0; i < ids.length; i += 50) {
      const r = await api('videos', {
        part: 'snippet,contentDetails,status,liveStreamingDetails',
        id: ids.slice(i, i + 50).join(','),
        maxResults: '50'
      })
      for (const v of r.items) {
        // Drop live/upcoming, live recordings, and non-embeddable videos.
        if (v.snippet.liveBroadcastContent !== 'none' || v.liveStreamingDetails || !v.status.embeddable) continue
        const dur = seconds(v.contentDetails.duration)
        raw.push({
          id: v.id,
          title: v.snippet.title,
          publishedAt: v.snippet.publishedAt,
          by: v.snippet.channelTitle,
          short: async () => dur <= 180 && isShort(v.id)
        })
      }
    }
  } else {
    // ponytail: no API key → RSS feed, first 15 only; live recordings can't be told apart here
    const xml = await page(
      `https://www.youtube.com/feeds/videos.xml?${kind === 'channel' ? 'channel_id' : 'playlist_id'}=${id}`
    )
    raw = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => {
      const id = e.match(/<yt:videoId>([^<]+)/)![1]
      return {
        id,
        title: decode(e.match(/<title>([^<]*)/)![1]),
        publishedAt: e.match(/<published>([^<]+)/)![1],
        by: decode(e.match(/<author>\s*<name>([^<]*)/)?.[1] ?? title),
        short: () => isShort(id)
      }
    })
  }

  const shorts = await Promise.all(raw.map(v => v.short()))
  const videos = raw
    .filter((_, i) => !shorts[i])
    // channelId is the allowlist item the video came from (the playlist, for a playlist), so filters and pages group by it.
    .map(v => ({
      id: v.id,
      title: v.title,
      thumb: thumbOf(v.id),
      publishedAt: new Date(v.publishedAt).toISOString(),
      channelId: id,
      channelTitle: kind === 'channel' ? title : v.by
    }))
  return kind === 'channel' ? videos.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)) : videos
}
