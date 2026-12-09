import type { Metadata } from 'next'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { byType, readAllowlist } from '@/common/store'
import AllowedList from '@/app/parents/component/allowed-list'

export const metadata: Metadata = { title: 'Dashboard', robots: { index: false } }

async function List() {
  await connection()
  return <AllowedList initial={byType(await readAllowlist())} />
}

export default function ParentsPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-6">
      <h1 className="text-xl font-semibold">Allowed List</h1>
      <p className="mt-1 text-sm text-neutral-600">
        Paste a YouTube channel, playlist or video link. The player only shows the checked items, in this order.
      </p>
      <Suspense fallback={<p className="mt-6 text-sm text-neutral-500">Loading…</p>}>
        <List />
      </Suspense>
    </main>
  )
}
