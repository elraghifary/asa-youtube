import { searchIndex } from '@/app/action/library'

// The search index is fetched once per visit and shared by the header box and the results page.
let index: ReturnType<typeof searchIndex> | null = null
export const loadIndex = () => (index ??= searchIndex().catch(e => ((index = null), Promise.reject(e))))

// Recent searches live on this device only, like YouTube's search history.
const RECENT = 'asa:recent'
export const readRecent = (): string[] => JSON.parse(localStorage.getItem(RECENT) ?? '[]')
export const saveRecent = (term: string) =>
  localStorage.setItem(
    RECENT,
    JSON.stringify([term, ...readRecent().filter(t => t.toLowerCase() !== term.toLowerCase())].slice(0, 15))
  )
export const removeRecent = (term: string) =>
  localStorage.setItem(RECENT, JSON.stringify(readRecent().filter(t => t !== term)))
