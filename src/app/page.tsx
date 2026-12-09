import { labelOf } from '@/common/store'
import { randomInt } from 'node:crypto'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { cardsOf, getLibrary, listsOf, PAGE } from '@/common/library'
import Feed from '@/component/element/feed'
import Skeleton from '@/component/element/skeleton'

async function Home() {
  await connection() // a fresh shuffle on every visit, so this part renders per request
  const seed = randomInt(2 ** 31 - 1)
  const lib = await getLibrary()
  const feed = cardsOf(lib, { seed })
  const chips = listsOf(lib).map(i => ({ id: i.id, title: labelOf(i) }))

  if (!feed.length)
    return (
      <main className="grid flex-1 place-items-center p-6 text-center">
        <div>
          <h1 className="text-lg font-semibold">No Videos Yet</h1>
          <p className="mt-1 text-neutral-600">Add a channel or video link in the dashboard.</p>
        </div>
      </main>
    )

  return (
    <main className="mx-auto w-full max-w-7xl">
      <h1 className="sr-only">Home</h1>
      <Feed initial={feed.slice(0, PAGE)} total={feed.length} chips={chips} seed={seed} />
    </main>
  )
}

export default function HomePage() {
  return (
    <Suspense fallback={<Skeleton chips />}>
      <Home />
    </Suspense>
  )
}
