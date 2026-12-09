import Link from 'next/link'
import { formatDate } from '@/common/util'
import type { Video } from '@/common/youtube'

export function Avatar({ src, name, size = 36 }: { src?: string; name: string; size?: number }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      referrerPolicy="no-referrer"
      src={src}
      alt=""
      width={size}
      height={size}
      className="shrink-0 rounded-full bg-neutral-200 object-cover"
      style={{ width: size, height: size }}
    />
  ) : (
    <span
      className="grid shrink-0 place-items-center rounded-full bg-neutral-300 font-medium text-[#fff]"
      style={{ width: size, height: size }}
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  )
}

/** YouTube-style feed card. `avatar` present → shows the channel row with a link to the channel page. */
export function VideoCard({ v, avatar }: { v: Video; avatar?: { src?: string; href?: string } }) {
  return (
    <article>
      <Link href={`/watch/${v.id}`} className="block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          referrerPolicy="no-referrer"
          src={v.thumb}
          alt=""
          loading="lazy"
          className="aspect-video w-full bg-neutral-200 object-cover sm:rounded-xl"
        />
      </Link>
      <div className="flex gap-3 px-3 pt-3 pb-5 sm:px-0">
        {avatar &&
          (avatar.href ? (
            <Link href={avatar.href} aria-label={v.channelTitle}>
              <Avatar src={avatar.src} name={v.channelTitle} />
            </Link>
          ) : (
            <Avatar src={avatar.src} name={v.channelTitle} />
          ))}
        <Link href={`/watch/${v.id}`} className="min-w-0">
          <h3 className="line-clamp-2 text-[15px] leading-5 font-medium">{v.title}</h3>
          <p className="mt-1 text-xs text-neutral-600">
            {v.channelTitle}
            {v.publishedAt && ` · ${formatDate(v.publishedAt)}`}
          </p>
        </Link>
      </div>
    </article>
  )
}
