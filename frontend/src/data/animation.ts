export type Pose = 'idle' | 'walk' | 'climb' | 'sit' | 'slide' | 'wave' | 'hop-one' | 'hop-two'

export type Movement = {
  path: string
  duration: number
  pose: Pose
  facing?: 'left' | 'right'
  talk?: boolean
}

type FrameRow = { row: number; duration: number; once?: boolean }
export type ActorSprite = {
  image: string
  columns: number
  rows: number
  frameRatio: number
  poses: Partial<Record<Pose, FrameRow>> & { idle: FrameRow }
  animatedHops?: boolean
}

// Each row is an action and each column is one animation frame.
export const spriteSheet = {
  image: 'assets/child-sprites.webp',
  columns: 4,
  rows: 6,
  frameRatio: 1,
  poses: {
    idle: { row: 0, duration: 1.4 },
    walk: { row: 1, duration: 0.48 },
    climb: { row: 2, duration: 0.68 },
    sit: { row: 3, duration: 0.55, once: true },
    slide: { row: 4, duration: 0.48 },
    wave: { row: 5, duration: 0.72 },
    'hop-one': { row: 2, duration: 0.46 },
    'hop-two': { row: 3, duration: 0.46 },
  } satisfies Record<Pose, { row: number; duration: number; once?: boolean }>,
}

function courtyardSprite(image: string): ActorSprite {
  return {
    image, columns: 4, rows: 4, frameRatio: 1, animatedHops: true,
    poses: {
      idle: { row: 0, duration: 1.4 },
      walk: { row: 1, duration: 0.48 },
      'hop-one': { row: 2, duration: 0.44, once: true },
      'hop-two': { row: 3, duration: 0.44, once: true },
    },
  }
}

export const courtyardGirl = courtyardSprite('assets/courtyard-bob-girl.webp')
export const courtyardFriend = courtyardSprite('assets/courtyard-cap-boy.webp')

// Original compound.webp coordinates (1672 × 941). Paths follow the stairs
// behind the elephant, the crest of the chute, and then its curved runout.
export const slideRoute: Movement[] = [
  { path: 'M 128 725 h 0', duration: 1800, pose: 'idle' },
  { path: 'M 128 725 Q 140 703 162 686', duration: 650, pose: 'walk' },
  { path: 'M 162 686 L 183 637 L 222 561 L 262 493 L 288 461', duration: 2200, pose: 'climb' },
  { path: 'M 288 461 Q 333 435 382 439 L 440 449', duration: 1000, pose: 'walk' },
  { path: 'M 440 449 h 0', duration: 580, pose: 'sit' },
  { path: 'M 440 449 C 474 488 483 555 536 612 C 580 660 618 681 679 704', duration: 1120, pose: 'slide' },
  { path: 'M 679 704 Q 700 722 697 745 Q 445 790 128 725', duration: 4100, pose: 'walk', facing: 'left' },
]

export const islandArt = {
  image: 'assets/breeze-island.webp',
  width: 1672,
  height: 941,
}

const walk = (path: string, duration: number, facing: Movement['facing']): Movement => ({ path, duration, pose: 'walk', facing })
const pause = (x: number, y: number, duration: number, pose: 'idle' | 'wave'): Movement => ({
  path: `M ${x} ${y} h 0`,
  duration,
  pose,
  talk: pose === 'wave',
})

export const islandResidents = [
  {
    name: '小岚',
    tone: 0,
    offset: 1000,
    lines: ['今天的风好凉快！', '午后去码头看看吧。', '你也来散步呀？'],
    route: [
      walk('M 475 506 Q 544 508 645 551', 3200, 'right'),
      pause(645, 551, 2400, 'wave'),
      walk('M 645 551 Q 544 508 475 506', 3500, 'left'),
      pause(475, 506, 1800, 'idle'),
    ],
  },
  {
    name: '柚子',
    tone: 17,
    offset: 4000,
    lines: ['我捡到一小片贝壳。', '海风吹走了我的纸条！', '坐一会儿再出发。'],
    route: [
      walk('M 760 657 Q 866 607 946 632', 4100, 'right'),
      pause(946, 632, 2400, 'wave'),
      walk('M 946 632 Q 866 607 760 657', 3900, 'left'),
      pause(760, 657, 1500, 'idle'),
    ],
  },
  {
    name: '阿纸',
    tone: -16,
    offset: 2100,
    lines: ['今天想给朋友寄封信。', '嗨，等会儿广场见。', '岛上的邮筒真好看。'],
    route: [
      walk('M 920 493 Q 1004 513 1090 505', 3400, 'right'),
      pause(1090, 505, 2600, 'wave'),
      walk('M 1090 505 Q 1004 513 920 493', 3600, 'left'),
      pause(920, 493, 2200, 'idle'),
    ],
  },
  {
    name: '团团',
    tone: 33,
    offset: 6400,
    lines: ['我在这儿等潮水。', '今天看到一艘小船。', '慢慢走，天还早呢。'],
    route: [
      walk('M 1125 641 Q 1184 629 1250 657', 2900, 'right'),
      pause(1250, 657, 2300, 'wave'),
      walk('M 1250 657 Q 1184 629 1125 641', 3300, 'left'),
      pause(1125, 641, 2100, 'idle'),
    ],
  },
]
