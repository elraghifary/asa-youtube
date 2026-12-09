import type { Metadata } from 'next'
import { Suspense } from 'react'
import LinkGate from '@/component/element/link-gate'

export const metadata: Metadata = { title: 'Channel', robots: { index: false } }

// youtube.com/@name with youtube.com swapped for this site. /@name is rewritten here by proxy.ts
// (a folder named "@…" would be a Next.js parallel-route slot).
async function Gate({ params }: { params: Promise<{ name: string }> }) {
  const name = encodeURIComponent(decodeURIComponent((await params).name))
  return <LinkGate url={`https://www.youtube.com/@${name}`} here={`/@${name}`} />
}

export default function HandleLinkPage(props: PageProps<'/handle/[name]'>) {
  return (
    <Suspense fallback={<main className="flex-1" />}>
      <Gate params={props.params} />
    </Suspense>
  )
}
