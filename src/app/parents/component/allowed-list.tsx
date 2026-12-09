'use client'

import { useState, useTransition } from 'react'
import { linkOf, type Item } from '@/common/item'
import { addLink, remove, rename, reorder, setEnabled } from '@/app/parents/action/allowlist'

const KINDS = [
  ['channel', 'Channels'],
  ['playlist', 'Playlists'],
  ['video', 'Videos']
] as const

export default function AllowedList({ initial }: { initial: Item[] }) {
  const [items, setItems] = useState(initial)
  const [error, setError] = useState('')
  const [url, setUrl] = useState('')
  const [name, setName] = useState('')
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null) // row whose name is being edited

  const saveName = async () => {
    if (!editing) return
    const { id, name } = editing
    setEditing(null)
    setItems(list => list.map(i => (i.id === id ? { ...i, name: name.trim() || undefined } : i))) // optimistic
    setBusy(b => [...b, id])
    try {
      await run(() => rename(id, name))
    } catch {
      setError('Couldn’t save. Try again.')
    } finally {
      setBusy(b => b.filter(x => x !== id))
    }
  }
  const [dragId, setDragId] = useState<string | null>(null)
  const [adding, startAdd] = useTransition() // only the Add button shows "Saving…"
  const [busy, setBusy] = useState<string[]>([]) // rows saving a toggle; their checkbox shows a small spinner

  const run = async (action: () => Promise<{ items: Item[]; error?: string }>, after?: () => void) => {
    const r = await action()
    setItems(r.items)
    setError(r.error ?? '')
    if (!r.error) after?.()
  }

  const toggle = async (id: string, enabled: boolean) => {
    setItems(list => list.map(i => (i.id === id ? { ...i, enabled } : i))) // optimistic
    setBusy(b => [...b, id])
    try {
      await run(() => setEnabled(id, enabled))
    } catch {
      setItems(list => list.map(i => (i.id === id ? { ...i, enabled: !enabled } : i)))
      setError('Couldn’t save. Try again.')
    } finally {
      setBusy(b => b.filter(x => x !== id))
    }
  }

  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length || from === to || items[to].type !== items[from].type) return // order only within a kind
    const ids = items.map(i => i.id)
    ids.splice(to, 0, ...ids.splice(from, 1))
    setItems(ids.map(id => items.find(i => i.id === id)!)) // optimistic
    run(() => reorder(ids))
  }

  return (
    <div className="mt-6">
      <form
        className="grid gap-3 sm:grid-cols-[1fr_2fr_auto] sm:items-end"
        onSubmit={e => {
          e.preventDefault()
          if (url.trim())
            startAdd(() =>
              run(
                () => addLink(url, name),
                () => (setUrl(''), setName(''))
              )
            )
        }}
      >
        <div>
          <label htmlFor="name" className="text-sm font-medium">
            Label
          </label>
          <input
            id="name"
            value={name}
            onChange={e => setName(e.target.value)}
            maxLength={60}
            placeholder="e.g. Bluey"
            className="mt-1 min-h-11 w-full rounded-lg border border-neutral-300 px-3 text-base outline-none focus:border-neutral-900"
          />
        </div>
        <div>
          <label htmlFor="link" className="text-sm font-medium">
            YouTube Link
          </label>
          <input
            id="link"
            required
            value={url}
            onChange={e => setUrl(e.target.value)}
            placeholder="A channel, playlist or video link"
            className="mt-1 min-h-11 w-full rounded-lg border border-neutral-300 px-3 text-base outline-none focus:border-neutral-900"
          />
        </div>
        <button
          disabled={adding}
          className="min-h-11 rounded-lg bg-neutral-900 px-4 font-medium text-white hover:bg-neutral-700 active:bg-black disabled:opacity-50"
        >
          {adding ? 'Saving…' : 'Add'}
        </button>
      </form>
      <p className="mt-1 text-xs text-neutral-600">
        The label is shown on the filter buttons. Leave it empty to use the YouTube title.
      </p>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {error}
        </p>
      )}

      {items.length === 0 && (
        <p className="mt-4 rounded-lg border border-neutral-200 p-4 text-sm text-neutral-500">
          Nothing here yet. Paste a link above.
        </p>
      )}
      {KINDS.map(([type, heading]) => {
        const rows = items.map((item, i) => ({ item, i })).filter(r => r.item.type === type)
        if (!rows.length) return null
        return (
          <section key={type} className="mt-6">
            <h2 className="mb-2 text-sm font-semibold text-neutral-600">
              {heading} <span className="font-normal">· {rows.length}</span>
            </h2>
            <ul className="divide-y divide-neutral-200 rounded-lg border border-neutral-200">
              {rows.map(({ item, i }) => (
                <li
                  key={item.id}
                  draggable
                  onDragStart={() => setDragId(item.id)}
                  onDragOver={e => e.preventDefault()}
                  onDrop={() =>
                    dragId &&
                    move(
                      items.findIndex(x => x.id === dragId),
                      i
                    )
                  }
                  className={`flex flex-wrap items-center gap-x-2 py-2 pr-1 pl-3 sm:flex-nowrap ${item.enabled ? '' : 'opacity-50'} ${dragId === item.id ? 'bg-neutral-50' : ''}`}
                >
                  <span className="hidden cursor-grab select-none text-neutral-400 sm:block" aria-hidden>
                    ⋮⋮
                  </span>
                  <label className="grid size-11 shrink-0 place-items-center">
                    {busy.includes(item.id) ? (
                      <span
                        role="status"
                        aria-label="Saving"
                        className="size-5 animate-spin rounded-full border-2 border-neutral-300 border-t-red-600"
                      />
                    ) : (
                      <input
                        type="checkbox"
                        checked={item.enabled}
                        onChange={e => toggle(item.id, e.target.checked)}
                        className="size-5 accent-red-600"
                        aria-label={`Show ${item.title}`}
                      />
                    )}
                  </label>
                  <span className="grid w-[71px] shrink-0 place-items-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      referrerPolicy="no-referrer"
                      src={item.thumb}
                      width={item.type === 'channel' ? 40 : 71}
                      height={40}
                      alt=""
                      className={
                        item.type === 'channel'
                          ? 'size-10 rounded-full object-cover'
                          : 'h-10 w-[71px] rounded object-cover'
                      }
                    />
                  </span>
                  <div className="min-w-0 flex-1">
                    {/* YouTube's own title and details, as is */}
                    <p className="truncate text-sm font-medium">{item.title}</p>
                    <p className="truncate text-xs text-neutral-600">
                      {item.type === 'channel'
                        ? 'Channel'
                        : `${item.type === 'playlist' ? 'Playlist' : 'Video'} · ${item.channelTitle}`}
                    </p>
                    {/* The parent's own name, separate: used on the filter buttons */}
                    {editing?.id === item.id ? (
                      <form
                        className="mt-1"
                        onSubmit={e => {
                          e.preventDefault()
                          saveName()
                        }}
                      >
                        <input
                          autoFocus
                          value={editing.name}
                          onChange={e => setEditing({ id: item.id, name: e.target.value })}
                          onBlur={saveName}
                          onKeyDown={e => e.key === 'Escape' && setEditing(null)}
                          maxLength={60}
                          placeholder="Label"
                          aria-label={`Label for ${item.title}`}
                          className="h-8 w-full max-w-64 rounded-md border border-neutral-300 px-2 text-base outline-none focus:border-neutral-900 sm:text-sm"
                        />
                      </form>
                    ) : (
                      item.name && (
                        <p className="mt-1">
                          <span className="inline-block max-w-full truncate rounded-md bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-800">
                            {item.name}
                          </span>
                        </p>
                      )
                    )}
                  </div>
                  {/* Phone: the buttons get their own line under the title, so the title has room. */}
                  <div className="-mt-1 flex w-full shrink-0 justify-end sm:mt-0 sm:w-auto">
                    <button
                      onClick={() => setEditing({ id: item.id, name: item.name ?? '' })}
                      className="grid size-11 place-items-center rounded-lg text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 active:bg-neutral-200"
                      aria-label={`Edit label of ${item.title}`}
                      title="Edit label"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        width="18"
                        height="18"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden
                      >
                        <path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z" />
                      </svg>
                    </button>
                    <a
                      href={linkOf(item)}
                      target="_blank"
                      rel="noreferrer"
                      className="grid size-11 place-items-center rounded-lg text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 active:bg-neutral-200"
                      aria-label={`Open ${item.title} on YouTube`}
                      title="Open on YouTube"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        width="18"
                        height="18"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden
                      >
                        <path d="M10 14 21 3M15 3h6v6M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                      </svg>
                    </a>
                    <button
                      onClick={() => move(i, i - 1)}
                      disabled={items[i - 1]?.type !== item.type}
                      className="grid size-11 place-items-center rounded-lg hover:bg-neutral-100 active:bg-neutral-200 disabled:opacity-20 disabled:hover:bg-transparent"
                      aria-label={`Move ${item.title} up`}
                    >
                      ↑
                    </button>
                    <button
                      onClick={() => move(i, i + 1)}
                      disabled={items[i + 1]?.type !== item.type}
                      className="grid size-11 place-items-center rounded-lg hover:bg-neutral-100 active:bg-neutral-200 disabled:opacity-20 disabled:hover:bg-transparent"
                      aria-label={`Move ${item.title} down`}
                    >
                      ↓
                    </button>
                    <button
                      onClick={() => confirm(`Remove "${item.title}"?`) && run(() => remove(item.id))}
                      className="grid size-11 place-items-center rounded-lg hover:bg-neutral-100 active:bg-neutral-200 disabled:opacity-20 disabled:hover:bg-transparent text-neutral-600 hover:text-red-700"
                      aria-label={`Remove ${item.title}`}
                    >
                      ✕
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
