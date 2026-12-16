import { conditions } from '../tracks/weather.ts'
import { Physics } from '../physics/index.ts'
import {
  angle,
  yaw,
  road,
  pos,
  clamp,
  bend,
  L,
  gates,
  track,
  walker,
} from '../tracks/index.ts'
import { specs, step } from '../vehicles/index.ts'
import { steerAI } from '../ai/index.ts'
export * from '../tracks/index.ts'
export * from '../vehicles/index.ts'
export class Driver {
  id: number
  type: number
  s: number
  x: number
  before = 0
  v = 0
  h = 0
  slip = 0
  steer = 0
  energy = 0
  boost = 0
  bump = 0
  shock = 0
  shove = 0
  impactSide = 0
  hit = 0
  wall = false
  grade = 0
  ground = 0
  wait = 0
  pitch = 0
  gate = 0
  lap = 0
  stamp = 0
  finish = 0
  stuck = 0

  wet = 0
  clock = 0
  charging = false
  side = 0
  drift = false
  spin = 0
  lane = 0
  think = 0

  laps: number[] = []
  constructor(id: number, type: number) {
    this.id = id
    this.type = type
    this.s = track.grid[id][0]
    this.x = track.grid[id][1]
  }
  get progress() {
    return this.lap * L + (this.finish ? 0 : this.s)
  }
}
export type Input = {
  gas?: boolean
  brake?: boolean
  turn?: number
  drift?: boolean
  boost?: boolean

  reset?: boolean
}
const dt = step
export class Race {
  cars: Driver[]
  difficulty: number
  mode: number
  weatherSeed = 0.33
  time = 0
  physics: Physics
  sound = (event: string) => {}
  constructor(mode = 0, type = 0, count = 6, grid?: number[], difficulty = 1) {
    this.difficulty = difficulty
    this.mode = mode
    this.cars = Array.from(
      { length: mode ? 1 : count },
      (_, i) =>
        new Driver(i, grid?.[i] ?? (i ? (i + type) % specs.length : type)),
    )
    this.physics = new Physics(this.cars)
  }
  rank(c: Driver) {
    return (
      1 +
      this.cars.filter(
        (b) =>
          b !== c &&
          (b.finish
            ? !c.finish || b.finish < c.finish
            : !c.finish && b.progress > c.progress),
      ).length
    )
  }
  reset(c: Driver) {
    c.s = c.gate ? gates[c.gate - 1] : 0
    let r = road(c.s)
    c.x = r.c
    for (let k = 0; k < 20; k++) {
      c.x = r.c + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 1.1
      if (Math.abs(c.x - r.c) > r.w - 0.55) {
        c.s -= 2
        c.x = r.c
      }
      if (
        !this.cars.some(
          (b) =>
            b !== c && Math.abs(b.s - c.s) < 1.8 && Math.abs(b.x - c.x) < 1,
        )
      )
        break
    }
    c.v = c.h = c.slip = c.boost = c.stuck = c.steer = c.pitch = 0
    c.ground = pos(c.s).y
    c.grade = c.hit = 0
    c.wall = false
    c.shock = c.shove = c.impactSide = 0
    c.wait = 1.25
    c.drift = false
    c.charging = false
  }
  ai(c: Driver) {
    return steerAI(c, this.cars, this.difficulty)
  }
  tick(input: Input, auto = false) {
    this.time += dt
    for (let c of this.cars) {
      if (c.finish) continue
      c.shock = Math.max(0, c.shock - dt * 2.4)
      c.shove *= Math.exp(-dt * 7)
      c.wet = track.id === 'summit' ? conditions(c.s, this.weatherSeed).wet : 0
      c.clock = this.time
      const u = c.id || auto ? this.ai(c) : input
      for (let k of ['hit', 'wait', 'boost'] as const)
        c[k] = Math.max(0, c[k] - dt)
      if (c.wait) continue
      if (u.reset) {
        this.reset(c)
        continue
      }
      let p = specs[c.type],
        play = (e: string) => {
          if (!c.id) this.sound(e)
        }
      if (u.boost && c.energy >= 1 && !c.boost) {
        c.boost = 2
        c.energy = 0
        play('boost')
      }
      let turn = u.turn || 0
      c.steer += (turn - c.steer) * dt * 15
      // Latch the initial slide side. Opposite lock reduces slip without snapping the tail through the centre.
      if (!c.drift && u.drift && Math.abs(turn) > 0.09 && c.v >= 7 && !c.hit) {
        c.side = Math.sign(turn)
        c.drift = true
      }
      if (!u.drift || c.v < 5.5 || c.hit) {
        c.side = 0
        c.drift = false
      }
      let max = p.speed + (c.boost ? 10 : 0)
      let slope = c.grade
      let dv = u.brake
        ? c.v > 0
          ? -p.brake * (1 - c.wet * 0.23)
          : -5
        : u.gas
          ? p.acc * (c.boost ? 2 : 1) * (1 - (0.42 * Math.max(c.v, 0)) / max) -
            slope * 12 * p.slope
          : 0
      if (c.hit > 0 && dv > 0) dv *= 0.34
      c.v = clamp(c.v + dv * dt, -5, Math.max(max, c.v - 14 * dt))
      c.pitch += (clamp(dv * 0.003, -0.055, 0.055) - c.pitch) * dt * 7
      if (!dv || c.drift)
        c.v =
          Math.sign(c.v) *
          Math.max(0, Math.abs(c.v) - (c.drift ? 5.8 : 2.9) * dt)
      let rot =
        c.steer *
        p.turn *
        (1 - 0.102 * c.wet) *
        clamp(c.v / 5, -1, 1) *
        (1 - (0.39 * Math.abs(c.v)) / 35) *
        (c.drift ? p.slide : 1)
      const prevSlip = c.slip
      const lock = c.side * c.steer
      const desired = c.drift
        ? c.side *
          p.driftAngle *
          (1 + c.wet * 0.15) *
          clamp(0.78 + 0.27 * lock + 0.34 * Math.min(0, lock), 0.14, 1)
        : 0.039 * c.steer
      c.slip +=
        (desired - c.slip) *
        (1 - Math.exp(-dt * (c.drift ? 11 : p.grip * (1 - c.wet * 0.34))))
      // Body rotates rapidly on entry while momentum stays near the previous heading.
      c.h = angle(c.h + rot * dt + (c.slip - prevSlip) * 0.93)

      c.before = c.s
    }
    this.physics.advance(this.cars)
    for (let c of this.cars) {
      if (c.finish || c.wait) continue
      let old = c.before,
        ds = c.s - old,
        p = specs[c.type],
        play = (e: string) => {
          if (!c.id) this.sound(e)
        }
      c.spin += (c.v * dt) / p.radius
      c.h = angle(c.h - angle(yaw(c.s) - yaw(old)))
      for (const m of track.cross)
        if (
          old < m &&
          c.s >= m &&
          Math.abs(walker(m, this.time) - c.x) < 1.25
        ) {
          c.v *= 0.25
          c.hit = 0.65
          c.drift = false
          play('hit')
        }
      if (c.bump > 0 && !c.hit) {
        c.hit = 0.19
        c.shock = c.bump
        c.drift = false
        play('hit')
      }
      if (c.wall) {
        let side = Math.sign(c.x),
          target = 0
        if (!c.hit && Math.abs(angle(c.h - target)) > 0.045) {
          c.v =
            Math.sign(c.v) * Math.min(Math.abs(c.v) * p.keep, 9 + 3 * p.keep)
          c.shock = clamp(0.5 + Math.abs(c.h) * 0.6, 0.5, 1)
          c.impactSide = side
          c.shove = -side * c.shock * 2.5
          c.boost = 0
          c.hit = 0.48
          play('hit')
        }

        c.h = target - side * 0.145 * Math.sign(c.v)
        c.slip = 0
        c.drift = false
      }
      c.charging = false
      if (
        c.drift &&
        !c.hit &&
        ds > 0 &&
        Math.abs(c.h - c.slip) < 0.96 &&
        Math.abs(c.steer) > 0.1 &&
        Math.abs(c.slip) > 0.082 &&
        c.energy < 1 &&
        !c.boost
      ) {
        c.charging = true
        c.energy = Math.min(
          1,
          c.energy +
            dt *
              Math.abs(c.slip) *
              (1.28 + Math.min(2.4, Math.abs(bend(c.s, 9)) * 78)),
        )
        if (c.energy === 1) play('full')
      }
      c.stuck = ds < 0.015 ? c.stuck + dt : 0
      let gate = gates[c.gate]
      if (old < gate && c.s >= gate && ds > 0) {
        c.gate++
        if (gate === L) {
          c.gate = 0
          c.lap++
          c.laps.push(this.time - c.stamp)
          c.stamp = this.time
          if (track.laps > 1) c.s -= L
          play('lap')
          if (this.mode !== 1 && c.lap === track.laps) c.finish = this.time
        }
      } else if (c.s >= L) {
        c.s -= L
        c.gate = 0
      }
      if (c.s < -10) {
        this.reset(c)
      }
    }
  }
}
