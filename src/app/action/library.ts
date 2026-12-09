'use server'

import { cardsOf, feedOf, getLibrary, PAGE, type Scope } from '@/common/library'

/** A page of cards. Public and read-only: returns only what the allowlisted pages already show. */
export async function moreCards(scope: Scope, offset: number) {
  const from = Math.max(0, Math.floor(Number(offset) || 0))
  const clean: Scope = {
    channel: typeof scope?.channel === 'string' ? scope.channel : undefined,
    only: Array.isArray(scope?.only) ? scope.only.filter(x => typeof x === 'string').slice(0, 100) : [],
    seed: Number.isInteger(scope?.seed) ? scope.seed : undefined
  }
  const all = cardsOf(await getLibrary(), clean)
  return { cards: all.slice(from, from + PAGE), total: all.length }
}

/** Everything searchable, sent once; the search itself runs in the browser. Public and read-only, like the feed. */
export async function searchIndex() {
  const lib = await getLibrary()
  const avatars = Object.fromEntries(lib.items.filter(i => i.type === 'channel').map(i => [i.id, i.thumb]))
  return { videos: feedOf(lib), avatars }
}
