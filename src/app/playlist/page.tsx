import type { Metadata } from 'next'
import { Suspense } from 'react'
import LinkGate from '@/component/element/link-gate'

export const metadata: Metadata = { title: 'Playlist', robots: { index: false } }

// youtube.com/playlist?list=ID with youtube.com swapped for this site.
async function Gate({ searchParams }: { searchParams: Promise<{ list?: string | string[] }> }) {
  const { list } = await searchParams
  const id = typeof list === 'string' ? encodeURIComponent(list) : ''
  return <LinkGate url={`https://www.youtube.com/playlist?list=${id}`} here={`/playlist?list=${id}`} />
}

export default function PlaylistLinkPage(props: PageProps<'/playlist'>) {
  return (
    <Suspense fallback={<main className="flex-1" />}>
      <Gate searchParams={props.searchParams} />
    </Suspense>
  )
}
