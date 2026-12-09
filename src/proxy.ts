import { NextResponse, type NextRequest } from 'next/server'
import { PARENT_COOKIE, isParent, safeNext } from '@/common/auth'

export async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname
  // youtube.com/@name pasted with this site's address: shown by /handle/[name] (the address bar keeps /@name).
  if (path.startsWith('/@')) return NextResponse.rewrite(new URL(`/handle/${path.slice(2).split('/')[0]}`, req.url))
  // youtu.be/ID, the same way: shown by the /watch?v=ID page.
  const video = path.match(/^\/([\w-]{11})\/?$/)?.[1]
  if (video) return NextResponse.rewrite(new URL(`/watch?v=${video}`, req.url))

  // The parents' page needs a login; everything else under /parents redirects to the login page until then.
  const login = path === '/parents/login'
  const ok = await isParent(req.cookies.get(PARENT_COOKIE)?.value)
  if (ok === login)
    return NextResponse.redirect(
      new URL(ok ? safeNext(req.nextUrl.searchParams.get('next')) : '/parents/login', req.url)
    )
  return NextResponse.next()
}

export const config = { matcher: ['/parents/:path*', '/(@.*)', '/:id([\\w-]{11})'] }
