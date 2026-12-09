import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { cardsOf, getLibrary, PAGE } from '@/common/library'
import LinkGate from '@/component/element/link-gate'
import Feed from '@/component/element/feed'
import Skeleton from '@/component/element/skeleton'
import { Avatar } from '@/component/element/video-card'

async function Channel({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const lib = await getLibrary()
  const at = lib.items.findIndex(i => i.id === id && i.type !== 'video')
  if (at < 0) {
    // youtube.com/channel/UC… with youtube.com swapped for this site: offer to allow it (parents only).
    if (/^UC[\w-]{22}$/.test(id))
      return <LinkGate url={`https://www.youtube.com/channel/${id}`} here={`/channel/${id}`} />
    notFound() // only allowlisted channels and playlists
  }
  const ch = lib.items[at]
  const videos = lib.groups[at]

  return (
    <main className="mx-auto w-full max-w-7xl">
      <div className="flex items-center gap-4 px-4 py-5">
        {ch.type === 'playlist' ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            referrerPolicy="no-referrer"
            src={ch.thumb}
            alt=""
            width={128}
            height={72}
            className="aspect-video w-32 shrink-0 rounded-xl bg-neutral-200 object-cover"
          />
        ) : (
          <Avatar src={ch.thumb} name={ch.title} size={72} />
        )}
        <div className="min-w-0">
          <h1 className="text-2xl font-bold leading-tight">{ch.title}</h1>
          <p className="mt-1 text-sm text-neutral-600">
            {ch.type === 'playlist' && `Playlist · ${ch.channelTitle} · `}
            {videos.length} {videos.length === 1 ? 'video' : 'videos'}
          </p>
        </div>
      </div>
      <h2 className="border-b border-neutral-200 px-4 pb-2 text-sm font-medium">
        <span className="border-b-2 border-neutral-900 pb-2">Videos</span>
      </h2>
      {videos.length === 0 && <p className="p-6 text-center text-neutral-600">No videos to show from here yet.</p>}
      <div className="pt-4">
        <Feed initial={cardsOf(lib, { channel: id }).slice(0, PAGE)} total={videos.length} channel={id} />
      </div>
    </main>
  )
}

export default function ChannelPage(props: PageProps<'/channel/[id]'>) {
  return (
    <Suspense fallback={<Skeleton />}>
      <Channel params={props.params} />
    </Suspense>
  )
}
