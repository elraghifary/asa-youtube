import type { Metadata } from 'next'
import { Suspense } from 'react'
import Skeleton from '@/component/element/skeleton'
import Results from '@/app/search/component/results'

export const metadata: Metadata = { title: 'Search' }

export default function SearchPage() {
  return (
    <Suspense fallback={<Skeleton />}>
      <Results />
    </Suspense>
  )
}
