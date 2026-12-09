import { get, put } from '@vercel/blob'
import { cacheLife, cacheTag } from 'next/cache'
import { mkdir, readFile, writeFile } from 'node:fs/promises'

import type { Item } from '@/common/item'

export { byType, labelOf, linkOf, type Item } from '@/common/item'

const PATH = 'allowlist.json'
const LOCAL = '.data/allowlist.json'
// ponytail: local file when no Blob store is linked (dev only; Vercel's disk is read-only)
const blobLinked = () => !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID)

export async function readAllowlist(): Promise<Item[]> {
  if (!blobLinked()) return JSON.parse(await readFile(LOCAL, 'utf8').catch(() => '[]'))
  const res = await get(PATH, { access: 'private', useCache: false })
  return res?.statusCode === 200 ? new Response(res.stream).json() : []
}

export async function writeAllowlist(items: Item[]) {
  const body = JSON.stringify(items, null, 2)
  if (!blobLinked()) {
    await mkdir('.data', { recursive: true })
    return writeFile(LOCAL, body)
  }
  await put(PATH, body, {
    access: 'private',
    allowOverwrite: true,
    addRandomSuffix: false,
    contentType: 'application/json',
    cacheControlMaxAge: 60
  })
}

// Player reads this; dashboard saves call updateTag("allowlist").
export async function getAllowlist() {
  'use cache'
  cacheLife('max')
  cacheTag('allowlist')
  return readAllowlist()
}
