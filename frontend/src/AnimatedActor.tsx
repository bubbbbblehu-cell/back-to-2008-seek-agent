import { useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { motion, useAnimationFrame, useMotionValue, useReducedMotion } from 'framer-motion'
import { spriteSheet } from './data/animation'
import type { Movement, Pose } from './data/animation'
import { assetUrl } from './sceneAssets'

type ActorProps = {
  route: Movement[]
  imageWidth: number
  imageHeight: number
  width: number
  startOffset?: number
  trigger?: number
  name?: string
  tone?: number
  lines?: string[]
  sprite?: typeof spriteSheet
}

const nextLine = (lines: string[]) => lines[Math.floor(Math.random() * lines.length)]

export function AnimatedActor({
  route, imageWidth, imageHeight, width, startOffset = 0,
  trigger = 0, name, tone = 0, lines, sprite = spriteSheet,
}: ActorProps) {
  const paths = useRef<(SVGPathElement | null)[]>([])
  const lengths = useRef<number[]>([])
  const time = useRef(startOffset)
  const segment = useRef(-1)
  const x = useMotionValue('0%')
  const y = useMotionValue('0%')
  const [pose, setPose] = useState<Pose>('idle')
  const [facing, setFacing] = useState('right')
  const [line, setLine] = useState('')
  const reduceMotion = useReducedMotion()
  const cycle = route.reduce((total, step) => total + step.duration, 0)

  function place(ms: number) {
    let elapsed = ms % cycle
    let index = 0
    while (index < route.length - 1 && elapsed >= route[index].duration) {
      elapsed -= route[index].duration
      index += 1
    }

    const step = route[index]
    const distance = lengths.current[index] ?? 0
    const progress = elapsed / step.duration
    const pathProgress = step.pose === 'slide' ? progress ** 1.45 : progress
    const point = paths.current[index]?.getPointAtLength(distance * pathProgress)
    if (!point) return
    x.set(`${point.x / imageWidth * 100}%`)
    y.set(`${point.y / imageHeight * 100}%`)
    if (segment.current === index) return

    segment.current = index
    setPose(reduceMotion && !trigger ? 'idle' : step.pose)
    setFacing(step.facing ?? 'right')
    setLine(step.talk && lines && Math.random() < 0.72 ? nextLine(lines) : '')
  }

  useLayoutEffect(() => {
    lengths.current = paths.current.map(path => path?.getTotalLength() ?? 0)
    time.current = trigger ? route[0].duration : startOffset
    segment.current = -1
    place(time.current)
    // Layout, timing, and path geometry are reset together on a new route or trigger.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route, trigger, startOffset, imageWidth, imageHeight, reduceMotion])

  useAnimationFrame((_elapsed, delta) => {
    if (reduceMotion && (!trigger || time.current >= cycle)) return
    time.current += Math.min(delta, 48)
    place(time.current)
  })

  const spec = sprite.poses[pose]
  const rowPosition = sprite.rows > 1 ? spec.row / (sprite.rows - 1) * 100 : 0
  const spriteStyle = {
    '--sprite-image': `url("${assetUrl(sprite.image)}")`,
    '--sprite-sheet-size': `${sprite.columns * 100}% ${sprite.rows * 100}%`,
    '--sprite-row': `${rowPosition}%`,
    '--sprite-duration': `${spec.duration}s`,
    '--sprite-steps': Math.max(2, sprite.columns),
    '--sprite-iterations': 'once' in spec && spec.once ? '1' : 'infinite',
    '--sprite-direction': facing === 'left' ? -1 : 1,
    '--sprite-ratio': sprite.frameRatio,
    '--sprite-hue': `${tone}deg`,
  } as CSSProperties

  return <>
    <svg className="actor-paths" width="0" height="0" aria-hidden="true">
      {route.map(({ path }, index) => (
        <path key={index} d={path} ref={element => { paths.current[index] = element }} />
      ))}
    </svg>
    <motion.div className="scene-actor" aria-hidden="true" data-pose={pose} style={{ left: x, top: y, width: `${width / imageWidth * 100}%` }}>
      {line && <span className="actor-bubble">{line}</span>}
      <span key={pose} className="actor-sprite" style={spriteStyle} />
      {name && <span className="actor-name">{name}</span>}
    </motion.div>
  </>
}
