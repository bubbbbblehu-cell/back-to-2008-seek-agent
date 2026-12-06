export type TvMemory = {
  id: string
  nickname: string
  period: string
  text: string
  likes: number
}

export type TvChannel = {
  id: '01' | '02'
  title: string
  audience: number
  // Set to a public asset path or an authorized direct MP4 URL once supplied.
  source?: string
  memories: TvMemory[]
}

export const tvChannels: TvChannel[] = [
  {
    id: '01',
    title: '快乐星球',
    source: 'assets/tv-happy-planet.mp4',
    audience: 28,
    memories: [
      { id: 'kp-1', nickname: '柚子汽水', period: '西安 · 2005 年', text: '放学回家连书包都顾不上放，就去开电视。那时候真想有台电脑，摁一下就能去快乐星球。', likes: 12 },
      { id: 'kp-2', nickname: '小板凳', period: '武汉 · 2006 年', text: '第二天课间大家都在聊昨晚那一集。没赶上的同学就围过来，听我们从头讲一遍。', likes: 8 },
    ],
  },
  {
    id: '02',
    title: '大耳朵图图',
    audience: 34,
    memories: [
      { id: 'tt-1', nickname: '橘子灯', period: '长沙 · 2005 年', text: '听见片头响，就把小凳子搬到电视前。饭还没吃完，妈妈让我把碗一起端过去。', likes: 16 },
      { id: 'tt-2', nickname: '夏天的风', period: '宁波 · 2007 年', text: '老跟表妹比赛谁能先把耳朵动起来。两个人对着镜子憋了半天，最后笑得停不下来。', likes: 10 },
    ],
  },
]

const broadcastEpoch = Date.UTC(2008, 0, 1)

export function broadcastPosition(duration: number, now = Date.now()) {
  if (!Number.isFinite(duration) || duration <= 0) return 0
  const elapsed = (now - broadcastEpoch) / 1000
  return ((elapsed % duration) + duration) % duration
}
