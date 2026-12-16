import type { Driver, Input } from '../race/index.ts'
import {
  pos,
  yaw,
  bend,
  angle,
  road,
  clamp,
  track,
  walker,
} from '../tracks/index.ts'
import { step as dt, specs } from '../vehicles/index.ts'
export function steerAI(c: Driver, cars: Driver[], level = 1): Input {
  let style = c.id % 3,
    s = c.s
  c.think -= dt
  if (c.think <= 0) {
    c.think = [0.25, 0.09, 0.047][level] + 0.035 * style
    c.lane = (c.id % 2 ? 1 : -1) * (style === 0 ? 1.6 : 2.4)
    if (road(s).w > 4)
      for (let b of cars)
        if (b.s > s && b.s - s < 13 && Math.abs(b.x - c.x) < 1.6)
          c.lane = b.x > 0 ? -3 : 3
  }
  let d = 5 + c.v * 0.32,
    r = road(s + d),
    lane = c.lane * Math.min(1, (r.w - 2) / 3)
  const p = specs[c.type]
  if (Math.abs(s + d - track.branch) < 32)
    lane = style === 2 ? r.right - r.c - 1.65 : -r.c
  for (let m of track.cross)
    if (m > s && m - s < 25)
      lane = walker(m, (c.clock ?? 0) + (m - s) / Math.max(8, c.v)) > 0 ? -2 : 2
  if (s < 4) lane = c.x
  let target = pos(s + d, r.c + lane).sub(pos(s, c.x))
  let dh = angle(Math.atan2(target.x, -target.z) - yaw(s) - c.h + c.slip)
  let curve = Math.max(Math.abs(bend(s, 12)), Math.abs(bend(s + 12, 14)))
  let speed = Math.max(
    10,
    p.speed * (style === 1 ? 0.98 : 0.92) -
      Math.min(21, curve * (210 + 12 * (8 - p.grip)) * (p.speed / 26)),
  )
  speed = Math.min(p.speed, speed * [0.72, 0.91, 1.065][level])
  speed *= 1 - c.wet * 0.095
  if (c.boost && curve < 0.016) speed += 10
  if (
    cars.some(
      (b) => b.s > s && b.s - s < 3 && Math.abs(b.x - c.x) < 0.94 && b.v > 5,
    )
  )
    speed -= 5
  return {
    turn: clamp(dh * 4, -1, 1),
    gas: c.v < speed || c.stuck > 1,
    brake: c.v > speed + 2,
    boost: curve < [0.003, 0.013, 0.017][level],
    drift:
      curve > [0.042, 0.018, 0.014][level] && Math.abs(dh) > 0.045 && c.v > 11,
    reset: c.stuck > 4,
  }
}
