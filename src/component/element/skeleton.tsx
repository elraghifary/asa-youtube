/** Grey placeholders in the same shape as the feed: thumbnail, round avatar, two lines of text. */
export function SkeletonCards({ count }: { count: number }) {
  return Array.from({ length: count }, (_, i) => (
    <div key={i} className="animate-pulse pb-5">
      <div className="aspect-video w-full bg-neutral-200 sm:rounded-xl" />
      <div className="flex gap-3 px-3 pt-3 sm:px-0">
        <div className="size-9 shrink-0 rounded-full bg-neutral-200" />
        <div className="flex-1">
          <div className="h-4 w-full rounded bg-neutral-200" />
          <div className="mt-2 h-3 w-1/2 rounded bg-neutral-200" />
        </div>
      </div>
    </div>
  ))
}

/** Loading state for a whole page. `chips`: also the filter row, as on home. */
export default function Skeleton({ chips = false, count = 12 }: { chips?: boolean; count?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading videos" className="mx-auto w-full max-w-7xl">
      {chips && (
        <div className="flex animate-pulse gap-3 overflow-hidden px-3 py-3 sm:px-4">
          {[48, 160, 140, 180, 150, 170, 130, 190, 150, 160, 140, 180].map((w, i) => (
            <div key={i} className="h-11 shrink-0 rounded-lg bg-neutral-200 sm:h-8" style={{ width: w }} />
          ))}
        </div>
      )}
      <div className="grid gap-x-4 sm:grid-cols-2 sm:px-4 lg:grid-cols-3">
        <SkeletonCards count={count} />
      </div>
    </div>
  )
}
