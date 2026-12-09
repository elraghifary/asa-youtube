'use server'

import { updateTag } from 'next/cache'
import { cookies } from 'next/headers'
import { PARENT_COOKIE, isParent } from '@/common/auth'
import { byType, labelOf, readAllowlist, writeAllowlist, type Item } from '@/common/store'
import { resolveLink } from '@/common/youtube'

type Result = { items: Item[]; error?: string }

// Server actions are reachable by POST from anywhere, so each one checks the password itself.
async function guard() {
  if (!(await isParent((await cookies()).get(PARENT_COOKIE)?.value))) throw new Error('Unauthorized')
}

async function edit(change: (items: Item[]) => Item[] | Promise<Item[]>): Promise<Result> {
  await guard()
  const items = await readAllowlist()
  try {
    const next = byType(await change(items))
    await writeAllowlist(next)
    updateTag('allowlist')
    return { items: next }
  } catch (e) {
    return { items, error: e instanceof Error ? e.message : String(e) }
  }
}

export const addLink = async (url: string, name: string) =>
  edit(async items => {
    const item = await resolveLink(url)
    if (items.some(i => i.id === item.id)) throw new Error(`"${labelOf(item)}" is already on the list.`)
    const clean = String(name).trim().slice(0, 60)
    return [...items, { ...item, url: String(url).trim(), ...(clean && { name: clean }) }]
  })

/** "Allow" from a YouTube address opened on this site: add it, or switch it back on if it was turned off. */
export const allowLink = async (url: string, name: string) =>
  edit(async items => {
    const clean = String(name).trim().slice(0, 60)
    const item = await resolveLink(url)
    if (items.some(i => i.id === item.id))
      return items.map(i => (i.id === item.id ? { ...i, enabled: true, ...(clean && { name: clean }) } : i))
    return [...items, { ...item, url: String(url).trim(), ...(clean && { name: clean }) }]
  })

export const setEnabled = async (id: string, enabled: boolean) =>
  edit(items => items.map(i => (i.id === id ? { ...i, enabled } : i)))

export const remove = async (id: string) => edit(items => items.filter(i => i.id !== id))

export const reorder = async (ids: string[]) =>
  edit(items => ids.map(id => items.find(i => i.id === id)).filter((i): i is Item => !!i))

/** Empty name = back to the YouTube title. */
export const rename = async (id: string, name: string) =>
  edit(
    items => items.map(i => (i.id === id ? { ...i, name: String(name).trim().slice(0, 60) || undefined } : i)) // undefined drops out of the JSON
  )
