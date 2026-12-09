'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { allowLink } from '@/app/parents/action/allowlist'
import type { Item } from '@/common/item'

/** Logged-in parent opened a YouTube address that isn't allowed: one tap to allow it, then back to the parents' list. */
export default function AllowItem({ item, url, kind }: { item: Item; url: string; kind: string }) {
  const router = useRouter()
  const [label, setLabel] = useState('')
  const [error, setError] = useState('')
  const [saving, start] = useTransition()
  const allow = () =>
    start(async () => {
      const r = await allowLink(url, label)
      if (r.error) setError(r.error)
      else router.replace('/parents')
    })

  return (
    <main className="mx-auto w-full max-w-md px-4 py-8">
      <h1 className="text-xl font-semibold">Allow This {kind}?</h1>
      <p className="mt-1 text-sm text-neutral-600">
        It isn’t on the allowed list yet. Once allowed, it can be watched and shows on Home.
      </p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        referrerPolicy="no-referrer"
        src={item.thumb}
        alt=""
        width={480}
        height={270}
        className={
          item.type === 'channel'
            ? 'mx-auto mt-4 size-32 rounded-full bg-neutral-200 object-cover'
            : 'mt-4 aspect-video w-full rounded-xl bg-neutral-200 object-cover'
        }
      />
      <p className={`mt-3 font-medium ${item.type === 'channel' ? 'text-center' : ''}`}>{item.title}</p>
      {item.type !== 'channel' && <p className="text-sm text-neutral-600">{item.channelTitle}</p>}
      <label htmlFor="label" className="mt-4 block text-sm font-medium">
        Label <span className="font-normal text-neutral-600">(optional)</span>
      </label>
      <input
        id="label"
        value={label}
        onChange={e => setLabel(e.target.value)}
        maxLength={60}
        placeholder="e.g. Bluey"
        className="mt-1 min-h-11 w-full rounded-lg border border-neutral-300 bg-transparent px-3 text-base outline-none focus:border-neutral-900"
      />
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
      <div className="mt-4 flex gap-2">
        <button
          onClick={allow}
          disabled={saving}
          className="min-h-11 flex-1 rounded-lg bg-neutral-900 px-4 font-medium text-white hover:bg-neutral-700 disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Allow'}
        </button>
        {/* Parents only: this page is never shown to a child, so the YouTube link can't be used to leave the app. */}
        <a
          href={url}
          className="grid min-h-11 place-items-center rounded-lg border border-neutral-300 px-4 font-medium hover:bg-neutral-100"
        >
          Back to YouTube
        </a>
        <Link
          href="/"
          className="grid min-h-11 place-items-center rounded-lg border border-neutral-300 px-4 font-medium hover:bg-neutral-100"
        >
          Cancel
        </Link>
      </div>
    </main>
  )
}
