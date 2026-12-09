// Run: node --experimental-strip-types scripts/check.ts
import assert from 'node:assert/strict'
import { fairShuffle, parseLink, searchVideos, shuffle, upNext } from '../src/common/util.ts'

{
  assert.deepEqual(parseLink('https://www.youtube.com/@BelajarBersamaKinderflix'), {
    kind: 'channel',
    url: 'https://www.youtube.com/@BelajarBersamaKinderflix'
  })
  assert.deepEqual(parseLink('youtu.be/raBM3zLCMyc?si=x'), { kind: 'video', id: 'raBM3zLCMyc' })
  assert.deepEqual(parseLink('https://m.youtube.com/watch?v=raBM3zLCMyc&t=3'), { kind: 'video', id: 'raBM3zLCMyc' })
  assert.deepEqual(parseLink('https://www.youtube.com/shorts/raBM3zLCMyc'), { kind: 'video', id: 'raBM3zLCMyc' })
  assert.deepEqual(parseLink('https://www.youtube.com/channel/UCdd9POu1PHwW7k8oiuWPweQ'), {
    kind: 'channel',
    url: 'https://www.youtube.com/channel/UCdd9POu1PHwW7k8oiuWPweQ'
  })
  assert.deepEqual(parseLink('https://www.youtube.com/playlist?list=PLbpi6ZahtOH6Ar_3GPy3workBk2bVRt2L&si=x'), {
    kind: 'playlist',
    id: 'PLbpi6ZahtOH6Ar_3GPy3workBk2bVRt2L'
  })
  assert.deepEqual(parseLink('https://www.youtube.com/watch?v=raBM3zLCMyc&list=PLbpi6ZahtOH6Ar_3GPy3workBk2bVRt2L'), {
    kind: 'video',
    id: 'raBM3zLCMyc'
  })
  assert.equal(parseLink('https://www.youtube.com/playlist?list=x'), null)
  assert.equal(parseLink('https://vimeo.com/123'), null)
  assert.equal(parseLink('not a link'), null)
  console.log('parseLink ok')
}

const v = (id: string) => ({ id, title: id, thumb: '', publishedAt: '', channelId: 'c', channelTitle: 'c' })
const seq = ['a', 'b', 'c', 'd'].map(v)
const ids = (xs: { id: string }[]) => xs.map(x => x.id).join('')
assert.equal(ids(upNext(seq, 'b', new Set(), 9)), 'cda')
assert.equal(ids(upNext(seq, 'b', new Set(['c']), 9)), 'da')
assert.equal(ids(upNext(seq, 'b', new Set(['a', 'c', 'd']), 9)), 'cda') // all watched → plain order
assert.equal(ids(upNext(seq, 'zz', new Set(), 2)), 'ab') // unknown current → from start
console.log('upNext ok')

{
  const xs = Array.from({ length: 50 }, (_, i) => i)
  assert.deepEqual(shuffle(xs, 7), shuffle(xs, 7)) // stable per seed: pages line up
  assert.notDeepEqual(shuffle(xs, 7), shuffle(xs, 8))
  assert.deepEqual(
    [...shuffle(xs, 7)].sort((a, b) => a - b),
    xs
  ) // a permutation, nothing lost
  console.log('shuffle ok')
}

{
  const vs = [
    { title: 'Belajar Warna', channelTitle: 'Bing' },
    { title: 'Kata Pertama Bayi', channelTitle: 'Kinderflix' },
    { title: 'Lagu Anak', channelTitle: 'Belajar Bersama' }
  ]
  assert.deepEqual(
    searchVideos(vs, '  BELAJAR ').map(v => v.title),
    ['Belajar Warna', 'Lagu Anak']
  ) // title hits before channel hits
  assert.deepEqual(
    searchVideos(vs, 'kata bayi').map(v => v.title),
    ['Kata Pertama Bayi']
  ) // every word, any order
  assert.deepEqual(searchVideos(vs, '   '), [])
  console.log('searchVideos ok')
}

{
  const g = (name: string, n: number) => Array.from({ length: n }, (_, i) => ({ id: `${name}${i}` }))
  const groups = [g('big', 500), g('s', 20), g('t', 20), [{ id: 's0' }, ...g('u', 9)]] // s0 shared
  const out = fairShuffle(groups, 7)
  assert.equal(new Set(out.map(v => v.id)).size, out.length) // no repeats
  assert.equal(out.length, 549)
  const first = out.slice(0, 40).map(v => v.id.replace(/\d+$/, ''))
  for (const k of ['big', 's', 't', 'u']) assert.ok(first.filter(x => x === k).length >= 9, `fair share for ${k}`)
  assert.notDeepEqual(out.slice(0, 10), fairShuffle(groups, 8).slice(0, 10))
  // home: the first 10 cover every list when there are 10 or fewer
  assert.equal(new Set(out.slice(0, 10).map(v => v.id.replace(/\d+$/, ''))).size, 4)
  console.log('fairShuffle ok')
}
