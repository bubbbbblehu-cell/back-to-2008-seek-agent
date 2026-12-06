import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import type { TvChannel, TvMemory } from './data/tvChannels'

type Activity = { posts: TvMemory[]; liked: string[] }

function readActivity(key: string): Activity {
  try {
    const raw = window.sessionStorage.getItem(key)
    if (raw) {
      const saved = JSON.parse(raw) as Activity | null
      if (saved && Array.isArray(saved.posts) && Array.isArray(saved.liked)) return saved
    }
  } catch {
    // The community can still run in memory if storage is unavailable.
  }
  return { posts: [], liked: [] }
}

export function TvCommunity({ station, open, setOpen }: {
  station: TvChannel
  open: boolean
  setOpen: (open: boolean) => void
}) {
  const storageKey = `memory-tv-v1-${station.id}`
  const [activity, setActivity] = useState(() => readActivity(storageKey))
  const [draft, setDraft] = useState('')

  useEffect(() => {
    try {
      window.sessionStorage.setItem(storageKey, JSON.stringify(activity))
    } catch {
      // Keep the current state even when the browser blocks storage.
    }
  }, [activity, storageKey])

  function toggleLike(id: string) {
    setActivity(current => ({
      ...current,
      liked: current.liked.includes(id) ? current.liked.filter(liked => liked !== id) : [...current.liked, id],
    }))
  }

  function addMemory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = draft.trim()
    if (!text) return
    const memory: TvMemory = { id: crypto.randomUUID(), nickname: '我', period: '刚刚', text, likes: 0 }
    setActivity(current => ({ ...current, posts: [memory, ...current.posts] }))
    setDraft('')
  }

  return (
    <aside className="tv-community" aria-label={`《${station.title}》共同记忆`}>
      <p className="tv-community-station">CH{station.id} · {station.title}</p>
      <h2>还有谁记得这部剧？</h2>
      <p className="tv-community-count">{station.audience} 人也记得</p>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? '返回频道' : '我也记得'}
      </button>
      {open && (
        <div className="tv-community-content">
          <ul className="tv-memories" aria-label="童年回忆">
            {[...activity.posts, ...station.memories].map(memory => {
              const liked = activity.liked.includes(memory.id)
              return (
                <li key={memory.id}>
                  <strong>{memory.nickname}</strong> <small>{memory.period}</small>
                  <p>{memory.text}</p>
                  <button type="button" aria-pressed={liked} onClick={() => toggleLike(memory.id)}>
                    共鸣 {memory.likes + Number(liked)}
                  </button>
                </li>
              )
            })}
          </ul>
          <form className="tv-memory-form" onSubmit={addMemory}>
            <label htmlFor="tv-memory">留下一段自己的记忆</label>
            <textarea id="tv-memory" rows={2} maxLength={280} value={draft} onChange={event => setDraft(event.target.value)} />
            <button type="submit" disabled={!draft.trim()}>留下记忆</button>
          </form>
        </div>
      )}
    </aside>
  )
}
