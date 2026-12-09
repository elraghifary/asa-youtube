'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { formatDate, searchVideos } from '@/common/util'
import type { Video } from '@/common/youtube'
import Skeleton from '@/component/element/skeleton'
import { Avatar } from '@/component/element/video-card'
import { loadIndex } from '@/common/search'

/** YouTube-style results: full-width cards on a phone, thumbnail-left rows on wider screens. */
export default function Results() {
  const q = useSearchParams().get('q') ?? ''
  const [data, setData] = useState<{ videos: Video[]; avatars: Record<string, string> } | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    loadIndex().then(setData, () => setFailed(true))
  }, [])

  if (failed)
    return (
      <p className="p-6 text-center text-neutral-600">Couldn’t load videos. Check your connection and try again.</p>
    )
  if (!data) return <Skeleton />

  const hits = searchVideos(data.videos, q).slice(0, 100)
  return (
    <main className="mx-auto w-full max-w-5xl pt-3 sm:px-4 sm:pt-4">
      <h1 className="sr-only">Search results for “{q}”</h1>
      {!hits.length && (
        <div className="p-6 text-center">
          <p className="font-medium">No results for “{q}”</p>
          <p className="mt-1 text-sm text-neutral-600">Only videos from the allowed list can be found.</p>
        </div>
      )}
      <ul>
        {hits.map(v => (
          <li key={v.id} className="pb-5 sm:pb-4">
            <Link href={`/watch/${v.id}`} className="flex flex-col gap-3 sm:flex-row sm:gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                referrerPolicy="no-referrer"
                src={v.thumb}
                alt=""
                width={360}
                height={202}
                loading="lazy"
                className="aspect-video w-full shrink-0 bg-neutral-200 object-cover sm:w-[360px] sm:rounded-xl"
              />
              <div className="flex min-w-0 gap-3 px-3 sm:px-0">
                <span className="sm:hidden">
                  <Avatar src={data.avatars[v.channelId]} name={v.channelTitle} />
                </span>
                <div className="min-w-0">
                  <h3 className="line-clamp-2 text-[15px] leading-5 font-medium sm:text-lg sm:leading-6">{v.title}</h3>
                  <p className="mt-1 text-xs text-neutral-600">
                    <span className="sm:hidden">{v.channelTitle} · </span>
                    {formatDate(v.publishedAt)}
                  </p>
                  <p className="mt-3 hidden items-center gap-2 text-xs text-neutral-600 sm:flex">
                    <Avatar src={data.avatars[v.channelId]} name={v.channelTitle} size={24} />
                    {v.channelTitle}
                  </p>
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  )
}
