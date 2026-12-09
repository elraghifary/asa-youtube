import type { Metadata } from 'next'
import { Suspense } from 'react'
import LinkGate from '@/component/element/link-gate'

export const metadata: Metadata = { title: 'Watch', robots: { index: false } }

// youtube.com/watch?v=ID with youtube.com swapped for this site (other params like &t= are ignored).
async function Gate({ searchParams }: { searchParams: Promise<{ v?: string | string[] }> }) {
  const { v } = await searchParams
  const id = typeof v === 'string' ? v : ''
  return <LinkGate url={`https://www.youtube.com/watch?v=${id}`} here={`/watch?v=${id}`} />
}

export default function WatchLinkPage(props: PageProps<'/watch'>) {
  return (
    <Suspense fallback={<main className="flex-1" />}>
      <Gate searchParams={props.searchParams} />
    </Suspense>
  )
}
