import { Vector3 } from 'three'
import catalog from './catalog.json' with { type: 'json' }
export const tracks = catalog
export type Route = Omit<(typeof catalog)[number], 'line'> & {
  rows: number[][]
  grid: number[][]
  gates: number[]
  branch: number
  cross: number[]
}
export let track: Route, rows: number[][], L: number, gates: number[]
export function select(route: Route) {
  track = route
  rows = route.rows
  L = route.L
  gates = route.gates
}
export function walker(s: number, t: number) {
  let u = (t + (s % 5)) % 10
  return (u < 5 ? u : 10 - u) * 2.8 - 7
}
export const clamp = (x: number, a: number, b: number) =>
  Math.max(a, Math.min(b, x))
export const wrap = (s: number) => ((s % L) + L) % L
const field = (s: number, j: number) => {
  if (track.laps === 1 && (s < 0 || s >= L)) {
    const i = s < 0 ? 0 : L,
      d = i === 0 ? 1 : -1
    return rows[i][j] + (rows[i + d][j] - rows[i][j]) * (s - i) * d
  }
  let f = wrap(s),
    i = Math.floor(f)
  return rows[i][j] + (rows[i + 1][j] - rows[i][j]) * (f - i)
}
export function yaw(s: number) {
  return Math.atan2(
    field(s + 1, 0) - field(s - 1, 0),
    field(s - 1, 2) - field(s + 1, 2),
  )
}
export function pos(s: number, x = 0) {
  let h = x ? yaw(s) : 0
  return new Vector3(
    field(s, 0) + x * Math.cos(h),
    field(s, 1),
    field(s, 2) + x * Math.sin(h),
  )
}
export const angle = (h: number) => Math.atan2(Math.sin(h), Math.cos(h))
export const bend = (s: number, d = 5) => angle(yaw(s + d) - yaw(s)) / d
export function road(s: number) {
  let w = field(s, 3)
  let e = field(s, 4)
  return {
    w: w + e / 2,
    left: -w,
    right: w + e,
    c: e / 2,
    split: Math.abs(s - track.branch) < 12,
    divider: w - 0.2,
  }
}
