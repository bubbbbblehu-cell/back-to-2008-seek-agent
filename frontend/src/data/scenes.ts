export type SceneId = 'outdoor' | 'living' | 'bedroom'
export type SceneObject = 'slide' | 'television' | 'computer' | 'camera' | 'fan' | 'sofa'

type Bounds = {
  left: number
  top: number
  width: number
  height: number
}

export type Hotspot = {
  label: string
  bounds: Bounds
  propImage?: string
  action: { kind: 'navigate'; destination: SceneId } | { kind: 'object'; object: SceneObject }
}

type Scene = {
  label: string
  image: string
  imageWidth: number
  imageHeight: number
  objects: Hotspot[]
  doorway: Bounds
}

// Percentages refer to the full, uncropped image.
export const scenes: Record<SceneId, Scene> = {
  outdoor: {
    label: '室外 · 大象滑梯',
    image: 'assets/compound.webp',
    imageWidth: 1672,
    imageHeight: 941,
    doorway: { left: 39, top: 34, width: 13, height: 27 },
    objects: [
      {
        label: '大象滑梯',
        bounds: { left: 10, top: 46, width: 31, height: 31 },
        action: { kind: 'object', object: 'slide' },
      },
    ],
  },
  living: {
    label: '室内 · 老家客厅',
    image: 'assets/living-afternoon.png',
    imageWidth: 1672,
    imageHeight: 941,
    doorway: { left: 62, top: 6, width: 21, height: 58 },
    objects: [
      {
        label: '电视机',
        bounds: { left: 28, top: 30, width: 17.5, height: 25 },
        action: { kind: 'object', object: 'television' },
      },
      {
        label: '电风扇',
        bounds: { left: 48.5, top: 33, width: 9, height: 41 },
        action: { kind: 'object', object: 'fan' },
      },
      {
        label: '沙发',
        bounds: { left: 76, top: 64, width: 24, height: 36 },
        action: { kind: 'object', object: 'sofa' },
      },
      {
        label: '照相机',
        bounds: { left: 6, top: 50, width: 8.5, height: 11 },
        action: { kind: 'object', object: 'camera' },
      },
    ],
  },
  bedroom: {
    label: '室内 · 卧室',
    image: 'assets/bedroom-afternoon.png',
    imageWidth: 1672,
    imageHeight: 941,
    doorway: { left: 81, top: 7, width: 19, height: 92 },
    objects: [
      {
        label: '台式电脑',
        bounds: { left: 56.5, top: 38, width: 18, height: 17 },
        action: { kind: 'object', object: 'computer' },
      },
    ],
  },
}

const doorExits = {
  outdoor: { label: '开门进客厅', destination: 'living' },
  living: { label: '开门进卧室', destination: 'bedroom' },
  bedroom: { label: '开门回客厅', destination: 'living' },
} satisfies Record<SceneId, { label: string; destination: SceneId }>

export function getHotspots(id: SceneId): Hotspot[] {
  const { objects, doorway } = scenes[id]
  const { label, destination } = doorExits[id]
  return [
    ...objects,
    {
      label,
      bounds: doorway,
      action: { kind: 'navigate', destination },
    },
  ]
}
