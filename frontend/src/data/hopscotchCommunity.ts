export type HopMemory = { id: string; author: string; text: string; likes: number; liked: boolean }

// Replace this adapter with an HTTP implementation when a shared community is ready.
export interface HopscotchCommunitySource {
  list(): Promise<HopMemory[]>
  toggleLike(id: string): Promise<HopMemory[]>
  post(text: string): Promise<HopMemory[]>
}

const sample: HopMemory[] = [
  { id: 'chalk', author: '演示留言', text: '粉笔找不到了，就用碎砖在地上画格子。下过雨还得重画一遍。', likes: 3, liked: false },
  { id: 'stone', author: '演示留言', text: '我挑了块扁扁的石头当骰子，扔进双格的时候总怕压线。', likes: 2, liked: false },
  { id: 'turn', author: '演示留言', text: '单脚跳到最上面再转身，那一下总要张开手才站得住。', likes: 1, liked: false },
]
const key = '2008-hopscotch-community'
function load(): HopMemory[] {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) ?? 'null')
    if (Array.isArray(saved)) return saved
  } catch { /* Play still works if storage is unavailable. */ }
  return sample
}

let messages = load()
function save(next: HopMemory[]) {
  messages = next
  try { sessionStorage.setItem(key, JSON.stringify(next)) } catch { /* Retain state in memory. */ }
  return next
}

export const hopscotchCommunity: HopscotchCommunitySource = {
  async list() { return messages },
  async toggleLike(id) {
    return save(messages.map(message => message.id === id ? {
      ...message, liked: !message.liked, likes: message.likes + (message.liked ? -1 : 1),
    } : message))
  },
  async post(text) {
    const note = text.trim().slice(0, 280)
    if (!note) return messages
    return save([{ id: crypto.randomUUID(), author: '我', text: note, likes: 0, liked: false }, ...messages])
  },
}
