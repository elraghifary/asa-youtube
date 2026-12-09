import type { Metadata } from 'next'
import { Suspense } from 'react'
import LinkGate from '@/component/element/link-gate'

export const metadata: Metadata = { title: 'Channel', robots: { index: false } }

// Old-style youtube.com/user/name channel link with youtube.com swapped for this site.
async function Gate({ params }: { params: Promise<{ name: string }> }) {
  const name = encodeURIComponent(decodeURIComponent((await params).name))
  return <LinkGate url={`https://www.youtube.com/user/${name}`} here={`/user/${name}`} />
}

export default function Page(props: PageProps<'/user/[name]'>) {
  return (
    <Suspense fallback={<main className="flex-1" />}>
      <Gate params={props.params} />
    </Suspense>
  )
}
