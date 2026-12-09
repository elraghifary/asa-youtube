import { cookies } from 'next/headers'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import AllowItem from '@/component/element/allow-item'
import { PARENT_COOKIE, isParent } from '@/common/auth'
import { getLibrary } from '@/common/library'
import { parseLink } from '@/common/util'
import { resolveLink } from '@/common/youtube'

const KIND = { channel: 'Channel', playlist: 'Playlist', video: 'Video' } as const

/** Where an allowed item opens on this site. */
export const pageOf = (type: keyof typeof KIND, id: string) => (type === 'video' ? `/watch/${id}` : `/channel/${id}`)

/**
 * A YouTube address opened on this site (youtube.com swapped for this site's address): `url` is the YouTube one,
 * `here` this site's. Allowed: opens it. Not allowed: a parent can allow it after logging in.
 */
export default async function LinkGate({ url, here }: { url: string; here: string }) {
  const link = parseLink(url)
  if (!link) notFound()
  const kind = KIND[link.kind]
  const lib = await getLibrary()
  // Channels are known by their UC… id, which only YouTube's page tells (no API quota used).
  const item = await resolveLink(url).catch(() => null)
  if (item && (lib.items.some(i => i.id === item.id) || lib.groups.flat().some(v => v.id === item.id)))
    redirect(pageOf(item.type, item.id))

  if (!(await isParent((await cookies()).get(PARENT_COOKIE)?.value)))
    return (
      <Card title={`This ${kind} Isn’t Allowed Yet`} text="A parent can log in to allow it.">
        <Link
          href={`/parents/login?next=${encodeURIComponent(here)}`}
          className="inline-grid min-h-11 place-items-center rounded-lg bg-neutral-900 px-5 font-medium text-white hover:bg-neutral-700"
        >
          Log In to Allow
        </Link>
      </Card>
    )
  if (!item)
    return <Card title={`${kind} Not Found`} text="It may be private, removed, or not playable outside YouTube." />
  return <AllowItem item={item} url={url} kind={kind} />
}

function Card({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <main className="grid flex-1 place-items-center p-6 text-center">
      <div>
        <h1 className="text-lg font-semibold">{title}</h1>
        <p className="mt-1 text-neutral-600">{text}</p>
        <div className="mt-4 flex justify-center gap-2">
          {children}
          <Link
            href="/"
            className="inline-grid min-h-11 place-items-center rounded-lg border border-neutral-300 px-5 font-medium hover:bg-neutral-100"
          >
            Go Home
          </Link>
        </div>
      </div>
    </main>
  )
}
