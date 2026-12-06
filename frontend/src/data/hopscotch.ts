import type { Movement, Pose } from './animation'

export type Point = { x: number; y: number }
type Square = Point & { width: number; height: number; pose: Extract<Pose, 'hop-one' | 'hop-two'> }

// Ground coordinates measured against compound.webp (1672 × 941).
export const start = { x: 844, y: 891 }
export const squares: Square[] = [
  { x: 842, y: 852, width: 150, height: 47, pose: 'hop-one' },
  { x: 844, y: 805, width: 288, height: 40, pose: 'hop-two' },
  { x: 847, y: 768, width: 153, height: 32, pose: 'hop-one' },
  { x: 850, y: 736, width: 194, height: 26, pose: 'hop-two' },
  { x: 863, y: 692, width: 157, height: 44, pose: 'hop-two' },
]
export const gameSteps = [...squares, ...squares.slice(0, -1).reverse()]

const position = ({ x, y }: Point) => `${x} ${y}`
const line = (a: Point, b: Point, pose: Pose, duration: number, facing: 'left' | 'right' = 'right'): Movement =>
  ({ path: `M ${position(a)} L ${position(b)}`, duration, pose, facing })
const wait = (p: Point, duration: number, facing: 'left' | 'right' = 'right') => line(p, p, 'idle', duration, facing)

export function hopRoute(side: Point): Movement[] {
  const outbound = squares.map((square, i) => line(squares[i - 1] ?? start, square, square.pose, 460))
  const crown = squares[squares.length - 1]
  const returning = [...squares.slice(0, -1)].reverse().map((square, i, stops) =>
    line(stops[i - 1] ?? crown, square, square.pose, 460, 'left'))
  return [
    wait(side, 8300),
    line(side, start, 'walk', 900),
    ...outbound,
    wait(crown, 400, 'left'),
    ...returning,
    line(squares[0], start, 'hop-two', 460, 'left'),
    line(start, side, 'walk', 900),
  ]
}

const west = { x: 704, y: 825 }
const east = { x: 1030, y: 870 }
export const firstRoute = hopRoute(west)
export const secondRoute = hopRoute(east)
export const secondTurn = firstRoute.reduce((sum, step) => sum + step.duration, 0) / 2
export const standbyRoutes = [[wait(west, 1000)], [wait(east, 1000, 'left')]]
export const heroHome = { x: 1080, y: 798 }
const edge = { x: 1115, y: 734 }
export const wander = [
  wait(heroHome, 1400),
  line(heroHome, edge, 'walk', 1250),
  wait(edge, 1100, 'left'),
  line(edge, heroHome, 'walk', 1350, 'left'),
]
