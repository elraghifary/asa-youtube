import type { Metadata } from 'next'
import { labelOf } from '@/common/store'
import { randomInt } from 'node:crypto'
import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { getLibrary, listsOf } from '@/common/library'
import { fairShuffle } from '@/common/util'
import Player from '@/app/watch/[id]/component/player'

// Tab / search title: the video's own title ("… · Asa YouTube" via the layout's template).
export async function generateMetadata({ params }: PageProps<'/watch/[id]'>): Promise<Metadata> {
  const { id } = await params
  const v = (await getLibrary()).groups.flat().find(x => x.id === id)
  return v ? { title: v.title, openGraph: { title: v.title, images: [v.thumb] } } : {}
}

async function Watch({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  await connection() // fresh random play order per visit
  const lib = await getLibrary()
  const start = lib.groups.flat().find(v => v.id === id)
  if (!start) notFound() // only allowlisted videos play
  // Next video: random, every list an equal share, counted from the video just opened
  // (otherwise a video deep in a big list would only be followed by that list).
  const sequence = [
    start,
    ...fairShuffle(
      lib.groups.map(g => g.filter(v => v.id !== id)),
      randomInt(2 ** 31 - 1)
    )
  ]
  const avatars = Object.fromEntries(lib.items.filter(i => i.type === 'channel').map(i => [i.id, i.thumb]))
  const lists = listsOf(lib).map(i => ({
    id: i.id,
    title: labelOf(i),
    ids: lib.groups[lib.items.indexOf(i)].map(v => v.id)
  }))
  return <Player startId={id} sequence={sequence} avatars={avatars} lists={lists} />
}

export default function WatchPage(props: PageProps<'/watch/[id]'>) {
  return (
    <Suspense fallback={<div className="aspect-video w-full bg-black" />}>
      <Watch params={props.params} />
    </Suspense>
  )
}
