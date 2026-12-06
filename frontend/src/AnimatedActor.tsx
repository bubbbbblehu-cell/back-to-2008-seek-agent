import { useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, RefObject } from 'react'
import { motion, useAnimationFrame, useMotionValue, useReducedMotion } from 'framer-motion'
import { spriteSheet } from './data/animation'
import type { ActorSprite, Movement, Pose } from './data/animation'
import { assetUrl } from './sceneAssets'

type Point = { x: number; y: number }
export type GroundTarget = Point & {
  hop?: 'hop-one' | 'hop-two'
  facing?: 'left' | 'right'
  snap?: boolean
  arrive?: () => void
}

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
  sprite?: ActorSprite
  grounded?: boolean
  target?: RefObject<GroundTarget | null>
  onRouteEnd?: () => void
}

const nextLine = (lines: string[]) => lines[Math.floor(Math.random() * lines.length)]

export function AnimatedActor({
  route, imageWidth, imageHeight, width, startOffset = 0,
  trigger = 0, name, tone = 0, lines, sprite = spriteSheet, grounded = false, target, onRouteEnd,
}: ActorProps) {
  const paths = useRef<(SVGPathElement | null)[]>([])
  const lengths = useRef<number[]>([])
  const time = useRef(startOffset)
  const segment = useRef(-1)
  const x = useMotionValue('0%')
  const y = useMotionValue('0%')
  const lift = useMotionValue('0%')
  const size = useMotionValue(`${width / imageWidth * 100}%`)
  const depth = useMotionValue(1)
  const point = useRef<Point>({ x: 0, y: 0 })
  const jump = useRef<{ target: GroundTarget; start: Point; time: number } | null>(null)
  const reached = useRef<GroundTarget | null>(null)
  const currentPose = useRef<Pose>('idle')
  const currentFacing = useRef('right')
  const [pose, setPose] = useState<Pose>('idle')
  const [facing, setFacing] = useState('right')
  const [line, setLine] = useState('')
  const reduceMotion = useReducedMotion()
  const cycle = route.reduce((total, step) => total + step.duration, 0)

  function posture(next: Pose, direction = currentFacing.current) {
    if (next !== currentPose.current) {
      currentPose.current = next
      setPose(next)
    }
    if (direction !== currentFacing.current) {
      currentFacing.current = direction
      setFacing(direction)
    }
  }

  function position(next: Point, elevation = 0) {
    point.current = { x: next.x, y: next.y }
    x.set(`${next.x / imageWidth * 100}%`)
    y.set(`${next.y / imageHeight * 100}%`)
    if (!grounded) return
    const scale = Math.max(0.76, Math.min(1.16, 0.76 + (next.y - 680) / 560))
    size.set(`${width * scale / imageWidth * 100}%`)
    depth.set(Math.round(next.y))
    lift.set(`${-elevation}%`)
  }

  function move(goal: GroundTarget, delta: number) {
    if (goal.hop && reached.current !== goal) {
      if (jump.current?.target !== goal) jump.current = { target: goal, start: point.current, time: 0 }
      const flight = jump.current
      flight.time += delta
      const t = reduceMotion ? 1 : Math.min(flight.time / 440, 1)
      position({ x: flight.start.x + (goal.x - flight.start.x) * t, y: flight.start.y + (goal.y - flight.start.y) * t }, Math.sin(t * Math.PI) * 31)
      posture(t < 1 ? goal.hop : 'idle', goal.facing)
      if (t === 1) {
        reached.current = goal
        goal.arrive?.()
      }
      return
    }
    const dx = goal.x - point.current.x
    const dy = goal.y - point.current.y
    const distance = Math.hypot(dx, dy)
    const stride = goal.snap || reduceMotion ? distance : Math.min(distance, delta * 0.28)
    if (distance < 1 || stride === distance) {
      position(goal)
      posture('idle', goal.facing)
      if (reached.current !== goal) {
        reached.current = goal
        goal.arrive?.()
      }
      return
    }
    position({ x: point.current.x + dx / distance * stride, y: point.current.y + dy / distance * stride })
    posture('walk', dx < -2 ? 'left' : dx > 2 ? 'right' : currentFacing.current)
  }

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
    const hopping = step.pose === 'hop-one' || step.pose === 'hop-two'
    position(point, hopping && !reduceMotion ? Math.sin(progress * Math.PI) * 31 : 0)
    if (segment.current === index) return

    segment.current = index
    posture(reduceMotion && !trigger ? 'idle' : step.pose, step.facing ?? 'right')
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
    const step = Math.min(delta, 48)
    if (target?.current) {
      move(target.current, step)
      return
    }
    if (time.current >= cycle && onRouteEnd) return
    if (reduceMotion && (!trigger || time.current >= cycle)) return
    time.current += step
    place(onRouteEnd ? Math.min(cycle - 1, time.current) : time.current)
    if (onRouteEnd && time.current >= cycle) onRouteEnd()
  })

  const spec = sprite.poses[pose] ?? sprite.poses.idle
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
    <motion.div className="scene-actor" aria-hidden="true" data-pose={pose} data-animated-hops={sprite.animatedHops || undefined} data-grounded={grounded || undefined} style={{ left: x, top: y, width: grounded ? size : `${width / imageWidth * 100}%`, zIndex: grounded ? depth : undefined }}>
      {line && <span className="actor-bubble">{line}</span>}
      {grounded && <span className="actor-shadow" />}
      <motion.span className="actor-body" style={grounded ? { y: lift } : undefined}>
        <span key={pose} className="actor-sprite" style={spriteStyle} />
      </motion.span>
      {name && <span className="actor-name">{name}</span>}
    </motion.div>
  </>
}
